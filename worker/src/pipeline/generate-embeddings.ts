import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const BATCH_SIZE = 100;
const EMBEDDING_MODEL = "text-embedding-3-small";

export interface EmbeddingResult {
  text: string;
  embedding: number[];
}

export async function generateEmbeddingsBatch(
  texts: string[]
): Promise<EmbeddingResult[]> {
  const results: EmbeddingResult[] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch,
    });
    for (let j = 0; j < batch.length; j++) {
      results.push({
        text: batch[j],
        embedding: response.data[j].embedding,
      });
    }
  }

  return results;
}
