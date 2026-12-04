import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { prisma, encrypt, decrypt } from "@omnichat/db";

export const integrationsRouter = new Hono();

/**
 * GET /api/integrations?userId=xxx
 * Returns all integrations for a user (tokens stripped).
 */
integrationsRouter.get("/", async (c) => {
  const userId = c.req.query("userId");
  if (!userId) return c.json({ success: false, error: "userId required" }, 400);

  const integrations = await prisma.integration.findMany({
    where: { userId },
    select: {
      id: true,
      service: true,
      scopes: true,
      expiresAt: true,
      createdAt: true,
      updatedAt: true,
      accessToken: true,
      refreshToken: false,
    },
  });

  // Determine status per integration. Never treat placeholder tokens as credentials.
  const now = new Date();
  const dbIntegrations = integrations
    .filter((intg) => !decrypt(intg.accessToken).startsWith("mock_"))
    .map(({ accessToken: _accessToken, ...intg }) => ({
      ...intg,
      scopes: JSON.parse(intg.scopes || "[]"),
      status: intg.expiresAt && intg.expiresAt < now ? "expired" : "connected",
    }));

  // These services use server-managed credentials rather than a user OAuth token.
  const configuredServices = [
    {
      service: "discord",
      configured: Boolean(process.env.DISCORD_BOT_TOKEN),
    },
    {
      service: "zoom",
      configured: Boolean(
        process.env.ZOOM_ACCOUNT_ID &&
        process.env.ZOOM_CLIENT_ID &&
        process.env.ZOOM_CLIENT_SECRET
      ),
    },
  ]
    .filter((entry) => entry.configured && !dbIntegrations.some((item) => item.service === entry.service))
    .map(({ service }) => ({
      id: `server-${service}`,
      service,
      scopes: ["server-managed"],
      expiresAt: null,
      createdAt: now,
      updatedAt: now,
      status: "configured",
    }));

  return c.json({ success: true, data: [...dbIntegrations, ...configuredServices] });
});

const upsertSchema = z.object({
  userId: z.string(),
  service: z.string(),
  accessToken: z.string(),
  refreshToken: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  scopes: z.array(z.string()).default([]),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * POST /api/integrations
 * Upsert integration credentials (called after OAuth callback).
 * Tokens are encrypted before storage.
 */
integrationsRouter.post("/", zValidator("json", upsertSchema), async (c) => {
  const body = c.req.valid("json");
  if (/^(mock|placeholder)_/i.test(body.accessToken)) {
    return c.json({ success: false, error: "Placeholder tokens cannot be connected." }, 400);
  }

  // Ensure user exists
  const user = await prisma.user.findUnique({ where: { id: body.userId } });
  if (!user) return c.json({ success: false, error: "User not found" }, 404);

  // Encrypt tokens before storage
  const encryptedAccess = encrypt(body.accessToken);
  const encryptedRefresh = body.refreshToken ? encrypt(body.refreshToken) : null;

  const integration = await prisma.integration.upsert({
    where: { userId_service: { userId: body.userId, service: body.service } },
    create: {
      userId: body.userId,
      service: body.service,
      accessToken: encryptedAccess,
      refreshToken: encryptedRefresh,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      scopes: JSON.stringify(body.scopes),
      metadata: JSON.stringify(body.metadata ?? {}),
    },
    update: {
      accessToken: encryptedAccess,
      refreshToken: encryptedRefresh,
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      scopes: JSON.stringify(body.scopes),
      metadata: JSON.stringify(body.metadata ?? {}),
    },
    select: {
      id: true,
      service: true,
      scopes: true,
      expiresAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return c.json({
    success: true,
    data: { ...integration, scopes: JSON.parse(integration.scopes || "[]") },
  });
});

/**
 * DELETE /api/integrations/:service?userId=xxx
 */
integrationsRouter.delete("/:service", async (c) => {
  const service = c.req.param("service");
  const userId = c.req.query("userId");
  if (!userId) return c.json({ success: false, error: "userId required" }, 400);

  try {
    await prisma.integration.delete({
      where: { userId_service: { userId, service } },
    });
    return c.json({ success: true, data: null });
  } catch {
    return c.json({ success: false, error: "Integration not found" }, 404);
  }
});

/**
 * GET /api/integrations/:service/token?userId=xxx
 * Returns decrypted token (internal use only — ensure this is server-to-server).
 */
integrationsRouter.get("/:service/token", async (c) => {
  const service = c.req.param("service");
  const userId = c.req.query("userId");
  // Only internal calls allowed
  const internalKey = c.req.header("X-Internal-Key");
  if (internalKey !== process.env.INTERNAL_API_KEY) {
    return c.json({ success: false, error: "Forbidden" }, 403);
  }

  const integration = await prisma.integration.findUnique({
    where: { userId_service: { userId: userId!, service } },
  });

  if (!integration) {
    return c.json({ success: false, error: "Integration not found" }, 404);
  }

  return c.json({
    success: true,
    data: {
      accessToken: decrypt(integration.accessToken),
      refreshToken: integration.refreshToken ? decrypt(integration.refreshToken) : null,
      expiresAt: integration.expiresAt,
    },
  });
});
