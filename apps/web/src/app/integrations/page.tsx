"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Settings, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import {
  IntegrationCard,
  SERVICE_DEFINITIONS,
} from "@/components/IntegrationCard";
import { fetchIntegrations, disconnectIntegration } from "@/lib/api";
import { useIntegrationStore } from "@/lib/store";
import type { IntegrationWithStatus } from "@omnichat/types";

export default function IntegrationsPage() {
  const { data: session, status } = useSession();
  const userId = (session?.user as { id?: string })?.id ?? "";
  const { integrations, setIntegrations, removeIntegration } = useIntegrationStore();
  const [loadingService, setLoadingService] = useState<string | null>(null);
  const [githubError, setGithubError] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["integrations", userId],
    queryFn: () => fetchIntegrations(userId),
    enabled: !!userId,
  });

  useEffect(() => {
    if (data) setIntegrations(data);
  }, [data, setIntegrations]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("githubError")) {
      setGithubError(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  if (status === "unauthenticated") {
    redirect("/login");
  }

  const handleConnect = async (service: string, provider: string | null) => {
    if (provider !== "google" && provider !== "github") return;
    setLoadingService(service);
    window.location.href =
      provider === "github"
        ? "/api/integrations/github"
        : `/api/auth/signin/${provider}?callbackUrl=/integrations`;
  };

  const handleDisconnect = async (service: string) => {
    if (!userId) return;
    setLoadingService(service);
    try {
      await disconnectIntegration(userId, service);
      removeIntegration(service);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingService(null);
    }
  };

  return (
    <div className="min-h-screen bg-mesh">
      {/* Header */}
      <header
        className="sticky top-0 z-10 flex items-center gap-3 px-6 h-14 border-b"
        style={{
          background: "var(--bg-panel)",
          borderBottom: "1px solid var(--border-light)",
          backdropFilter: "blur(12px)",
        }}
      >
        <Link href="/chat" className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
          <ArrowLeft size={16} className="text-slate-400" />
        </Link>
        <div className="flex items-center gap-2">
          <Settings size={15} className="text-violet-400" />
          <span className="font-semibold text-white text-sm">Integrations</span>
        </div>
        <div className="flex-1" />
        <button
          onClick={() => refetch()}
          className="btn-ghost text-xs"
          disabled={isLoading}
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold text-white mb-2">Your Integrations</h1>
          <p className="text-slate-500 text-sm">
            Connect services to let OmniChat access emails, files, calendars, repos, and more.
            OAuth tokens are encrypted with AES-256 and stored securely.
          </p>
        </motion.div>

        {githubError && (
          <div
            role="alert"
            className="mb-5 rounded-xl px-4 py-3 text-sm"
            style={{ color: "var(--error)", background: "var(--error-bg)" }}
          >
            GitHub could not be connected. Check that the OAuth app callback URL is
            <code className="mx-1">/api/integrations/github/callback</code> and try again.
          </div>
        )}

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: "Connected", value: integrations.filter((i) => i.status === "connected").length, color: "text-emerald-400" },
            { label: "Available", value: SERVICE_DEFINITIONS.length, color: "text-slate-400" },
            { label: "Server configured", value: integrations.filter((i) => i.status === "configured").length, color: "text-sky-300" },
          ].map(({ label, value, color }) => (
            <div key={label} className="glass-card p-4 text-center">
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-slate-600 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Integration cards */}
        <div className="space-y-3">
          {SERVICE_DEFINITIONS.map((def, i) => {
            const integration = integrations.find((intg) => intg.service === def.service) as
              | IntegrationWithStatus
              | undefined;
            return (
              <motion.div
                key={def.service}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <IntegrationCard
                  definition={def}
                  integration={integration}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                  isLoading={loadingService === def.service}
                />
              </motion.div>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-700 mt-10">
          OmniChat never stores your data — tokens are used only to make API calls on your behalf.
        </p>
      </main>
    </div>
  );
}
