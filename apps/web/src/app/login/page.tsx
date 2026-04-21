"use client";

import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { MessageSquare, Shield, Zap, Globe, ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";

const perks = [
  { icon: Globe,        label: "11 Integrations",    sub: "Gmail, Drive, Slack, Notion & more" },
  { icon: Zap,          label: "Fast AI",             sub: "Powered by LLaMA 3.3 70B via Groq" },
  { icon: Shield,       label: "AES-256 Encrypted",   sub: "Every credential encrypted at rest" },
  { icon: Sparkles,     label: "RAG Memory",          sub: "AI remembers all your uploaded files" },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen flex" style={{ background: "var(--bg-base)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* ── Left panel (hidden on mobile) ──────────────────────── */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] relative overflow-hidden p-12"
        style={{ background: "linear-gradient(160deg, #1E1008 0%, #2C1810 60%, #17100A 100%)" }}>

        {/* Decorative blobs */}
        <div className="absolute top-0 left-0 w-96 h-96 pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(232,146,42,0.12) 0%, transparent 65%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-0 right-0 w-72 h-72 pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(212,136,74,0.08) 0%, transparent 65%)", filter: "blur(35px)" }} />

        {/* Logo */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
            <MessageSquare size={18} color="white" />
          </div>
          <span className="font-bold text-xl" style={{ color: "white" }}>OmniChat</span>
        </div>

        {/* Quote */}
        <div className="relative z-10">
          <div className="w-10 h-1 rounded-full mb-6" style={{ background: "linear-gradient(90deg, #D4884A, #E8922A)" }} />
          <blockquote className="text-2xl font-light leading-snug mb-4" style={{ color: "rgba(255,255,255,0.9)" }}>
            &ldquo;One interface to rule<br />every tool in your stack.&rdquo;
          </blockquote>
          <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
            Connect your emails, calendar, code, files, and communication — and manage everything through a single, intelligent AI conversation.
          </p>
        </div>

        {/* Perks */}
        <div className="relative z-10 space-y-4">
          {perks.map(({ icon: Icon, label, sub }) => (
            <div key={label} className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(232,146,42,0.12)", border: "1px solid rgba(232,146,42,0.18)" }}>
                <Icon size={16} style={{ color: "#E8922A" }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>{label}</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right sign-in panel ────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
        {/* Back link */}
        <Link href="/" className="absolute top-6 left-6 btn-ghost text-xs flex items-center gap-1.5"
          style={{ color: "var(--text-muted)" }}>
          <ArrowLeft size={13} /> Back to home
        </Link>

        {/* Subtle background blob */}
        <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(232,146,42,0.06) 0%, transparent 70%)", filter: "blur(30px)" }} />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm relative z-10"
        >
          {/* Mobile logo only */}
          <div className="flex items-center justify-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
              <MessageSquare size={17} color="white" />
            </div>
            <span className="font-bold text-lg" style={{ color: "var(--text-primary)" }}>OmniChat</span>
          </div>

          <h1 className="text-3xl font-extrabold text-center mb-2 tracking-tight"
            style={{ color: "var(--text-primary)" }}>
            Welcome back
          </h1>
          <p className="text-sm text-center mb-10" style={{ color: "var(--text-muted)" }}>
            Sign in to your universal workspace
          </p>

          {/* Card */}
          <div className="card p-8" style={{ borderRadius: "20px" }}>
            {/* Google button */}
            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => signIn("google", { callbackUrl: "/chat" })}
              className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200"
              style={{
                background: "var(--brand)",
                color: "white",
                boxShadow: "0 4px 16px rgba(124,74,30,0.3)",
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </motion.button>

            {/* Divider */}
            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 h-px" style={{ background: "var(--border-light)" }} />
              <span className="text-xs" style={{ color: "var(--text-faint)" }}>Secured via OAuth 2.0</span>
              <div className="flex-1 h-px" style={{ background: "var(--border-light)" }} />
            </div>

            {/* Trust grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { em: "🔒", t: "AES-256 encrypted" },
                { em: "✅", t: "No passwords stored" },
                { em: "🔑", t: "Revoke anytime" },
                { em: "🛡️", t: "GDPR compliant" },
              ].map(b => (
                <div key={b.t} className="flex items-center gap-2 text-xs"
                  style={{ color: "var(--text-muted)" }}>
                  <span>{b.em}</span> {b.t}
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-center mt-5" style={{ color: "var(--text-faint)" }}>
            By signing in you grant limited OAuth access per your permission settings.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
