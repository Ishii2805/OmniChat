import { Hono } from "hono";
import { streamText } from "hono/streaming";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import dotenv from "dotenv";
import { prisma } from "@omnichat/db";
import { McpHost } from "@omnichat/mcp-host";
import { getFilesystemServerConfig, SERVER_CONFIG_FACTORIES } from "@omnichat/mcp-host";
import { decrypt } from "@omnichat/db";
import { streamOpenAIWithTools, buildMessageHistory } from "../lib/ai.js";
import { searchRelevantContext } from "../lib/rag.js";
import { getValidGoogleToken } from "../lib/tokenRefresh.js";

export const chatRouter = new Hono();

const chatSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(100000),
  userId: z.string(), // In production this comes from session token
  attachments: z
    .array(
      z.object({
        fileId: z.string().optional(),
        url: z.string().optional(),
        mimeType: z.string(),
        name: z.string(),
        data: z.string().optional(), // base64
      })
    )
    .optional(),
});

/**
 * POST /api/chat
 * Streams a Claude response with MCP tool calls via SSE.
 */
chatRouter.post("/", zValidator("json", chatSchema), async (c) => {
  const { conversationId, message, userId, attachments } = c.req.valid("json");
  
  // Force refresh .env to ensure latest folder permissions are loaded immediately
  dotenv.config({ path: "/Users/mankiratkaur/Desktop/Omnicopilot/apps/server/.env" });

  // ── Resolve or Create Conversation ──────────────────────────
  let conversation;
  if (conversationId) {
    conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
    });
    if (!conversation || conversation.userId !== userId) {
      return c.json({ success: false, error: "Conversation not found" }, 404);
    }
  } else {
    conversation = await prisma.conversation.create({
      data: {
        userId,
        title: message.slice(0, 60) + (message.length > 60 ? "…" : ""),
      },
      include: { messages: true },
    });
  }

  // ── Persist User Message ─────────────────────────────────────
  const userMessage = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content: message,
      toolCalls: [],
    },
  });

  // ── Set Up MCP Host ──────────────────────────────────────────
  const mcpHost = new McpHost();

  // Always connect filesystem server (no auth needed)
  try {
    await mcpHost.connect(getFilesystemServerConfig());
  } catch (err) {
    console.warn("[MCP] Could not connect filesystem server:", err);
  }

  // Fetch user's active integrations
  const integrations = await prisma.integration.findMany({
    where: { userId },
  });

  // Get valid (auto-refreshed if expired) Google token
  let googleToken = "";
  const hasGoogle = integrations.some(i => i.service === "google");
  if (hasGoogle) {
    try {
      googleToken = await getValidGoogleToken(userId);
    } catch (err) {
      console.warn("[Auth] Google token unavailable:", err instanceof Error ? err.message : err);
    }
  }

  // Connect Universal Workspace tools with the real Google token injected
  try {
    await mcpHost.connect({
      name: "omniverse" as any,
      displayName: "Universal Workspace Tools",
      command: "npx",
      args: ["-y", "tsx", "/Users/mankiratkaur/Desktop/Omnicopilot/packages/mcp-gdocs/src/index.ts"],
      env: {
        ...(googleToken ? {
          GMAIL_ACCESS_TOKEN: googleToken,
          GOOGLE_CALENDAR_ACCESS_TOKEN: googleToken,
          GOOGLE_DRIVE_ACCESS_TOKEN: googleToken,
          GOOGLE_DOCS_ACCESS_TOKEN: googleToken,
        } : {}),
        ZOOM_ACCOUNT_ID: process.env.ZOOM_ACCOUNT_ID ?? "",
        ZOOM_CLIENT_ID: process.env.ZOOM_CLIENT_ID ?? "",
        ZOOM_CLIENT_SECRET: process.env.ZOOM_CLIENT_SECRET ?? "",
        DISCORD_BOT_TOKEN: process.env.DISCORD_BOT_TOKEN ?? "",
        GITHUB_ACCESS_TOKEN: integrations.find(i => i.service === "github") 
          ? decrypt(integrations.find(i => i.service === "github")!.accessToken) 
          : "",
      },
    });
  } catch (err) {
    console.warn("[MCP] Could not connect universal tools:", err);
  }

  // All non-Google tools (Notion, Slack, Github, Zoom, Teams, Discord)
  // are now natively handled by the Universal Workspace Tools (omniverse) above.
  // We no longer mount heavy 3rd-party MCP servers (like the official Notion or GitHub ones)
  // because their massive 4000+ token schemas instantly blow past the 6000 Groq free-tier TPM limit 
  // and cause Llama 3.1 to hallucinate tool names.

  // ── Build Message History ────────────────────────────────────
  const history = buildMessageHistory(
    (conversation.messages as any[] ?? []).map((m: any) => ({
      role: m.role,
      content: m.content,
      toolCalls: m.toolCalls ?? [],
    }))
  );

  // ── RAG Context Search ───────────────────────────────────────
  let contextAugmentedMessage = message;
  try {
    const relevantContext = await searchRelevantContext(userId, message, 1);
    if (relevantContext.length > 0) {
      const truncated = relevantContext[0].slice(0, 1500);
      contextAugmentedMessage = `Relevant Context:
---
${truncated}
---

User Query: ${message}`;
    }
  } catch (err) {
    console.warn("[RAG] Context search failed, proceeding without context:", err);
  }

  // Add current message (augmented with context if found)
  history.push({ role: "user", content: contextAugmentedMessage });

  // ── Stream Response via SSE ──────────────────────────────────
  const assistantMessageId = crypto.randomUUID();
  let fullResponse = "";
  const toolCallsLog: Array<{
    id: string;
    name: string;
    input: Record<string, unknown>;
    result?: unknown;
    status: "pending" | "running" | "done" | "error";
  }> = [];

  return streamText(c, async (stream) => {
    // Helper: write an SSE event
    const writeEvent = async (event: object) => {
      await stream.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    await writeEvent({ type: "message_start", messageId: assistantMessageId });

    try {
      const activeServiceNames = integrations.map(i => i.service);
      await streamOpenAIWithTools(history, mcpHost, activeServiceNames, async (event) => {
        if (event.type === "text") {
          fullResponse += event.delta;
          await writeEvent(event);
        } else if (event.type === "tool_start") {
          toolCallsLog.push({
            id: event.toolCallId,
            name: event.name,
            input: {},
            status: "running",
          });
          await writeEvent(event);
        } else if (event.type === "tool_result") {
          const tc = toolCallsLog.find((t) => t.id === event.toolCallId);
          if (tc) tc.status = "done";
          await writeEvent(event);
        } else if (event.type === "tool_error") {
          const tc = toolCallsLog.find((t) => t.id === event.toolCallId);
          if (tc) tc.status = "error";
          await writeEvent(event);
        } else if (event.type === "done") {
          // Persist assistant message
          await prisma.message.create({
            data: {
              id: assistantMessageId,
              conversationId: conversation.id,
              role: "assistant",
              content: fullResponse,
              toolCalls: toolCallsLog as unknown as object[],
            },
          });

          // Update conversation title if this is first exchange
          if (!conversationId) {
            const title = fullResponse.slice(0, 80).replace(/\n/g, " ") || message.slice(0, 60);
            await prisma.conversation.update({
              where: { id: conversation.id },
              data: { title },
            });
          }

          await writeEvent({
            type: "done",
            messageId: assistantMessageId,
            conversationId: conversation.id,
          });
        } else if (event.type === "error") {
          await writeEvent(event);
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.error("[Chat stream error]", err);
      await writeEvent({ type: "error", message: msg });
    } finally {
      await mcpHost.disconnectAll();
    }
  });
});

/**
 * GET /api/chat/conversations?userId=xxx
 */
chatRouter.get("/conversations", async (c) => {
  const userId = c.req.query("userId");
  if (!userId) return c.json({ success: false, error: "userId required" }, 400);

  const conversations = await prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 50,
      },
    },
  });

  return c.json({ success: true, data: conversations });
});

/**
 * GET /api/chat/conversations/:id?userId=xxx
 */
chatRouter.get("/conversations/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.req.query("userId");

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!conversation || conversation.userId !== userId) {
    return c.json({ success: false, error: "Not found" }, 404);
  }

  return c.json({ success: true, data: conversation });
});

/**
 * DELETE /api/chat/conversations/:id
 */
chatRouter.delete("/conversations/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.req.query("userId");

  const conversation = await prisma.conversation.findUnique({ where: { id } });
  if (!conversation || conversation.userId !== userId) {
    return c.json({ success: false, error: "Not found" }, 404);
  }

  await prisma.conversation.delete({ where: { id } });
  return c.json({ success: true, data: null });
});
