import { Hono } from "hono";
import { prisma } from "@omnichat/db";
import { indexingQueue } from "../workers/indexing.js";

export const filesRouter = new Hono();

/**
 * GET /api/files?userId=xxx
 */
filesRouter.get("/", async (c) => {
  const userId = c.req.query("userId");
  if (!userId) return c.json({ success: false, error: "userId required" }, 400);

  const files = await prisma.file.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return c.json({
    success: true,
    data: files.map((file) => ({
      ...file,
      size: Number(file.size),
      metadata: file.metadata ? JSON.parse(file.metadata) : null,
    })),
  });
});

/**
 * POST /api/files/register — Register a file reference (no actual upload here; handled via S3 presigned URL)
 */
filesRouter.post("/register", async (c) => {
  const body = await c.req.json<{
    userId: string;
    source: string;
    path: string;
    name: string;
    mimeType: string;
    size: number;
    previewUrl?: string;
    metadata?: Record<string, unknown>;
    content?: string;
  }>();

  const file = await prisma.file.create({
    data: {
      userId: body.userId,
      source: body.source,
      path: body.path,
      name: body.name,
      mimeType: body.mimeType,
      size: body.size,
      previewUrl: body.previewUrl,
      metadata: JSON.stringify(body.metadata ?? {}),
    },
  });
  
  if (body.content) {
    await indexingQueue.add(`index-${file.id}`, {
      userId: body.userId,
      documentId: file.id,
      content: body.content,
      source: body.source,
    });
  }

  return c.json({
    success: true,
    data: {
      ...file,
      size: Number(file.size),
      metadata: file.metadata ? JSON.parse(file.metadata) : null,
    },
  });
});

/**
 * DELETE /api/files/:id?userId=xxx
 */
filesRouter.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const userId = c.req.query("userId");

  const file = await prisma.file.findUnique({ where: { id } });
  if (!file || file.userId !== userId) {
    return c.json({ success: false, error: "File not found" }, 404);
  }

  await prisma.file.delete({ where: { id } });
  return c.json({ success: true, data: null });
});
