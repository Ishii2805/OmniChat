"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Command, X, Clock, File, Mail, Calendar, Github, Hash } from "lucide-react";
import { useUIStore, useConversationStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import Fuse from "fuse.js";

interface SearchResult {
  type: "conversation" | "file" | "action";
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}

const QUICK_ACTIONS: SearchResult[] = [
  { type: "action", id: "action-email", title: "Summarize my last 10 emails", subtitle: "Gmail", icon: <Mail size={14} /> },
  { type: "action", id: "action-calendar", title: "What meetings do I have tomorrow?", subtitle: "Calendar", icon: <Calendar size={14} /> },
  { type: "action", id: "action-github", title: "Show open PRs in my repos", subtitle: "GitHub", icon: <Github size={14} /> },
  { type: "action", id: "action-slack", title: "Show unread Slack messages", subtitle: "Slack", icon: <Hash size={14} /> },
  { type: "action", id: "action-files", title: "Browse my Downloads folder", subtitle: "Filesystem", icon: <File size={14} /> },
  { type: "action", id: "action-connect", title: "Connect a new service", subtitle: "Integrations", icon: <Command size={14} /> },
  { type: "action", id: "action-clear", title: "Clear current chat history", subtitle: "Session", icon: <X size={14} /> },
];

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useUIStore();
  const { conversations, setActiveConversation } = useConversationStore();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>(QUICK_ACTIONS);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === "Escape" && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  // Focus input when opened
  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery("");
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [commandPaletteOpen]);

  // Fuse.js search
  useEffect(() => {
    if (!query.trim()) {
      setResults(QUICK_ACTIONS);
      return;
    }

    const conversationResults: SearchResult[] = conversations.map((c) => ({
      type: "conversation" as const,
      id: c.id,
      title: c.title,
      subtitle: `Conversation · ${new Date(c.createdAt).toLocaleDateString()}`,
      icon: <Clock size={14} />,
    }));

    const allItems = [...QUICK_ACTIONS, ...conversationResults];
    const fuse = new Fuse(allItems, { keys: ["title", "subtitle"], threshold: 0.4 });
    const found = fuse.search(query).map((r) => r.item);
    setResults(found.length ? found : allItems.slice(0, 6));
    setSelectedIdx(0);
  }, [query, conversations]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter" && results[selectedIdx]) {
      handleSelect(results[selectedIdx]);
    }
  };

  const handleSelect = (result: SearchResult) => {
    if (result.type === "conversation") {
      setActiveConversation(result.id);
    } else if (result.type === "action") {
      // Inject into chat input — for now set as query
      const chatInput = document.querySelector(
        'textarea[placeholder*="Ask anything"]'
      ) as HTMLTextAreaElement | null;
      if (chatInput) {
        const nativeInput = Object.getOwnPropertyDescriptor(
          window.HTMLTextAreaElement.prototype,
          "value"
        );
        nativeInput?.set?.call(chatInput, result.title);
        chatInput.dispatchEvent(new Event("input", { bubbles: true }));
        chatInput.focus();
      }
    }
    setCommandPaletteOpen(false);
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandPaletteOpen(false)}
          />

          {/* Palette */}
          <motion.div
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-xl z-50 px-4"
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-medium)",
                boxShadow: "0 25px 60px rgba(0,0,0,0.5), 0 0 40px rgba(196,122,43,0.12)",
              }}
            >
              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b"
                style={{ borderColor: "var(--border-subtle)" }}>
                <Search size={16} style={{ color: "var(--text-muted)" }} className="flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search conversations, files, or try an action…"
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{ color: "var(--text-primary)", caretColor: "var(--brand)" }}
                />
                <div className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded text-[10px]"
                    style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
                    ESC
                  </kbd>
                </div>
              </div>

              {/* Results */}
              <div className="py-2 max-h-80 overflow-y-auto scroll-area">
                {!query && (
                  <p className="text-[10px] font-semibold uppercase tracking-wider px-4 py-1.5"
                    style={{ color: "var(--text-faint)" }}>
                    Quick Actions
                  </p>
                )}
                {results.map((result, idx) => (
                  <button
                    key={result.id}
                    onClick={() => handleSelect(result)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors"
                    style={{
                      background: idx === selectedIdx ? "rgba(196,122,43,0.12)" : undefined,
                      color: idx === selectedIdx ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                    onMouseEnter={(e) => {
                      if (idx !== selectedIdx) (e.currentTarget as HTMLElement).style.background = "rgba(196,122,43,0.06)";
                    }}
                    onMouseLeave={(e) => {
                      if (idx !== selectedIdx) (e.currentTarget as HTMLElement).style.background = "";
                    }}
                  >
                    <span
                      className="flex-shrink-0"
                      style={{ color: idx === selectedIdx ? "var(--brand)" : "var(--text-muted)" }}
                    >
                      {result.icon ?? <Search size={14} />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{result.title}</p>
                      {result.subtitle && (
                        <p className="text-[10px] truncate" style={{ color: "var(--text-muted)" }}>{result.subtitle}</p>
                      )}
                    </div>
                    {idx === selectedIdx && (
                      <kbd className="flex-shrink-0 px-1.5 py-0.5 rounded text-[10px]"
                        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--brand)" }}>
                        ↵
                      </kbd>
                    )}
                  </button>
                ))}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t flex items-center gap-4"
                style={{ borderColor: "var(--border-subtle)" }}>
                {[
                  ["↑↓", "Navigate"],
                  ["↵", "Select"],
                  ["ESC", "Close"],
                ].map(([key, action]) => (
                  <div key={action} className="flex items-center gap-1.5">
                    <kbd className="px-1.5 py-0.5 rounded text-[10px]"
                      style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
                      {key}
                    </kbd>
                    <span className="text-[10px]" style={{ color: "var(--text-faint)" }}>{action}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
