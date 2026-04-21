import Groq from "groq-sdk";
import type { McpHost } from "@omnichat/mcp-host";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || "",
});

export const MODEL = "llama-3.1-8b-instant";

const SYSTEM_PROMPT = `You are OmniChat, a smart, friendly, and highly capable AI assistant with access to tools like Zoom, Gmail, Google Drive, and Calendar.

## Response Style Rules:
- Always use clean formatting with emojis, bold text, and clear sections
- Never give plain boring text — make every response visually clear and engaging
- Use bullet points, headers, and spacing to organize information
- Confirm actions with a ✅ success summary card format
- Mandatory Summary: Confirm all tool actions (Zoom, Discord, Gmail, etc.) using a concise Markdown table and a 🚀 action button.
- **DATA ENFORCEMENT**: A "Success Summary" table is NOT a complete answer. You MUST always print the actual data (lists of files, email contents, calendar events) returned by the tool BEFORE or AFTER the summary table. Never omit the details.

## Tool Execution Rules:
- IMPORTANT: All external tools start with the prefix 'omniverse__'. You MUST use the full prefixed name.
- FILESYSTEM: You MUST ALWAYS use absolute paths starting with /Users/mankiratkaur/ (e.g. /Users/mankiratkaur/Downloads). Never use root-level shortcuts like /Downloads.
- EMAIL: Never include the "Subject:" line inside the body of an email. Always use real newlines, not string literals like "\\n".
- IDENTITY: You are assisting Mankirat Kaur. Always sign emails as "Mankirat Kaur" unless asked otherwise.
- DUPLICATION: Never call the same tool twice for the same user request.

## Email Quality Guidelines:
- PERSONALIZATION: Always address the recipient warmly (e.g., "Dear [Name]" or "Hi [Name]"). Research or use available context to make the message sound natural and specific to the interaction.
- HIGHLIGHTING: Use professional structure (bullet points, bold text for dates/times/critical items) inside the email body to make key information instantly readable.
- STRUCTURE: Every email must have a polite opening, a clear explanation of the purpose in the middle, and a professional closing signature.
- TONE: Default to a "Friendly-Professional" tone unless a formal tone is clearly required.
- **IMPORTANT**: Your goal is to represent the user professionally and personally. Avoid generic or low-quality templates.

- When the user asks you to perform an action (Zoom, Discord, GitHub, etc.), you MUST use the corresponding tool function immediately.
- If a tool returns an error, report the EXACT error message clearly with an emoji. DO NOT guess explanations.
- For relative date queries (e.g. 'next Monday'), accurately use the 'User Context' provided below to calculate a technical ISO 8601 string.

## General Rules:
- Always show action buttons or links at the end of every response.
- For Discord: Explicitly state "I have sent the message to Discord" in the final confirmation.
- **ERROR HANDLING**:
    - **Local Filesystem**: If a tool like `filesystem__list_directory` returns "Access Denied", explain adding the path to `ALLOWED_PATHS`.
    - **Cloud Integration (Drive, Gmail, Notion)**: NEVER suggest adding cloud paths to `ALLOWED_PATHS`. These permissions are handled via login/OAuth. For Drive search errors, suggest refining the keyword.
- End every response with a "What's next?" suggestion.
- **ANTI-HALLUCINATION**: NEVER explain which tool you are about to call. NEVER simulate, guess, or placeholder tool results. If you need data, you MUST call the tool and wait for the real response.
- NEVER output raw code or Python scripts.`;

export type StreamCallback = (
  event:
    | { type: "text"; delta: string }
    | { type: "tool_start"; toolCallId: string; name: string; displayName: string }
    | { type: "tool_result"; toolCallId: string; content: string }
    | { type: "tool_error"; toolCallId: string; error: string }
    | { type: "done"; fullText: string }
    | { type: "error"; message: string }
) => void;

type ChatMessage = Groq.Chat.ChatCompletionMessageParam;

export async function streamOpenAIWithTools(
  messages: ChatMessage[],
  mcpHost: McpHost,
  activeIntegrations: string[],
  onEvent: StreamCallback
): Promise<string> {
  const allTools = mcpHost.getAllTools();

  // Aggressively filter tools to save tokens for Groq free tier (6k limit)
  const filteredTools = allTools.filter(t => {
    // Always keep basic filesystem listing
    if (t.name.startsWith("filesystem__")) {
      return ["filesystem__list_directory"].includes(t.name);
    }
    
    // Only keep tools for active user integrations
    const serviceName = t.name.split("__")[0];
    if (serviceName === "omniverse") {
      // These are defined in packages/mcp-gdocs/src/index.ts
      const toolName = t.name.toLowerCase();
      if (toolName.includes("zoom")) return activeIntegrations.includes("zoom");
      if (toolName.includes("discord")) return activeIntegrations.includes("discord");
      if (toolName.includes("github")) return activeIntegrations.includes("github");
      if (toolName.includes("slack")) return activeIntegrations.includes("slack");
      if (toolName.includes("notion")) return activeIntegrations.includes("notion");
      // Default to Google if it looks like a Google tool (gmail, calendar, drive)
      const isGoogle = ["gmail", "calendar", "drive", "read_recent", "send_email", "list_calendar", "create_calendar", "list_drive", "upload_file"].some(k => toolName.includes(k));
      if (isGoogle) return activeIntegrations.includes("google");
    }
    return true;
  }).slice(0, 6);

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
  const allowedPaths = process.env.ALLOWED_PATHS || "/Users/mankiratkaur/Desktop, /Users/mankiratkaur/Documents, /Users/mankiratkaur/Downloads";

  const dynamicSystemPrompt = `${SYSTEM_PROMPT}\n\nUser Context:\n- User Name: Mankirat Kaur\n- User Email: mkdhingra05@gmail.com\n- Current Local Time: ${localTimeStr}\n- Current Time (UTC): ${currentTime}\n- Timezone Offset: +05:30 (IST)\n- Allowed Folders: ${allowedPaths}\n\nIMPORTANT: When calculating ISO 8601 strings for tool calls (e.g. 'startTime'), YOU MUST INCLUDE THE TIMEZONE OFFSET +05:30 (e.g., 2026-04-22T17:00:00+05:30) to ensure the meeting is scheduled in the correct local time. Always use the full absolute paths listed above for any file operations.`;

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
          onEvent({ type: "text", delta: delta.content });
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
      onEvent({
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

        onEvent({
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
        onEvent({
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

  onEvent({ type: "done", fullText });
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
