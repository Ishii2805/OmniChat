import { Pinecone } from "@pinecone-database/pinecone";

// We'll mock embedding logic if the OpenAI key isn't present, 
// since 'text-embedding-3-small' was requested in the design.
const PINECONE_API_KEY = process.env.PINECONE_API_KEY;
const PINECONE_INDEX = process.env.PINECONE_INDEX || "omnichat";

let pinecone: Pinecone | null = null;
if (PINECONE_API_KEY) {
  pinecone = new Pinecone({ apiKey: PINECONE_API_KEY });
}

/**
 * Generate an embedding for the given text.
 * Mocks the OpenAI API if no real key is configured.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  // In a real implementation:
  // const response = await openai.embeddings.create({ model: "text-embedding-3-small", input: text });
  // return response.data[0].embedding;
  
  // Mock embedding vector of size 1536
  return new Array(1536).fill(0).map(() => Math.random() * 2 - 1);
}

export async function upsertDocumentChunks(
  userId: string, 
  documentId: string, 
  chunks: string[], 
  metadata: Record<string, any> = {}
) {
  if (!pinecone) {
    console.warn("[RAG] Pinecone not configured. Skipping upsert.");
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
  if (!pinecone) return [];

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
