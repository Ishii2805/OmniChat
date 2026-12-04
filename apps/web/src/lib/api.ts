import axios from "axios";
import type { IntegrationWithStatus } from "@omnichat/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// ── Integrations ─────────────────────────────────────────────
export async function fetchIntegrations(userId: string): Promise<IntegrationWithStatus[]> {
  const { data } = await api.get(`/api/integrations?userId=${userId}`);
  return data.data;
}

export async function disconnectIntegration(userId: string, service: string): Promise<void> {
  await api.delete(`/api/integrations/${service}?userId=${userId}`);
}

// ── Conversations ─────────────────────────────────────────────
export async function fetchConversations(userId: string) {
  const { data } = await api.get(`/api/chat/conversations?userId=${userId}`);
  return data.data;
}

export async function fetchConversation(id: string, userId: string) {
  const { data } = await api.get(`/api/chat/conversations/${id}?userId=${userId}`);
  return data.data;
}

export async function deleteConversation(id: string, userId: string) {
  await api.delete(`/api/chat/conversations/${id}?userId=${userId}`);
}

// ── Files ─────────────────────────────────────────────────────
export async function registerFile(payload: {
  userId: string;
  source: string;
  path: string;
  name: string;
  mimeType: string;
  size: number;
  content?: string;
}) {
  const { data } = await api.post("/api/files/register", payload);
  return data.data;
}

// ── Streaming Chat ────────────────────────────────────────────
export type ChatStreamEvent =
  | { type: "text"; delta: string }
  | { type: "tool_start"; toolCallId: string; name: string; displayName: string }
  | { type: "tool_result"; toolCallId: string; content: string }
  | { type: "tool_error"; toolCallId: string; error: string }
  | { type: "message_start"; messageId: string }
  | { type: "done"; messageId: string; conversationId: string }
  | { type: "error"; message: string; conversationId?: string };

export async function* streamChat(
  userId: string,
  message: string,
  conversationId?: string,
  attachments?: { mimeType: string; name: string; data?: string }[]
): AsyncGenerator<ChatStreamEvent> {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ userId, message, conversationId, attachments }),
  });

  if (!response.ok || !response.body) {
    const body = await response.text();
    let message = `Chat request failed (${response.status}): ${response.statusText}`;
    try {
      const error = JSON.parse(body) as { error?: string; message?: string };
      message = error.error ?? error.message ?? message;
    } catch {
      if (body) message = body;
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;
      try {
        const event = JSON.parse(jsonStr) as ChatStreamEvent;
        yield event;
      } catch {
        // Skip malformed events
      }
    }
  }
}
