"use client";

import { motion } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, Zap } from "lucide-react";

interface ToolCallEvent {
  toolCallId: string;
  name: string;
  displayName: string;
  status: "running" | "done" | "error";
  result?: string;
}

interface ToolCallIndicatorProps {
  toolCall: ToolCallEvent;
}

const SERVICE_COLORS: Record<string, string> = {
  gmail: "rgba(234,67,53,0.8)",
  google_drive: "rgba(26,115,232,0.8)",
  google_calendar: "rgba(52,168,83,0.8)",
  slack: "rgba(74,21,75,0.8)",
  github: "rgba(255,255,255,0.7)",
  notion: "rgba(255,255,255,0.7)",
  filesystem: "rgba(248,191,0,0.8)",
  discord: "rgba(88,101,242,0.8)",
  zoom: "rgba(45,140,255,0.8)",
  teams: "rgba(100,65,165,0.8)",
  default: "rgba(124,58,237,0.8)",
};

function getServiceColor(name: string): string {
  const service = name.split("__")[0];
  return SERVICE_COLORS[service] ?? SERVICE_COLORS.default;
}

function getReadableName(displayName: string): string {
  // "gmail → read_emails" → "Reading Gmail emails"
  const parts = displayName.split(" → ");
  if (parts.length === 2) {
    const [svc, action] = parts;
    const readableAction = action.replace(/_/g, " ");
    return `${svc}: ${readableAction}`;
  }
  return displayName.replace(/_/g, " ");
}

export function ToolCallIndicator({ toolCall }: ToolCallIndicatorProps) {
  const color = getServiceColor(toolCall.name);
  const label = getReadableName(toolCall.displayName);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-2 ml-2 mb-1"
    >
      <div
        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
        style={{
          background: `${color.replace("0.8)", "0.1)")}`,
          border: `1px solid ${color.replace("0.8)", "0.25)")}`,
          color: color.replace("0.8)", "1)"),
        }}
      >
        {toolCall.status === "running" && (
          <Loader2 size={11} className="animate-spin" />
        )}
        {toolCall.status === "done" && (
          <CheckCircle2 size={11} />
        )}
        {toolCall.status === "error" && (
          <XCircle size={11} />
        )}
        {label}
      </div>
    </motion.div>
  );
}

// Inline variant shown inside message bubbles
export function InlineToolCallChip({
  name,
  status,
}: {
  name: string;
  status: "running" | "done" | "error";
}) {
  const color = getServiceColor(name);
  const label = name.split("__")[1]?.replace(/_/g, " ") ?? name;

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium mx-0.5"
      style={{
        background: `${color.replace("0.8)", "0.15)")}`,
        border: `1px solid ${color.replace("0.8)", "0.3)")}`,
        color: color.replace("0.8)", "1)"),
      }}
    >
      {status === "running" && <Loader2 size={9} className="animate-spin" />}
      {status === "done" && <Zap size={9} />}
      {label}
    </span>
  );
}
