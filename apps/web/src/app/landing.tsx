"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import {
  MessageSquare, ArrowRight, Zap, Shield, Globe,
  Mail, Calendar, Github, FileText, Hash, Video,
  Star, Search, ChevronDown, Check, Cpu, Sparkles, Lock,
} from "lucide-react";

/* ── Animation variants ───────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  }),
};
const stagger = { show: { transition: { staggerChildren: 0.08 } } };

/* ── Data ─────────────────────────────────────────────────── */
const integrations = [
  { icon: Mail,     name: "Gmail",    color: "#EA4335", bg: "#FEF2F2" },
  { icon: Calendar, name: "Calendar", color: "#1A73E8", bg: "#EBF2FF" },
  { icon: Github,   name: "GitHub",   color: "#24292E", bg: "#F3F4F6" },
  { icon: FileText, name: "Notion",   color: "#5C5043", bg: "#F8F5F0" },
  { icon: Hash,     name: "Slack",    color: "#4A154B", bg: "#F9F0FA" },
  { icon: Video,    name: "Zoom",     color: "#2D8CFF", bg: "#EEF5FF" },
  { icon: Globe,    name: "Drive",    color: "#34A853", bg: "#F0FAF3" },
  { icon: Hash,     name: "Discord",  color: "#5865F2", bg: "#F0F1FF" },
];

const features = [
  {
    icon: Cpu,
    title: "Agentic AI Engine",
    desc: "Multi-step reasoning with automatic tool selection. Claude doesn't just chat — it acts.",
    color: "#7C4A1E",
    bg: "#F5EDE3",
  },
  {
    icon: Lock,
    title: "Enterprise-grade Security",
    desc: "AES-256 encryption for every token and credential. Zero plaintext storage, ever.",
    color: "#1A73E8",
    bg: "#EBF2FF",
  },
  {
    icon: Zap,
    title: "Real-time Streaming",
    desc: "Watch responses compose in real-time. Live tool call indicators show you every step.",
    color: "#E8922A",
    bg: "#FFF3E0",
  },
  {
    icon: Sparkles,
    title: "RAG File Memory",
    desc: "Drag in any file — PDFs, code, docs — and the AI remembers their content forever.",
    color: "#2E7D52",
    bg: "#F0FBF4",
  },
];

const testimonials = [
  { name: "Priya S.", role: "Product Manager", text: "I replaced 6 apps with OmniChat. My emails, calendar, GitHub PRs — all in one place." },
  { name: "Alex K.", role: "Startup Founder", text: "The RAG memory feature is mind-blowing. I can ask about a PDF I uploaded 2 weeks ago." },
  { name: "Rohan M.", role: "Engineer", text: "Finally, an AI that actually uses my tools. Notion tasks, Slack messages, GitHub Issues seamlessly." },
];

const plans = [
  { name: "Free", price: "$0", desc: "Perfect for individuals", features: ["11 integrations", "RAG file memory", "Unlimited chats", "OpenRouter free AI"], cta: "Get started free", highlight: false },
  { name: "Pro", price: "$12", desc: "/month · Most popular", features: ["Everything in Free", "Priority AI (GPT-4o, Claude 3.5)", "Advanced analytics", "Priority support"], cta: "Start free trial", highlight: true },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-base)", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

      {/* ╔══════════════════════╗
          ║  STICKY NAVBAR       ║
          ╚══════════════════════╝ */}
      <nav className="fixed top-0 inset-x-0 z-50 glass-light"
        style={{ borderBottom: "1px solid rgba(0,0,0,0.07)" }}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
              <MessageSquare size={16} color="white" />
            </div>
            <span className="font-bold text-lg" style={{ color: "var(--text-primary)" }}>OmniChat</span>
          </div>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-6">
            {["Features", "Integrations", "Pricing"].map(l => (
              <a key={l} href={`#${l.toLowerCase()}`}
                className="text-sm font-medium transition-colors duration-150"
                style={{ color: "var(--text-muted)" }}
                onMouseEnter={e => (e.currentTarget.style.color = "var(--text-primary)")}
                onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}>
                {l}
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost text-sm hidden sm:inline-flex">Sign in</Link>
            <button onClick={() => signIn("google", { callbackUrl: "/chat" })}
              className="btn-primary text-sm">
              Get started free <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </nav>

      {/* ╔══════════════════════╗
          ║  HERO SECTION        ║
          ╚══════════════════════╝ */}
      <section className="relative pt-36 pb-28 px-6 overflow-hidden">
        {/* Warm gradient background blob */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, rgba(232,146,42,0.12) 0%, rgba(212,136,74,0.07) 40%, transparent 70%)",
            filter: "blur(40px)", top: "-60px"
          }} />
        <div className="absolute top-20 left-[10%] w-64 h-64 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(124,74,30,0.07) 0%, transparent 70%)", filter: "blur(30px)" }} />
        <div className="absolute top-40 right-[8%] w-48 h-48 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(232,146,42,0.09) 0%, transparent 70%)", filter: "blur(25px)" }} />

        <motion.div variants={stagger} initial="hidden" animate="show"
          className="relative z-10 max-w-4xl mx-auto text-center">

          {/* Badge */}
          <motion.div variants={fadeUp} className="mb-6">
            <span className="badge-amber text-xs">
              <Star size={10} fill="currentColor" /> Powered by free AI · No credit card required
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1 variants={fadeUp} custom={1}
            className="font-extrabold text-5xl sm:text-6xl lg:text-7xl leading-[1.06] tracking-tight mb-6"
            style={{ color: "var(--text-primary)" }}>
            Your entire workspace,
            <br />
            <span className="text-gradient-animated">one conversation</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p variants={fadeUp} custom={2}
            className="text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ color: "var(--text-muted)" }}>
            OmniChat connects Gmail, Drive, GitHub, Notion, Slack and more — letting you manage your entire digital life through one smart AI conversation.
          </motion.p>

          {/* CTA buttons */}
          <motion.div variants={fadeUp} custom={3}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button
              onClick={() => signIn("google", { callbackUrl: "/chat" })}
              className="btn-primary text-base px-8 py-3.5 animate-pulse-glow"
              style={{ borderRadius: "14px" }}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google — it&apos;s free
            </button>
            <a href="#features" className="btn-secondary text-base px-7 py-3.5" style={{ borderRadius: "14px" }}>
              See how it works <ChevronDown size={16} />
            </a>
          </motion.div>

          {/* Social proof */}
          <motion.div variants={fadeUp} custom={4}
            className="flex items-center justify-center gap-6 flex-wrap">
            {[
              { val: "11+", label: "Integrations" },
              { val: "Free", label: "AI via OpenRouter" },
              { val: "AES-256", label: "Secure" },
              { val: "MCP", label: "Protocol" },
            ].map(s => (
              <div key={s.label} className="text-center px-4">
                <div className="text-xl font-bold" style={{ color: "var(--brand)" }}>{s.val}</div>
                <div className="text-xs" style={{ color: "var(--text-muted)" }}>{s.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* App screenshot mockup */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.55, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-4xl mx-auto mt-16"
        >
          <div className="rounded-2xl overflow-hidden"
            style={{ border: "1px solid var(--border-light)", boxShadow: "var(--shadow-xl)", background: "white" }}>
            {/* Window chrome */}
            <div className="flex items-center gap-2 px-4 py-3"
              style={{ background: "#F8F6F3", borderBottom: "1px solid var(--border-light)" }}>
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ background: "#FF5F57" }} />
                <div className="w-3 h-3 rounded-full" style={{ background: "#FFBD2E" }} />
                <div className="w-3 h-3 rounded-full" style={{ background: "#28C840" }} />
              </div>
              <div className="flex-1 mx-4">
                <div className="flex items-center gap-2 px-3 py-1 rounded-lg text-xs mx-auto max-w-xs"
                  style={{ background: "white", border: "1px solid var(--border-light)", color: "var(--text-muted)" }}>
                  <Search size={11} />
                  app.omnichat.ai/chat
                </div>
              </div>
              <div className="flex items-center gap-2">
                {integrations.slice(0,4).map(int => (
                  <div key={int.name} className="w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: int.bg }}>
                    <int.icon size={11} style={{ color: int.color }} />
                  </div>
                ))}
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>+4 more</span>
              </div>
            </div>

            {/* Chat interface */}
            <div className="flex h-64">
              {/* Mini sidebar */}
              <div className="w-12 flex flex-col items-center py-3 gap-3"
                style={{ background: "#1A1210", borderRight: "1px solid rgba(255,255,255,0.05)" }}>
                <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
                  <MessageSquare size={12} color="white" />
                </div>
                <div className="w-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
              </div>

              {/* Messages */}
              <div className="flex-1 p-5 space-y-4 overflow-hidden">
                <div className="flex gap-3">
                  <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>M</div>
                  <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm max-w-xs"
                    style={{ background: "var(--bg-muted)", color: "var(--text-primary)", border: "1px solid var(--border-light)" }}>
                    Summarize my unread emails and create a Notion task for the urgent ones.
                  </div>
                </div>

                <div className="flex gap-3 justify-end">
                  <div className="text-sm max-w-sm">
                    <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm"
                      style={{ background: "white", border: "1px solid var(--border-light)", boxShadow: "var(--shadow-sm)", color: "var(--text-primary)" }}>
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="tool-pill text-xs">📧 Searching Gmail...</span>
                      </div>
                      Found <strong>3 urgent emails</strong>. Most critical: <strong style={{ color: "var(--brand)" }}>Q2 budget review — due 5PM today.</strong>
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className="tool-pill text-xs">✅ Created Notion task</span>
                      </div>
                    </div>
                  </div>
                  <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
                    <Sparkles size={13} color="white" />
                  </div>
                </div>
              </div>
            </div>

            {/* Input bar */}
            <div className="px-5 py-3" style={{ borderTop: "1px solid var(--border-light)", background: "var(--bg-base)" }}>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
                style={{ background: "white", border: "1px solid var(--border-medium)" }}>
                <span style={{ color: "var(--text-faint)" }}>Ask anything — emails, files, calendar, code...</span>
                <div className="ml-auto w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: "var(--brand)" }}>
                  <ArrowRight size={13} color="white" />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ╔══════════════════════╗
          ║  INTEGRATIONS        ║
          ╚══════════════════════╝ */}
      <section id="integrations" className="py-20 px-6" style={{ background: "var(--bg-muted)" }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.p variants={fadeUp}
              className="text-center text-xs font-semibold uppercase tracking-widest mb-10"
              style={{ color: "var(--text-muted)" }}>
              Connect your entire stack
            </motion.p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {integrations.map(({ icon: Icon, name, color, bg }, i) => (
                <motion.div key={name} variants={fadeUp} custom={i}
                  className="card-hover flex flex-col items-center gap-2.5 p-4 text-center"
                  style={{ borderRadius: "16px" }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                    style={{ background: bg }}>
                    <Icon size={20} style={{ color }} />
                  </div>
                  <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>{name}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ╔══════════════════════╗
          ║  FEATURES            ║
          ╚══════════════════════╝ */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
            className="text-center mb-16">
            <motion.span variants={fadeUp} className="section-label mb-5 inline-flex">Why OmniChat</motion.span>
            <motion.h2 variants={fadeUp} custom={1}
              className="font-extrabold text-4xl sm:text-5xl mt-5 tracking-tight"
              style={{ color: "var(--text-primary)" }}>
              Built for the{" "}
              <span className="text-gradient-brand">modern knowledge worker</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2}
              className="text-base mt-4 max-w-xl mx-auto"
              style={{ color: "var(--text-muted)" }}>
              This is not just another chatbot. OmniChat is a genuine AI co-pilot wired into your daily workflow.
            </motion.p>
          </motion.div>

          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
            className="grid md:grid-cols-2 gap-5">
            {features.map(({ icon: Icon, title, desc, color, bg }, i) => (
              <motion.div key={title} variants={fadeUp} custom={i} className="card-feature">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: bg }}>
                  <Icon size={24} style={{ color }} />
                </div>
                <h3 className="font-bold text-lg mb-2" style={{ color: "var(--text-primary)" }}>{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ╔══════════════════════╗
          ║  TESTIMONIALS        ║
          ╚══════════════════════╝ */}
      <section className="py-20 px-6" style={{ background: "var(--bg-muted)" }}>
        <div className="max-w-4xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.p variants={fadeUp}
              className="text-center text-xs font-semibold uppercase tracking-widest mb-10"
              style={{ color: "var(--text-muted)" }}>
              Loved by power users
            </motion.p>
            <div className="grid md:grid-cols-3 gap-5">
              {testimonials.map((t, i) => (
                <motion.div key={t.name} variants={fadeUp} custom={i} className="card p-5">
                  <div className="flex mb-3">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star key={j} size={13} fill="#E8922A" style={{ color: "#E8922A" }} />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{t.name}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>{t.role}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ╔══════════════════════╗
          ║  PRICING             ║
          ╚══════════════════════╝ */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
            className="text-center mb-12">
            <motion.span variants={fadeUp} className="section-label mb-5 inline-flex">Pricing</motion.span>
            <motion.h2 variants={fadeUp} custom={1}
              className="font-extrabold text-4xl mt-5"
              style={{ color: "var(--text-primary)" }}>Simple, transparent pricing</motion.h2>
          </motion.div>

          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
            className="grid md:grid-cols-2 gap-5">
            {plans.map((plan, i) => (
              <motion.div key={plan.name} variants={fadeUp} custom={i}
                className="rounded-2xl p-7 transition-all duration-200"
                style={{
                  background: plan.highlight ? "var(--brand)" : "white",
                  border: plan.highlight ? "none" : "1px solid var(--border-light)",
                  boxShadow: plan.highlight ? "0 20px 60px rgba(124,74,30,0.25)" : "var(--shadow-sm)",
                }}>
                <p className="font-bold text-sm mb-1" style={{ color: plan.highlight ? "rgba(255,255,255,0.7)" : "var(--text-muted)" }}>
                  {plan.name}
                </p>
                <div className="flex items-end gap-1 mb-1">
                  <span className="text-4xl font-black" style={{ color: plan.highlight ? "white" : "var(--text-primary)" }}>
                    {plan.price}
                  </span>
                </div>
                <p className="text-xs mb-6" style={{ color: plan.highlight ? "rgba(255,255,255,0.6)" : "var(--text-muted)" }}>
                  {plan.desc}
                </p>
                <ul className="space-y-2.5 mb-7">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2.5 text-sm"
                      style={{ color: plan.highlight ? "rgba(255,255,255,0.9)" : "var(--text-secondary)" }}>
                      <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: plan.highlight ? "rgba(255,255,255,0.2)" : "var(--bg-muted)" }}>
                        <Check size={10} style={{ color: plan.highlight ? "white" : "var(--success)" }} />
                      </div>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => signIn("google", { callbackUrl: "/chat" })}
                  className="w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200"
                  style={{
                    background: plan.highlight ? "white" : "var(--brand)",
                    color: plan.highlight ? "var(--brand)" : "white",
                    boxShadow: plan.highlight ? "0 4px 12px rgba(0,0,0,0.15)" : "0 2px 8px rgba(124,74,30,0.25)",
                  }}>
                  {plan.cta}
                </button>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ╔══════════════════════╗
          ║  FINAL CTA           ║
          ╚══════════════════════╝ */}
      <section className="py-24 px-6 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #1A1210 0%, #2C1A0E 50%, #1A1210 100%)" }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(232,146,42,0.15) 0%, transparent 60%)" }} />
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
          className="relative z-10 max-w-2xl mx-auto text-center">
          <motion.h2 variants={fadeUp}
            className="font-extrabold text-4xl sm:text-5xl mb-5 tracking-tight" style={{ color: "white" }}>
            Stop switching between{" "}
            <span className="text-gradient-brand">12 apps.</span>
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="text-base mb-10" style={{ color: "rgba(255,255,255,0.55)" }}>
            Start for free. No credit card. Connect your tools in under 60 seconds.
          </motion.p>
          <motion.button variants={fadeUp} custom={2}
            onClick={() => signIn("google", { callbackUrl: "/chat" })}
            className="btn-primary text-base px-10 py-4"
            style={{ borderRadius: "14px", background: "white", color: "var(--brand)", boxShadow: "0 8px 30px rgba(255,255,255,0.15)" }}>
            Start for free — with Google
            <ArrowRight size={16} />
          </motion.button>
        </motion.div>
      </section>

      {/* ╔══════════════════════╗
          ║  FOOTER              ║
          ╚══════════════════════╝ */}
      <footer className="py-8 px-6" style={{ background: "#120D09", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C4A1E, #D4884A)" }}>
              <MessageSquare size={12} color="white" />
            </div>
            <span className="font-semibold text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>OmniChat</span>
          </div>
          <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>
            © 2025 OmniChat · Powered by OpenRouter &amp; MCP Protocol
          </p>
        </div>
      </footer>
    </div>
  );
}
