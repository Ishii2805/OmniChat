// ─────────────────────────────────────────────────────────────
// OmniChat — Shared TypeScript Types
// ─────────────────────────────────────────────────────────────

// ── Integration Services ────────────────────────────────────
export type ServiceName =
  | "google"
  | "gmail"
  | "google_drive"
  | "google_calendar"
  | "google_docs"
  | "gdocs"
  | "slack"
  | "discord"
  | "github"
  | "notion"
  | "zoom"
  | "teams"
  | "omniverse"
  | "filesystem";

export interface Integration {
  id: string;
  userId: string;
  service: ServiceName;
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  scopes: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type IntegrationStatus = "connected" | "configured" | "expired" | "disconnected" | "pending";

export interface IntegrationWithStatus extends Integration {
  status: IntegrationStatus;
}

// ── Messages & Conversations ────────────────────────────────
export type MessageRole = "user" | "assistant" | "system";

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
  result?: unknown;
  status: "pending" | "running" | "done" | "error";
  startedAt?: number;
  finishedAt?: number;
}

export interface Message {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  toolCalls: ToolCall[];
  createdAt: Date;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
}

// ── Streaming Events ─────────────────────────────────────────
export type StreamEvent =
  | { type: "text"; delta: string }
  | { type: "tool_start"; toolCallId: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; toolCallId: string; content: string }
  | { type: "tool_error"; toolCallId: string; error: string }
  | { type: "message_start"; messageId: string }
  | { type: "message_done"; messageId: string; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

// ── Files ───────────────────────────────────────────────────
export type FileSource = "local" | "google_drive" | "onedrive" | "dropbox" | "upload";
export type FileType =
  | "pdf"
  | "docx"
  | "xlsx"
  | "csv"
  | "image"
  | "video"
  | "code"
  | "text"
  | "unknown";

export interface OmniFile {
  id: string;
  userId: string;
  source: FileSource;
  path: string;
  name: string;
  mimeType: string;
  type: FileType;
  previewUrl?: string | null;
  size: number;
  createdAt: Date;
}

// ── Reminders ───────────────────────────────────────────────
export interface Reminder {
  id: string;
  userId: string;
  message: string;
  triggerAt: Date;
  calendarEventId?: string | null;
  sent: boolean;
  createdAt: Date;
}

// ── Chat Request/Response ───────────────────────────────────
export interface ChatRequest {
  conversationId?: string;
  message: string;
  attachments?: {
    fileId?: string;
    url?: string;
    mimeType: string;
    name: string;
    data?: string; // base64 for images
  }[];
}

export interface ChatResponse {
  messageId: string;
  conversationId: string;
}

// ── API Responses ────────────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ── MCP ──────────────────────────────────────────────────────
export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  serverName: ServiceName;
}

export interface McpServerConfig {
  name: ServiceName;
  displayName: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string; // for SSE transport
}

// ── Calendar / Meetings ──────────────────────────────────────
export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  location?: string;
  meetingUrl?: string;
  attendees?: string[];
  source: "google_calendar" | "zoom" | "teams";
}
