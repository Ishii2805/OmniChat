"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Settings, Plus, Trash2, ChevronRight, LogOut } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { useConversationStore, useUIStore } from "@/lib/store";
import { fetchConversations, deleteConversation } from "@/lib/api";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";

export function Sidebar() {
  const { data: session } = useSession();
  const userId = (session?.user as { id?: string })?.id ?? "";
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const { conversations, setConversations, activeConversationId, setActiveConversation, removeConversation } = useConversationStore();

  const { data } = useQuery({
    queryKey: ["conversations", userId],
    queryFn: () => fetchConversations(userId),
    enabled: !!userId,
  });

  useEffect(() => {
    if (data) setConversations(data);
  }, [data, setConversations]);

  const handleDelete = async (e: React.MouseEvent, convId: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!userId) return;
    try {
      await deleteConversation(convId, userId);
      removeConversation(convId);
    } catch (err) { console.error(err); }
  };

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 z-20 lg:hidden"
            style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={toggleSidebar}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen ? 0 : "-100%" }}
        transition={{ type: "spring", damping: 26, stiffness: 220 }}
        className={cn("fixed left-0 top-0 bottom-0 z-30 w-64 flex flex-col sidebar-dark", "lg:relative lg:translate-x-0 lg:z-auto")}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
              <MessageSquare size={13} color="white" />
            </div>
            <span className="font-bold text-sm" style={{ color: "rgba(255,255,255,0.85)" }}>OmniChat</span>
          </div>
          <button
            onClick={() => setActiveConversation(null)}
            title="New Chat"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
          >
            <Plus size={14} style={{ color: "rgba(255,255,255,0.5)" }} />
          </button>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto scroll-area py-2 px-2">
          <p className="text-[10px] font-semibold uppercase tracking-widest px-2 mb-2 mt-1"
            style={{ color: "rgba(255,255,255,0.2)" }}>
            Conversations
          </p>

          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-3 text-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <MessageSquare size={20} style={{ color: "rgba(255,255,255,0.15)" }} />
              </div>
              <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>No conversations yet</p>
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.15)" }}>Start chatting below!</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {conversations.map((conv) => (
                <motion.div
                  key={conv.id}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  onClick={() => setActiveConversation(conv.id)}
                  className={cn("chat-item cursor-pointer group w-full", activeConversationId === conv.id && "active")}
                >
                  <MessageSquare size={12} className="flex-shrink-0 opacity-60" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{conv.title}</p>
                    <p className="text-[10px] truncate opacity-50">
                      {formatDistanceToNow(new Date(conv.updatedAt ?? conv.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, conv.id)}
                    className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-0.5 rounded transition-all"
                    style={{ color: "rgba(255,255,255,0.3)" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#F87171"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.3)"; }}
                  >
                    <Trash2 size={11} />
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-3 space-y-1" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <Link
            href="/integrations"
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150"
            style={{ color: "rgba(255,255,255,0.4)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.05)"; (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.7)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.4)"; }}
          >
            <Settings size={13} />
            Integrations
            <ChevronRight size={11} className="ml-auto opacity-40" />
          </Link>

          {session?.user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl mt-1"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {session.user.image ? (
                <Image src={session.user.image} alt={session.user.name ?? "User"} width={26} height={26} className="rounded-lg" />
              ) : (
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
                  {session.user.name?.[0]?.toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: "rgba(255,255,255,0.7)" }}>{session.user.name}</p>
                <p className="text-[10px] truncate" style={{ color: "rgba(255,255,255,0.25)" }}>{session.user.email}</p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="p-1 rounded-lg transition-all"
                title="Sign out"
                style={{ color: "rgba(255,255,255,0.25)" }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#F87171"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.25)"; }}
              >
                <LogOut size={12} />
              </button>
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
}
