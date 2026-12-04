"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSession } from "next-auth/react";
import {
  Send, Paperclip, Mic, StopCircle, ChevronDown, Sparkles,
} from "lucide-react";
import { MessageBubble } from "./MessageBubble";
import { ToolCallIndicator } from "./ToolCallIndicator";
import { streamChat, registerFile } from "@/lib/api";
import {
  useConversationStore,
  useUIStore,
} from "@/lib/store";
import type { Message } from "@omnichat/types";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  conversationId?: string;
}

export function ChatPanel({ conversationId }: ChatPanelProps) {
  const { data: session, status: sessionStatus } = useSession();
  const userId = (session?.user as { id?: string })?.id ?? "";

  const {
    conversations,
    activeConversationId,
    streamingContent,
    streamingMessageId,
    isStreaming,
    setIsStreaming,
    setStreamingMessage,
    appendStreamingDelta,
    finalizeStreamingMessage,
    addConversation,
    setActiveConversation,
  } = useConversationStore();

  const { addToolCall, updateToolCall, clearToolCalls, activeToolCalls } = useUIStore();

  const [input, setInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [attachments, setAttachments] = useState<{ id: string; file: File; preview: string; name: string }[]>([]);
  const [pendingNewMsg, setPendingNewMsg] = useState<Message | null>(null);

  useEffect(() => {
    if (sessionStatus === "authenticated" && !userId) {
      setChatError("Your account ID is still loading. Refresh this page to reconnect your session.");
    } else if (userId) {
      setChatError(null);
    }
  }, [sessionStatus, userId]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeConv = conversations.find(
    (c) => c.id === (activeConversationId ?? conversationId)
  );
  const messages: Message[] = activeConv?.messages ?? [];

  // Auto-scroll
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "instant",
    });
  }, []);

  useEffect(() => {
    if (isAtBottom) scrollToBottom();
  }, [messages, streamingContent, isAtBottom, scrollToBottom]);

  // Detect scroll position
  const handleScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    setIsAtBottom(atBottom);
  };

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [input]);

  // File handling
  const handleFiles = (files: FileList | File[]) => {
    const newAttachments = Array.from(files).map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      name: file.name,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
    }));
    setAttachments((prev) => [...prev, ...newAttachments]);
  };

  const toBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(",")[1]);
      reader.onerror = (error) => reject(error);
    });

  const handleSend = async (overrideText?: string) => {
    const message = (overrideText ?? input).trim();
    if ((!message && attachments.length === 0) || isStreaming || !userId) return;
    const finalMessage = message || (attachments.length ? "Attached files" : "");
    const currentAttachments = [...attachments];
    
    setChatError(null);
    setInput("");
    setAttachments([]);
    setIsStreaming(true);
    clearToolCalls();

    const currentConvId = activeConversationId ?? undefined;
    let resolvedConvId: string | undefined = currentConvId;

    // Convert attachments for API
    let apiAttachments: { name: string; mimeType: string; data: string }[];
    try {
      apiAttachments = await Promise.all(
        currentAttachments.map(async (a) => ({
          name: a.file.name,
          mimeType: a.file.type,
          data: await toBase64(a.file),
        }))
      );

      await Promise.all(
        currentAttachments.map(async (a) => {
          const isText = a.file.type.startsWith("text/") ||
                        a.file.name.endsWith(".md") ||
                        a.file.name.endsWith(".txt") ||
                        a.file.name.endsWith(".ts") ||
                        a.file.name.endsWith(".js") ||
                        a.file.name.endsWith(".json");

          const content = isText ? await a.file.text() : undefined;

          return registerFile({
            userId,
            source: "chat_upload",
            path: `uploads/${a.file.name}`,
            name: a.file.name,
            mimeType: a.file.type,
            size: a.file.size,
            content,
          });
        })
      );
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Unable to prepare attachments.");
      setInput(message);
      setIsStreaming(false);
      return;
    }

    // Optimistically add user message
    const tempUserMsgId = `temp-user-${Date.now()}`;
    const newUserMsg: Message = {
      id: tempUserMsgId,
      conversationId: currentConvId ?? "pending",
      role: "user",
      content: finalMessage,
      toolCalls: [],
      createdAt: new Date(),
    };

    if (!resolvedConvId) {
      setPendingNewMsg(newUserMsg);
    } else {
      useConversationStore.getState().addMessage(resolvedConvId, newUserMsg);
    }

    setStreamingMessage(`stream-${Date.now()}`, "");

    try {
      const gen = streamChat(userId, finalMessage, currentConvId, apiAttachments);

      for await (const event of gen) {
        switch (event.type) {
          case "message_start":
            setStreamingMessage(event.messageId, "");
            break;

          case "text":
            appendStreamingDelta(event.delta);
            break;

          case "tool_start":
            addToolCall({
              toolCallId: event.toolCallId,
              name: event.name,
              displayName: event.displayName,
              status: "running",
            });
            break;

          case "tool_result":
            updateToolCall(event.toolCallId, {
              status: "done",
              result: event.content,
            });
            break;

          case "tool_error":
            updateToolCall(event.toolCallId, { status: "error" });
            break;

          case "done": {
            resolvedConvId = event.conversationId;
            if (!currentConvId) {
              // New conversation — add to list
              const title = message.slice(0, 60);
              addConversation({
                id: event.conversationId,
                userId,
                title,
                createdAt: new Date(),
                updatedAt: new Date(),
                messages: [
                  { ...newUserMsg, conversationId: event.conversationId },
                ],
              });
              setActiveConversation(event.conversationId);
            }
            finalizeStreamingMessage(event.conversationId, event.messageId);
            setPendingNewMsg(null); // Clear optimistic state
            break;
          }

          case "error":
            console.error("[Chat error]", event.message);
            setChatError(event.message);
            setInput(message);
            if (!currentConvId && event.conversationId) {
              addConversation({
                id: event.conversationId,
                userId,
                title: message.slice(0, 60),
                createdAt: new Date(),
                updatedAt: new Date(),
                messages: [{ ...newUserMsg, conversationId: event.conversationId }],
              });
              setActiveConversation(event.conversationId);
            }
            setPendingNewMsg(null);
            setIsStreaming(false);
            setStreamingMessage(null);
            break;
        }
      }
    } catch (err) {
      console.error("[Stream error]", err);
      setChatError(err instanceof Error ? err.message : "The chat request failed.");
      setInput(message);
      setPendingNewMsg(null);
    } finally {
      setIsStreaming(false);
      clearToolCalls();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStreamingMessage(null);
    clearToolCalls();
  };

  const isEmpty = messages.length === 0 && !streamingMessageId && !pendingNewMsg;

  return (
    <div 
      className={cn("flex flex-col h-full relative transition-colors", isDragging && "ring-inset ring-2 ring-amber-600/30")}
      style={{ background: isDragging ? "rgba(196,122,43,0.04)" : undefined }}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
      }}
    >
      {/* ── Messages Area ─────────────────────────────────────── */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto scroll-area px-4 py-6 space-y-1"
      >
        {isEmpty ? (
          <EmptyState onSelect={(text) => handleSend(text)} />
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}

            {pendingNewMsg && (
              <MessageBubble key={pendingNewMsg.id} message={pendingNewMsg} />
            )}

            {/* Streaming assistant message */}
            {streamingMessageId && (
              <MessageBubble
                key="streaming"
                message={{
                  id: "streaming",
                  conversationId: activeConversationId ?? "",
                  role: "assistant",
                  content: streamingContent,
                  toolCalls: [],
                  createdAt: new Date(),
                }}
                isStreaming
              />
            )}
          </>
        )}

        {/* Active tool calls */}
        <AnimatePresence>
          {activeToolCalls.filter((t) => t.status === "running").map((tc) => (
            <ToolCallIndicator key={tc.toolCallId} toolCall={tc} />
          ))}
        </AnimatePresence>

        {chatError && (
          <div
            role="alert"
            className="mx-auto my-3 max-w-3xl rounded-xl px-4 py-3 text-sm"
            style={{ color: "var(--error)", background: "var(--error-bg)" }}
          >
            {chatError}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom button */}
      <AnimatePresence>
        {!isAtBottom && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => scrollToBottom()}
            className="absolute bottom-24 right-6 w-9 h-9 rounded-full flex items-center justify-center z-10"
            style={{
              background: "rgba(196,122,43,0.85)",
              boxShadow: "0 0 20px rgba(196,122,43,0.4)",
            }}
          >
            <ChevronDown size={16} color="#FAF4EE" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Input Area ────────────────────────────────────────── */}
      <div className="px-4 pb-5 pt-3">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2 px-1">
            {attachments.map((a) => (
              <div key={a.id} className="relative group flex items-center rounded-lg p-1 pr-3"
                style={{ background: "rgba(196,122,43,0.1)", border: "1px solid rgba(196,122,43,0.2)" }}>
                {a.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.preview} alt="preview" className="w-8 h-8 rounded object-cover mr-2" />
                ) : (
                  <div className="w-8 h-8 rounded flex items-center justify-center mr-2"
                    style={{ background: "rgba(196,122,43,0.15)" }}>
                    <Paperclip size={14} style={{ color: "var(--amber)" }} />
                  </div>
                )}
                <span className="text-xs truncate max-w-[120px]" style={{ color: "var(--text-warm)" }}>{a.name}</span>
                <button 
                  onClick={() => setAttachments(prev => prev.filter(x => x.id !== a.id))}
                  className="absolute -top-1.5 -right-1.5 rounded-full w-4 h-4 flex items-center justify-center hidden group-hover:flex"
                  style={{ background: "#C05050" }}
                >
                  <span className="text-white text-[10px]">×</span>
                </button>
              </div>
            ))}
          </div>
        )}
        
        <div
          className={cn(
            "relative rounded-2xl overflow-hidden transition-all",
            isDragging && "ring-2 ring-amber-400"
          )}
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-medium)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything — search emails, read files, check calendar…"
            disabled={isStreaming}
            rows={1}
            className="w-full bg-transparent px-4 pt-3.5 pb-12 resize-none outline-none text-sm font-sans leading-relaxed"
            style={{ color: "var(--text-primary)", caretColor: "var(--brand)" }}
          />

          <input 
            type="file" 
            multiple 
            className="hidden" 
            ref={fileInputRef} 
            onChange={(e) => e.target.files && handleFiles(e.target.files)} 
          />

          {/* Bottom toolbar */}
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 pb-2.5">
            <div className="flex items-center gap-1">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 rounded-lg transition-all"
                style={{ color: "var(--text-muted)" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--brand)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}
              >
                <Paperclip size={15} />
              </button>
              <button 
                className="p-1.5 rounded-lg transition-all"
                style={{ color: "var(--text-muted)" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--brand)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-muted)"; }}
              >
                <Mic size={15} />
              </button>
              <span className="text-xs ml-1" style={{ color: "var(--text-faint)" }}>
                {input.length > 0 && `${input.length} chars`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs hidden sm:block" style={{ color: "var(--text-faint)" }}>
                ⏎ Send · Shift+⏎ newline
              </span>
              {isStreaming ? (
                <motion.button
                  onClick={handleStop}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{ background: "var(--error-bg)", border: "1px solid rgba(192,57,43,0.2)", color: "var(--error)" }}
                  whileTap={{ scale: 0.95 }}>
                  <StopCircle size={13} /> Stop
                </motion.button>
              ) : (
                <motion.button
                  onClick={() => handleSend()}
                  disabled={(!input.trim() && attachments.length === 0) || !userId}
                  title={!userId ? "Your account session is still loading" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all",
                    (input.trim() || attachments.length > 0) && userId ? "opacity-100 cursor-pointer" : "opacity-35 cursor-not-allowed"
                  )}
                  style={{
                    background: "var(--brand)",
                    color: "white",
                    boxShadow: (input.trim() || attachments.length > 0) ? "0 2px 10px rgba(124,74,30,0.35)" : "none",
                  }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}>
                  <Send size={13} /> Send
                </motion.button>
              )}
            </div>
          </div>
        </div>

        <p className="text-center text-xs mt-2" style={{ color: "var(--text-faint)" }}>
          Powered by Groq · LLaMA 3.1 8B · MCP Tool Routing
        </p>
      </div>
    </div>
  );
}

function EmptyState({ onSelect }: { onSelect: (text: string) => void }) {
  const suggestions = [
    "Summarize my last 10 emails",
    "What meetings do I have tomorrow?",
    "Show open PRs in my GitHub repos",
    "Find files about 'budget 2025' in Drive",
    "What was discussed in #general today on Slack?",
    "Add a task to my Notion workspace",
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-10"
      >
        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-5 animate-float"
          style={{ background: "var(--brand-light)", border: "1px solid rgba(124,74,30,0.15)" }}
        >
          <Sparkles size={28} style={{ color: "var(--brand)" }} />
        </div>
        <h2 className="text-2xl font-extrabold mb-2" style={{ color: "var(--text-primary)" }}>OmniChat</h2>
        <p className="text-sm max-w-sm mx-auto" style={{ color: "var(--text-muted)" }}>
          Your universal AI assistant. Ask anything about your emails, files, calendar, code, or messages.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg"
      >
        {suggestions.map((s, i) => (
          <motion.button
            key={s}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            onClick={() => onSelect(s)}
            className="card-hover text-left px-4 py-3 text-xs rounded-xl"
            style={{ color: "var(--text-secondary)" }}
          >
            {s}
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
