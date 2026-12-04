"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, Clock, Wifi, WifiOff, ExternalLink, Loader2 } from "lucide-react";
import type { IntegrationWithStatus } from "@omnichat/types";

// Service definitions
export const SERVICE_DEFINITIONS = [
  {
    service: "google",
    label: "Google (Gmail, Drive, Calendar, Docs)",
    description: "Email, cloud files, calendar events, documents",
    icon: "G",
    color: "from-red-500 to-yellow-400",
    scopes: ["gmail", "drive", "calendar", "docs"],
    oauthProvider: "google",
  },
  {
    service: "slack",
    label: "Slack",
    description: "Channels, DMs, search, and send messages",
    icon: "S",
    color: "from-purple-600 to-purple-900",
    oauthProvider: "slack",
  },
  {
    service: "github",
    label: "GitHub",
    description: "Repositories, PRs, issues, commits",
    icon: "Gh",
    color: "from-slate-700 to-slate-900",
    oauthProvider: "github",
  },
  {
    service: "notion",
    label: "Notion",
    description: "Pages, databases, and blocks",
    icon: "N",
    color: "from-slate-800 to-slate-900",
    oauthProvider: "notion",
  },
  {
    service: "discord",
    label: "Discord",
    description: "Guilds, channels, and messages",
    icon: "D",
    color: "from-indigo-600 to-indigo-900",
    oauthProvider: "discord",
  },
  {
    service: "zoom",
    label: "Zoom",
    description: "Meetings, join links, and recordings",
    icon: "Z",
    color: "from-blue-500 to-blue-900",
    oauthProvider: "zoom",
  },
  {
    service: "teams",
    label: "Microsoft Teams",
    description: "Channels, chat, and meetings via Graph API",
    icon: "T",
    color: "from-purple-700 to-blue-900",
    oauthProvider: "azure-ad",
  },
  {
    service: "filesystem",
    label: "Local Filesystem",
    description: "Browse and read your local files (sandboxed)",
    icon: "FS",
    color: "from-yellow-600 to-orange-700",
    oauthProvider: null, // Always connected
  },
];

interface IntegrationCardProps {
  definition: (typeof SERVICE_DEFINITIONS)[number];
  integration?: IntegrationWithStatus;
  onConnect: (service: string, provider: string | null) => void;
  onDisconnect: (service: string) => void;
  isLoading?: boolean;
}

export function IntegrationCard({
  definition,
  integration,
  onConnect,
  onDisconnect,
  isLoading,
}: IntegrationCardProps) {
  const isConnected = !!integration && integration.status === "connected";
  const isConfigured = !!integration && integration.status === "configured";
  const isExpired = integration?.status === "expired";
  const isFilesystem = definition.service === "filesystem";

  const status = isFilesystem
    ? "connected"
    : isConnected
    ? "connected"
    : isConfigured
    ? "configured"
    : isExpired
    ? "expired"
    : "disconnected";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card-hover p-5"
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center bg-gradient-to-br ${definition.color} flex-shrink-0`}
        >
          <span className="text-white font-bold text-sm">{definition.icon}</span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="text-sm font-semibold text-white">{definition.label}</h3>
            <StatusBadge status={status} />
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">{definition.description}</p>

          {!integration && !isFilesystem && !["google", "github"].includes(definition.oauthProvider ?? "") && (
            <p className="text-[10px] text-amber-500/80 mt-1">
              User OAuth is not available for this service in this build.
            </p>
          )}

          {integration && (isConnected || isConfigured || isExpired) && (
            <p className="text-[10px] text-slate-700 mt-1">
              {isExpired ? (
                <span className="text-amber-600">Token expired — reconnect required</span>
              ) : isConfigured ? (
                <span className="text-slate-400">Configured with server-managed credentials</span>
              ) : (
                <span>
                  Connected · {integration.scopes?.length ?? 0} scope(s)
                </span>
              )}
            </p>
          )}

          {isFilesystem && (
            <p className="text-[10px] text-slate-700 mt-1">
              Always active · sandboxed to allowed paths
            </p>
          )}
        </div>

        {/* Action */}
        <div className="flex-shrink-0">
          {isFilesystem ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-400"
              style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}>
              <CheckCircle2 size={12} />
              Active
            </span>
          ) : isConnected ? (
            <button
              onClick={() => onDisconnect(definition.service)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 transition-all disabled:opacity-50"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)" }}
            >
              {isLoading ? <Loader2 size={11} className="animate-spin" /> : <WifiOff size={11} />}
              Disconnect
            </button>
          ) : definition.oauthProvider === "google" || definition.oauthProvider === "github" ? (
            <button
              onClick={() => onConnect(definition.service, definition.oauthProvider)}
              disabled={isLoading}
              className="btn-primary text-xs px-3 py-1.5 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <Wifi size={11} />
              )}
              {isExpired ? "Reconnect" : "Connect"}
              {definition.oauthProvider && (
                <ExternalLink size={10} className="opacity-60" />
              )}
            </button>
          ) : isConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              Server configured
            </span>
          ) : (
            <button
              type="button"
              disabled
              title="OAuth connection is not implemented for this service yet"
              className="btn-primary text-xs px-3 py-1.5 opacity-40 cursor-not-allowed"
            >
              Not available
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: "connected" | "configured" | "expired" | "disconnected" }) {
  if (status === "connected") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-emerald-400"
        style={{ background: "rgba(16,185,129,0.1)" }}>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-slow" />
        Connected
      </span>
    );
  }
  if (status === "configured") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-sky-300"
        style={{ background: "rgba(56,189,248,0.1)" }}>
        Server configured
      </span>
    );
  }
  if (status === "expired") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-amber-400"
        style={{ background: "rgba(245,158,11,0.1)" }}>
        <Clock size={9} />
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-slate-600"
      style={{ background: "rgba(255,255,255,0.04)" }}>
      <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
      Not connected
    </span>
  );
}
