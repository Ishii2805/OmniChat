"use client";

import { Sidebar } from "./Sidebar";
import { ChatPanel } from "./ChatPanel";
import { CommandPalette } from "./CommandPalette";
import { useUIStore } from "@/lib/store";
import { Menu, Command, Zap } from "lucide-react";

interface ChatLayoutProps { conversationId?: string; }

export function ChatLayout({ conversationId }: ChatLayoutProps) {
  const { sidebarOpen, toggleSidebar, setCommandPaletteOpen } = useUIStore();

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--bg-base)" }}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center gap-3 px-5 h-13 flex-shrink-0"
          style={{ height: "52px", background: "var(--bg-panel)", borderBottom: "1px solid var(--border-light)" }}>
          <button onClick={toggleSidebar} className="lg:hidden p-1.5 rounded-lg btn-ghost">
            <Menu size={16} style={{ color: "var(--text-muted)" }} />
          </button>
          <div className="flex-1 flex items-center gap-1.5">
            <span className="text-xs" style={{ color: "var(--text-faint)" }}>OmniChat</span>
            <span className="text-xs" style={{ color: "var(--text-faint)" }}>/</span>
            <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>Chat</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full badge-amber">
            <Zap size={10} fill="currentColor" />
            <span className="text-[10px] font-semibold">OpenRouter Auto (Free)</span>
          </div>
          <button onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all duration-150 btn-secondary"
            style={{ padding: "6px 12px" }}>
            <Command size={11} /> Search
            <kbd className="text-[10px] px-1.5 py-0.5 rounded ml-0.5"
              style={{ background: "var(--bg-muted)", border: "1px solid var(--border-light)", color: "var(--text-muted)" }}>
              ⌘K
            </kbd>
          </button>
        </header>
        <main className="flex-1 overflow-hidden" style={{ background: "var(--bg-surface)" }}>
          <ChatPanel conversationId={conversationId} />
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}
