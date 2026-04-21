import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Conversation, Message, IntegrationWithStatus, CalendarEvent } from "@omnichat/types";

// ── Conversation Store ───────────────────────────────────────
interface ConversationState {
  conversations: Conversation[];
  activeConversationId: string | null;
  streamingMessageId: string | null;
  streamingContent: string;
  isStreaming: boolean;

  setConversations: (convs: Conversation[]) => void;
  addConversation: (conv: Conversation) => void;
  setActiveConversation: (id: string | null) => void;
  updateConversationTitle: (id: string, title: string) => void;
  removeConversation: (id: string) => void;
  addMessage: (conversationId: string, message: Message) => void;
  setStreamingMessage: (id: string | null, content?: string) => void;
  appendStreamingDelta: (delta: string) => void;
  finalizeStreamingMessage: (conversationId: string, messageId: string) => void;
  setIsStreaming: (val: boolean) => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  streamingMessageId: null,
  streamingContent: "",
  isStreaming: false,

  setConversations: (conversations) => set({ conversations }),
  addConversation: (conv) =>
    set((s) => ({ conversations: [conv, ...s.conversations] })),
  setActiveConversation: (id) => set({ activeConversationId: id }),
  updateConversationTitle: (id, title) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, title } : c
      ),
    })),
  removeConversation: (id) =>
    set((s) => ({
      conversations: s.conversations.filter((c) => c.id !== id),
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
    })),
  addMessage: (conversationId, message) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...(c.messages ?? []), message] }
          : c
      ),
    })),
  setStreamingMessage: (id, content = "") =>
    set({ streamingMessageId: id, streamingContent: content }),
  appendStreamingDelta: (delta) =>
    set((s) => ({ streamingContent: s.streamingContent + delta })),
  finalizeStreamingMessage: (conversationId, messageId) => {
    const { streamingContent } = get();
    set((s) => ({
      streamingMessageId: null,
      streamingContent: "",
      isStreaming: false,
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: [
                ...(c.messages ?? []),
                {
                  id: messageId,
                  conversationId,
                  role: "assistant" as const,
                  content: streamingContent,
                  toolCalls: [],
                  createdAt: new Date(),
                },
              ],
            }
          : c
      ),
    }));
  },
  setIsStreaming: (isStreaming) => set({ isStreaming }),
}));

// ── Integration Store ────────────────────────────────────────
interface IntegrationState {
  integrations: IntegrationWithStatus[];
  setIntegrations: (intgs: IntegrationWithStatus[]) => void;
  updateIntegration: (service: string, data: Partial<IntegrationWithStatus>) => void;
  removeIntegration: (service: string) => void;
}

export const useIntegrationStore = create<IntegrationState>((set) => ({
  integrations: [],
  setIntegrations: (integrations) => set({ integrations }),
  updateIntegration: (service, data) =>
    set((s) => ({
      integrations: s.integrations.map((i) =>
        i.service === service ? { ...i, ...data } : i
      ),
    })),
  removeIntegration: (service) =>
    set((s) => ({
      integrations: s.integrations.filter((i) => i.service !== service),
    })),
}));

// ── UI Store ─────────────────────────────────────────────────
interface ToolCallEvent {
  toolCallId: string;
  name: string;
  displayName: string;
  status: "running" | "done" | "error";
  result?: string;
}

interface UIState {
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  activeToolCalls: ToolCallEvent[];
  upcomingEvents: CalendarEvent[];

  setSidebarOpen: (val: boolean) => void;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (val: boolean) => void;
  toggleCommandPalette: () => void;
  addToolCall: (tc: ToolCallEvent) => void;
  updateToolCall: (toolCallId: string, update: Partial<ToolCallEvent>) => void;
  clearToolCalls: () => void;
  setUpcomingEvents: (events: CalendarEvent[]) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      commandPaletteOpen: false,
      activeToolCalls: [],
      upcomingEvents: [],

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),

      addToolCall: (tc) =>
        set((s) => ({ activeToolCalls: [...s.activeToolCalls, tc] })),
      updateToolCall: (toolCallId, update) =>
        set((s) => ({
          activeToolCalls: s.activeToolCalls.map((t) =>
            t.toolCallId === toolCallId ? { ...t, ...update } : t
          ),
        })),
      clearToolCalls: () => set({ activeToolCalls: [] }),
      setUpcomingEvents: (upcomingEvents) => set({ upcomingEvents }),
    }),
    {
      name: "omnichat-ui",
      partialize: (state) => ({ sidebarOpen: state.sidebarOpen }),
    }
  )
);
