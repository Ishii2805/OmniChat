import { Pinecone } from "@pinecone-database/pinecone";
import OpenAI from "openai";

const PINECONE_API_KEY = process.env.PINECONE_API_KEY;
const PINECONE_INDEX = process.env.PINECONE_INDEX || "omnichat";
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

let pinecone: Pinecone | null = null;
if (PINECONE_API_KEY) {
  pinecone = new Pinecone({ apiKey: PINECONE_API_KEY });
}

export async function generateEmbedding(text: string): Promise<number[]> {
  if (!openai) {
    throw new Error("OPENAI_API_KEY is required to generate document embeddings.");
  }

  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return response.data[0].embedding;
}

export async function upsertDocumentChunks(
  userId: string, 
  documentId: string, 
  chunks: string[], 
  metadata: Record<string, any> = {}
) {
  if (!pinecone || !openai) {
    console.warn("[RAG] Pinecone and OPENAI_API_KEY are required. Skipping upsert.");
    return;
  }

  const index = pinecone.Index(PINECONE_INDEX);
  
  const vectors = await Promise.all(
    chunks.map(async (text, i) => {
      const values = await generateEmbedding(text);
      return {
        id: `${documentId}-chunk-${i}`,
        values,
        metadata: {
          ...metadata,
          userId,
          documentId,
          text,
          chunkIndex: i
        }
      };
    })
  );

  // Workaround for Pinecone TS typings
  await index.upsert(vectors as any);
  console.log(`[RAG] Upserted ${vectors.length} chunks for doc ${documentId}`);
}

export async function searchRelevantContext(userId: string, query: string, topK: number = 5) {
  if (!pinecone || !openai) return [];

  try {
    const index = pinecone.Index(PINECONE_INDEX);
    const queryVector = await generateEmbedding(query);

    const results = await index.query({
      vector: queryVector,
      topK,
      filter: { userId },
      includeMetadata: true
    });

    return results.matches.map(m => m.metadata?.text as string).filter(Boolean);
  } catch (err) {
    console.warn("[RAG] Pinecone query failed:", err);
    return [];
  }
}
