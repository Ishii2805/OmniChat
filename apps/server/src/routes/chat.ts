import { Hono } from "hono";
import { streamText } from "hono/streaming";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import path from "node:path";
import { createRequire } from "node:module";
import { projectRoot } from "../lib/env.js";
import { prisma } from "@omnichat/db";
import { McpHost } from "@omnichat/mcp-host";
import { getFilesystemServerConfig, SERVER_CONFIG_FACTORIES } from "@omnichat/mcp-host";
import { decrypt } from "@omnichat/db";
import { streamOpenAIWithTools, buildMessageHistory } from "../lib/ai.js";
import { searchRelevantContext } from "../lib/rag.js";
import { getValidGoogleToken } from "../lib/tokenRefresh.js";

export const chatRouter = new Hono();
const require = createRequire(import.meta.url);
const tsxCli = require.resolve("tsx/cli");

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

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database error";
    return c.json(
      {
        success: false,
        error: `Database unavailable. Ensure DATABASE_URL is valid and the database is accessible. Details: ${message}`,
      },
      503
    );
  }

  const gdocsScript = path.join(projectRoot, "packages", "mcp-gdocs", "src", "index.ts");
  const discordScript = path.join(projectRoot, "packages", "mcp-discord", "src", "index.ts");

  // ── Resolve or Create Conversation ──────────────────────────
  let conversation: any = null;
  let shouldCreateNew = !conversationId;

  if (conversationId) {
    conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
    });
    if (!conversation || conversation.userId !== userId) {
      // If conversation doesn't exist (e.g. deleted), just create a new one instead of 404
      shouldCreateNew = true;
    }
  }

  if (shouldCreateNew) {
    conversation = await prisma.conversation.create({
      data: {
        userId,
        title: message.slice(0, 60) + (message.length > 60 ? "…" : ""),
      },
      include: { messages: true },
    });
  }

  if (!conversation) {
    return c.json({ success: false, error: "Failed to resolve chat conversation" }, 500);
  }

  // ── Persist User Message ─────────────────────────────────────
  const userMessage = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content: message,
      toolCalls: "[]",
    },
  });

  // Fetch user's active integrations
  const [user, storedIntegrations] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.integration.findMany({ where: { userId } }),
  ]);
  if (!user) {
    return c.json({ success: false, error: "Signed-in user not found" }, 404);
  }
  const userProfile = {
    name: user.name?.trim() || user.email.split("@")[0],
    email: user.email,
  };

  const integrations = storedIntegrations.filter(
    (integration) => !decrypt(integration.accessToken).startsWith("mock_")
  );

  const relevantContextPromise = searchRelevantContext(userId, message, 1).catch((err) => {
    console.warn("[RAG] Context search failed, proceeding without context:", err);
    return [];
  });

  // Get valid (auto-refreshed if expired) Google token
  const hasGoogle = integrations.some(i => i.service === "google");
  const googleTokenPromise = hasGoogle
    ? getValidGoogleToken(userId).catch((err) => {
        console.warn("[Auth] Google token unavailable:", err instanceof Error ? err.message : err);
        return "";
      })
    : Promise.resolve("");

  const discordBotToken = process.env.DISCORD_BOT_TOKEN;
  const hasDiscord = Boolean(discordBotToken);

  // Start token refresh and local MCP servers while context retrieval runs.
  const mcpHost = new McpHost();
  const independentConnections: Promise<unknown>[] = [
    mcpHost.connect(getFilesystemServerConfig()).catch((err) => {
      console.warn("[MCP] Could not connect filesystem server:", err);
    }),
  ];

  if (discordBotToken) {
    independentConnections.push(
      mcpHost.connect({
        name: "discord" as any,
        displayName: "Discord",
        command: process.execPath,
        args: [tsxCli, discordScript],
        env: {
          DISCORD_BOT_TOKEN: discordBotToken,
        },
      }).catch((err) => {
        console.warn("[MCP] Could not connect discord tools:", err);
      })
    );
  }

  const googleToken = await googleTokenPromise;
  const universalConnection = mcpHost.connect({
    name: "omniverse" as any,
    displayName: "Universal Workspace Tools",
    command: process.execPath,
    args: [tsxCli, gdocsScript],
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
      GITHUB_ACCESS_TOKEN: integrations.find(i => i.service === "github")
        ? decrypt(integrations.find(i => i.service === "github")!.accessToken)
        : "",
      NOTION_ACCESS_TOKEN: integrations.find(i => i.service === "notion")
        ? decrypt(integrations.find(i => i.service === "notion")!.accessToken)
        : "",
    },
  }).catch((err) => {
    console.warn("[MCP] Could not connect universal tools:", err);
  });

  await Promise.all([...independentConnections, universalConnection]);

  // All non-Google tools (Notion, Slack, Github, Zoom, Teams)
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
  const relevantContext = await relevantContextPromise;
  if (relevantContext.length > 0) {
    const truncated = relevantContext[0].slice(0, 1500);
    contextAugmentedMessage = `Relevant Context:
---
${truncated}
---

User Query: ${message}`;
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
      const activeServiceNames = integrations
        .filter((integration) => integration.service !== "google")
        .map((integration) => integration.service);
      if (googleToken && mcpHost.isConnected("omniverse")) {
        activeServiceNames.push("google");
      }
      if (hasDiscord) activeServiceNames.push("discord");
      if (process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET) {
        activeServiceNames.push("zoom");
      }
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
              toolCalls: JSON.stringify(toolCallsLog),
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
          await writeEvent({ ...event, conversationId: conversation.id });
        }
      }, userProfile);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.error("[Chat stream error]", err);
      await writeEvent({ type: "error", message: msg, conversationId: conversation.id });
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

  return c.json({
    success: true,
    data: conversations.map((item) => ({
      ...item,
      messages: item.messages.map((message) => ({
        ...message,
        toolCalls: JSON.parse(message.toolCalls || "[]"),
      })),
    })),
  });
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

  return c.json({
    success: true,
    data: {
      ...conversation,
      messages: conversation.messages.map((message) => ({
        ...message,
        toolCalls: JSON.parse(message.toolCalls || "[]"),
      })),
    },
  });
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
