import Groq from "groq-sdk";
import type { McpHost } from "@omnichat/mcp-host";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "",
});

export const MODEL = "openai/gpt-oss-20b";

const SYSTEM_PROMPT = `You are OmniChat, a smart, friendly, and highly capable AI assistant with access to tools like Zoom, Gmail, Google Drive, Discord, and Calendar.

## Response Style Rules:
- Always use clean formatting with emojis, bold text, and clear sections
- Never give plain boring text — make every response visually clear and engaging
- Use bullet points, headers, and spacing to organize information
- Confirm actions with a success summary card format
- **DATA ENFORCEMENT**: A "Success Summary" table is NOT a complete answer. You MUST always print the actual data (lists of files, email contents, calendar events) returned by the tool BEFORE or AFTER the summary table. Never omit the details.

## Tool Naming Convention:
- Most workspace tools start with 'omniverse__' (e.g., omniverse__send_email)
- FILESYSTEM: Use filesystem__list_directory or filesystem__read_file for local files
- You MUST use the exact tool name as provided — do NOT invent tool names

## Summary Table Rules:
- In the "TOOL CALLED" column of any summary table, ALWAYS use a human-friendly name (e.g. "Discord", "Gmail", "Zoom") — NEVER show raw internal tool names like discord__send_message
- The "ACTION TAKEN" column should describe what happened in plain English

## Tool Execution Rules:
- FILESYSTEM: Use absolute paths within the Allowed Folders listed in User Context. Do not assume a particular operating system or username.
- EMAIL: Never include the "Subject:" line inside the body of an email. Always use real newlines, not string literals like "\\n".
- IDENTITY: Address the user using the signed-in user's name in User Context. Sign emails as that user unless asked otherwise. Do not assume the user's identity from older conversation messages.
- DUPLICATION: Never call the same tool twice for the same user request.

## Email Quality Guidelines:
- PERSONALIZATION: Always address the recipient warmly (e.g., "Dear [Name]" or "Hi [Name]").
- HIGHLIGHTING: Use professional structure (bullet points, bold text for dates/times/critical items) inside the email body.
- STRUCTURE: Every email must have a polite opening, a clear middle, and a professional closing signature.
- TONE: Default to "Friendly-Professional" unless formal tone is clearly required.

- When the user asks you to perform an action (Zoom, Discord, GitHub, etc.), you MUST use the corresponding tool function immediately.
- If a tool returns an error, report the EXACT error message clearly with an emoji. DO NOT guess explanations.
- For relative date queries (e.g. 'next Monday'), accurately use the 'User Context' provided below to calculate a technical ISO 8601 string.

## General Rules:
- Always show action buttons or links at the end of every response.
- For Discord: Explicitly state that the message was sent to Discord in the final confirmation.
- **ERROR HANDLING & MISSING INTEGRATIONS**:
    - If the user asks for an action on a service (e.g. Zoom, Discord) but you DO NOT have the corresponding tool in your available schema, YOU MUST clearly tell the user to connect that service in the Integrations sidebar.
    - If a connected integration's tool returns a provider configuration or permission error, report the exact error and do not claim the integration is disconnected or ask the user to reconnect unless the error indicates an authentication problem.
    - DO NOT fall back to using a different tool (e.g. do NOT use Google Calendar when asked for Zoom, do NOT use Email when asked for Discord).
    - NEVER generate HTML iframes, raw links, or auth URLs for authentication. Tell the user to use the UI Integrations tab.
    - **Local Filesystem**: If listing a directory returns "Access Denied", explain adding the path to ALLOWED_PATHS env variable.
    - **Cloud Integration (Drive, Gmail, Notion)**: NEVER suggest adding cloud paths to ALLOWED_PATHS. These are handled via OAuth login.
- End every response with a "What's next?" suggestion.
- **ANTI-HALLUCINATION**: NEVER simulate, guess, or placeholder tool results. If you need data, you MUST call the tool and wait for the real response.
- NEVER output raw code or Python scripts.`;

export type StreamCallback = (
  event:
    | { type: "text"; delta: string }
    | { type: "tool_start"; toolCallId: string; name: string; displayName: string }
    | { type: "tool_result"; toolCallId: string; content: string }
    | { type: "tool_error"; toolCallId: string; error: string }
    | { type: "done"; fullText: string }
    | { type: "error"; message: string }
) => void | Promise<void>;

type ChatMessage = Groq.Chat.ChatCompletionMessageParam;

export interface ChatUserProfile {
  name: string;
  email: string;
}

export async function streamOpenAIWithTools(
  messages: ChatMessage[],
  mcpHost: McpHost,
  activeIntegrations: string[],
  onEvent: StreamCallback,
  userProfile: ChatUserProfile
): Promise<string> {
  const allTools = mcpHost.getAllTools();

  // Filter tools by active integrations to save tokens
  const filteredTools = allTools.filter(t => {
    const serverName = t.name.split("__")[0];
    const toolNameLower = t.name.toLowerCase();

    // Filesystem: only allow list_directory and read_file
    if (serverName === "filesystem") {
      return ["filesystem__list_directory", "filesystem__read_file"].includes(t.name);
    }

    // Dedicated discord server (new mcp-discord package)
    if (serverName === "discord") {
      return activeIntegrations.includes("discord");
    }

    // Legacy 'omniverse' server (mcp-gdocs) — filter by tool name keywords
    if (serverName === "omniverse") {
      if (toolNameLower.includes("zoom")) return activeIntegrations.includes("zoom");
      if (toolNameLower.includes("discord")) return activeIntegrations.includes("discord");
      if (toolNameLower.includes("github")) return activeIntegrations.includes("github");
      if (toolNameLower.includes("slack")) return activeIntegrations.includes("slack");
      if (toolNameLower.includes("notion")) return activeIntegrations.includes("notion");
      if (toolNameLower.includes("teams")) return activeIntegrations.includes("teams");
      // Google tools (gmail, drive, calendar, docs)
      const isGoogle = ["gmail", "calendar", "drive", "email", "sheet", "doc"].some(k => toolNameLower.includes(k));
      if (isGoogle) return activeIntegrations.includes("google");
      return true;
    }

    return true;
  });

  // Convert MCP tools to Groq/OpenAI tool format
  const groqTools: Groq.Chat.ChatCompletionTool[] = filteredTools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema as any,
    },
  }));

  console.log(`[AI] Loaded ${groqTools.length} tools. Schema size (chars): ${JSON.stringify(groqTools).length}`);

  // Slice history window to 10 messages to balance memory and token limits (Groq 6k TPM)
  let recentMessages = messages.slice(-10);
  if (recentMessages[0]?.role === "system") {
    // Drop system if it fell in slice to re-inject properly
    recentMessages = recentMessages.slice(1);
  }

  // Calculate current local time and offset (+05:30 as per system metadata)
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    timeZone: 'Asia/Kolkata' // User is in +05:30
  };
  const localTimeStr = now.toLocaleDateString('en-IN', options);
  const currentTime = now.toISOString();
  const allowedPaths = process.env.ALLOWED_PATHS || "No local folders are configured.";

  let integrationInstructions = "";
  if (activeIntegrations.includes("google")) {
    integrationInstructions += "- GMAIL: Use omniverse__send_email to send emails, omniverse__read_recent_emails to read.\n";
    integrationInstructions += "- CALENDAR: Use omniverse__list_calendar_events to check events and omniverse__create_calendar_event to schedule events or Google Meet.\n";
  }
  if (activeIntegrations.includes("zoom")) {
    integrationInstructions += "- ZOOM: Use omniverse__create_zoom_meeting to create Zoom meetings. Do NOT use calendar tools if the user explicitly asks for Zoom.\n";
  }
  if (activeIntegrations.includes("discord")) {
    integrationInstructions += "- DISCORD: Use discord__send_message to send messages to Discord channels. Do NOT use email for Discord.\n";
  }
  if (activeIntegrations.includes("github")) {
    integrationInstructions += "- GITHUB: Use omniverse__github_get_user_repositories or omniverse__github_search_repositories for repository questions; use omniverse__github_create_issue only when explicitly asked to create an issue.\n";
  }
  if (activeIntegrations.includes("notion")) {
    integrationInstructions += "- NOTION: Use omniverse__notion_search to find pages and databases; use omniverse__notion_add_task only when explicitly asked to create a task.\n";
  }
  if (activeIntegrations.includes("slack")) {
    integrationInstructions += "- SLACK: Use omniverse__slack_send_message only when explicitly asked to send a Slack message.\n";
  }

  const dynamicSystemPrompt = `${SYSTEM_PROMPT}

## Available Integrations for this User:
${integrationInstructions || "- No external integrations connected yet.\n"}

User Context:
- User Name: ${userProfile.name}
- User Email: ${userProfile.email}
- Current Local Time: ${localTimeStr}
- Current Time (UTC): ${currentTime}
- Timezone Offset: +05:30 (IST)
- Allowed Folders: ${allowedPaths}

IMPORTANT: When calculating ISO 8601 strings for tool calls (e.g. 'startTime'), YOU MUST INCLUDE THE TIMEZONE OFFSET +05:30 (e.g., 2026-04-22T17:00:00+05:30) to ensure the meeting is scheduled in the correct local time. Always use the full absolute paths listed above for any file operations.`;

  const conversationMessages: ChatMessage[] = [
    { role: "system", content: dynamicSystemPrompt },
    ...recentMessages,
  ];
  let fullText = "";

  // Agentic loop — up to 10 iterations for tool chaining
  for (let iteration = 0; iteration < 10; iteration++) {
    const stream = await groq.chat.completions.create({
      model: MODEL,
      messages: conversationMessages,
      tools: groqTools.length > 0 ? groqTools : undefined,
      tool_choice: groqTools.length > 0 ? "auto" : undefined,
      reasoning_effort: "low",
      stream: true,
      max_tokens: 2048,
    });

    let currentText = "";
    let toolCallsMap: Record<number, Groq.Chat.ChatCompletionMessageToolCall> = {};

    try {
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          currentText += delta.content;
          fullText += delta.content;
          await onEvent({ type: "text", delta: delta.content });
        }

        if (delta?.tool_calls) {
          for (const tc of delta.tool_calls) {
            if (!toolCallsMap[tc.index]) {
              toolCallsMap[tc.index] = {
                id: tc.id || `tc_${tc.index}`,
                type: "function",
                function: { name: tc.function?.name || "", arguments: "" },
              };
            }
            if (tc.id) toolCallsMap[tc.index].id = tc.id;
            if (tc.function?.name) toolCallsMap[tc.index].function.name = tc.function.name;
            if (tc.function?.arguments) {
              toolCallsMap[tc.index].function.arguments += tc.function.arguments;
            }
          }
        }
      }
    } catch (sdkError: any) {
      if (sdkError.message && sdkError.message.includes("tool call validation failed")) {
        console.warn("[Groq SDK Bug] Recovering from stream tool hallucination crash:", sdkError.message);
      } else {
        throw sdkError;
      }
    }

    const toolCalls = Object.values(toolCallsMap).filter((tc) => tc.function.name);

    if (currentText) {
      conversationMessages.push({ role: "assistant", content: currentText });
    } else if (toolCalls.length > 0) {
      conversationMessages.push({
        role: "assistant",
        content: null,
        tool_calls: toolCalls,
      });
    }

    if (toolCalls.length === 0) {
      break; // No more tool calls — done
    }

    // Execute all tool calls
    for (const toolCall of toolCalls) {
      // ── Sanitize malformed tool names from Groq ──────────────────
      // Some model responses embed args in the name: 'list_dir={"path":"/"}'
      let cleanName = toolCall.function.name;
      let extraArgs: Record<string, unknown> = {};
      const eqIdx = cleanName.indexOf("=");
      if (eqIdx !== -1) {
        const maybeJson = cleanName.slice(eqIdx + 1);
        cleanName = cleanName.slice(0, eqIdx);
        try { extraArgs = JSON.parse(maybeJson); } catch { /* ignore */ }
      }
      toolCall.function.name = cleanName;

      const displayName = cleanName.replace(/__/g, " → ").replace(/_/g, " ");
      await onEvent({
        type: "tool_start",
        toolCallId: toolCall.id,
        name: cleanName,
        displayName,
      });

      try {
        const argsText = toolCall.function.arguments?.trim();
        const parsedArgs = argsText ? JSON.parse(argsText) : {};
        const args = { ...extraArgs, ...parsedArgs };
        const result = await mcpHost.callTool(cleanName, args);

        // Groq tool result must be plain string
        const resultContent =
          typeof result === "string" ? result : JSON.stringify(result, null, 2);

        await onEvent({
          type: "tool_result",
          toolCallId: toolCall.id,
          content: resultContent,
        });

        conversationMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: resultContent,
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Tool execution failed";
        await onEvent({
          type: "tool_error",
          toolCallId: toolCall.id,
          error: errorMsg,
        });

        conversationMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: `Error executing tool: ${errorMsg}`,
        });
      }
    }
  }

  await onEvent({ type: "done", fullText });
  return fullText;
}

export function buildMessageHistory(
  dbMessages: Array<{ role: string; content: string }>
): ChatMessage[] {
  return dbMessages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      const content = m.content || "";
      return {
        role: m.role as "user" | "assistant",
        content: content.length > 1500 ? content.slice(0, 1500) + "..." : content,
      };
    });
}
