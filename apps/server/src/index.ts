import "./lib/env.js";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { prettyJSON } from "hono/pretty-json";
import { prisma } from "@omnichat/db";
import { chatRouter } from "./routes/chat.js";
import { integrationsRouter } from "./routes/integrations.js";
import { filesRouter } from "./routes/files.js";

// Initialize Background Workers
import "./workers/indexing.js";

const app = new Hono();

// ── Global Middleware ─────────────────────────────────────────
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.APP_URL ?? "http://localhost:3000",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Cookie"],
  })
);
app.use("*", prettyJSON());

// ── Health Check ─────────────────────────────────────────────
app.get("/health", (c) =>
  c.json({ status: "ok", timestamp: new Date().toISOString(), service: "omnichat-server" })
);

// ── API Routes ────────────────────────────────────────────────
app.route("/api/chat", chatRouter);
app.route("/api/integrations", integrationsRouter);
app.route("/api/files", filesRouter);

// ── 404 Handler ───────────────────────────────────────────────
app.notFound((c) => c.json({ success: false, error: "Route not found" }, 404));

// ── Error Handler ─────────────────────────────────────────────
app.onError((err, c) => {
  console.error("[Server Error]", err);
  return c.json(
    { success: false, error: err.message ?? "Internal server error" },
    500
  );
});

// ── Start ────────────────────────────────────────────────────
const port = Number(process.env.PORT ?? 3003);

void prisma
  .$connect()
  .then(() => {
    console.log("[DB] Prisma connected successfully.");
  })
  .catch((error) => {
    console.error("[DB] Prisma connection failed. Ensure DATABASE_URL is valid and the database is accessible.", error);
  });

serve({ fetch: app.fetch, port }, () => {
  console.log(`\n🚀 OmniChat Server running on http://localhost:${port}`);
  console.log(`   Health: http://localhost:${port}/health\n`);
});

export default app;
