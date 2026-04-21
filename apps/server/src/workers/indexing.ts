import { Worker, Queue } from "bullmq";
import Redis from "ioredis";
import { upsertDocumentChunks } from "../lib/rag.js";

// Ensure REDIS_URL is configured
const connection = new Redis.default(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export interface IndexJobData {
  userId: string;
  documentId: string;
  content: string; // the raw text content of the document
  source: string;  // e.g., 'gmail', 'notion', 'local_file'
}

export const indexingQueue = new Queue<IndexJobData>("document-indexing", { connection });

// Simple chunking logic
function chunkText(text: string, maxTokens: number = 500): string[] {
  // A rough approximation of tokens using word boundaries
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  
  for (let i = 0; i < words.length; i += maxTokens) {
    chunks.push(words.slice(i, i + maxTokens).join(" "));
  }
  return chunks;
}

export const indexingWorker = new Worker<IndexJobData>(
  "document-indexing",
  async (job) => {
    const { userId, documentId, content, source } = job.data;
    
    console.log(`[Worker] Started indexing document ${documentId} for user ${userId} [${source}]`);
    
    // 1. Chunk the document
    const chunks = chunkText(content);
    console.log(`[Worker] Document ${documentId} split into ${chunks.length} chunks`);

    // 2. Embed and upsert to Pinecone
    await upsertDocumentChunks(userId, documentId, chunks, { source });
    
    console.log(`[Worker] Completed indexing document ${documentId}`);
    return chunks.length;
  },
  { connection }
);

indexingWorker.on("completed", (job) => {
  console.log(`[BullMQ] Job ${job.id} completed!`);
});

indexingWorker.on("failed", (job, err) => {
  console.error(`[BullMQ] Job ${job?.id} failed with error:`, err.message);
});
