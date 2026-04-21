"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import { User, Bot, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { Message } from "@omnichat/types";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

export function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn(
        "group flex gap-3 px-2 py-1",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center mt-0.5",
          isUser
            ? "bg-gradient-to-br from-[#7C4A1E] to-[#D4884A]"
            : "bg-gradient-to-br from-[#2E1E11] to-[#1A1109] border border-[#E8922A]/10"
        )}
      >
        {isUser ? (
          <User size={14} className="text-[#FFF3E0]" />
        ) : (
          <Bot size={14} className="text-[#E8922A]" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          "relative max-w-[80%] flex flex-col",
          isUser ? "items-end" : "items-start"
        )}
      >
        {/* Role label + time */}
        <div
          className={cn(
            "flex items-center gap-2 mb-1",
            isUser ? "flex-row-reverse" : "flex-row"
          )}
        >
          <span className="text-[11px] font-semibold text-slate-500">
            {isUser ? "You" : "OmniChat"}
          </span>
          <span className="text-[10px] text-slate-700">
            {format(new Date(message.createdAt), "h:mm a")}
          </span>
        </div>

        {/* Content bubble */}
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "rounded-tr-sm text-[var(--text-primary)]"
              : "rounded-tl-sm"
          )}
          style={
            isUser
              ? {
                  background: "rgba(196,122,43,0.12)",
                  border: "1px solid rgba(196,122,43,0.2)",
                }
              : {
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                }
          }
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className={cn("prose-chat", isStreaming && message.content && "typing-cursor")}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children, ...props }) {
                    const isBlock = className?.includes("language-");
                    if (isBlock) {
                      return (
                        <div className="relative group/code mt-2 mb-2">
                          <div className="flex items-center justify-between px-3 py-1.5 rounded-t-lg"
                            style={{ background: "rgba(0,0,0,0.4)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {className?.replace("language-", "") || "code"}
                            </span>
                            <CodeCopyButton content={String(children)} />
                          </div>
                          <pre className="m-0 rounded-t-none rounded-b-lg overflow-x-auto p-4"
                            style={{ background: "rgba(4,7,15,0.9)", borderRadius: "0 0 12px 12px" }}>
                            <code className="text-slate-300 text-xs font-mono">{children}</code>
                          </pre>
                        </div>
                      );
                    }
                    return (
                      <code
                        className="text-amber-700 bg-amber-500/10 px-1.5 py-0.5 rounded text-xs font-mono"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                  a({ href, children }) {
                    if (href?.toLowerCase().endsWith(".pdf")) {
                      return (
                        <div className="mt-2 mb-3 border border-slate-700/50 rounded-lg overflow-hidden flex flex-col bg-slate-900/50">
                          <div className="bg-slate-800/80 px-3 py-1.5 border-b border-slate-700/50 flex justify-between items-center text-xs text-slate-300">
                            <span className="truncate mr-4">{children}</span>
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:text-amber-400 flex-shrink-0">
                              Open ↗
                            </a>
                          </div>
                          <object data={href} type="application/pdf" className="w-full h-[300px] bg-slate-100">
                            <p className="text-sm p-4 text-slate-500">PDF cannot be displayed. <a href={href} className="text-blue-500 underline">Download</a></p>
                          </object>
                        </div>
                      );
                    }
                    return (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="text-cyan-400 underline hover:text-cyan-300">
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {message.content || (isStreaming ? "" : "_No response_")}
              </ReactMarkdown>
              {isStreaming && !message.content && (
                <span className="inline-block w-2 h-4 bg-amber-500 animate-blink rounded-sm" />
              )}
            </div>
          )}
        </div>

        {/* Copy button */}
        {!isStreaming && message.content && (
          <button
            onClick={handleCopy}
            className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center gap-1 text-[10px] text-slate-600 hover:text-slate-400 px-2 py-0.5 rounded"
          >
            {copied ? <Check size={10} /> : <Copy size={10} />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </motion.div>
  );
}

function CodeCopyButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
    >
      {copied ? <Check size={10} /> : <Copy size={10} />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}
