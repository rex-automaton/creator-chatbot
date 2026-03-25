import { generateEmbedding } from "./embeddings";
import { createClient } from "@/lib/supabase/server";
import type { SourceCitation } from "@/types";

interface ChunkResult {
  id: string;
  chunk_text: string;
  source_url: string;
  source_title: string;
  similarity: number;
}

export async function retrieveContext(
  query: string,
  creatorId: string,
  matchCount: number = 5
): Promise<ChunkResult[]> {
  const embedding = await generateEmbedding(query);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("match_creator_chunks", {
    query_embedding: embedding,
    match_creator_id: creatorId,
    match_count: matchCount,
  });

  if (error) throw new Error(`RAG retrieval failed: ${error.message}`);
  return data as ChunkResult[];
}

interface PromptInput {
  personalityPrompt: string;
  chunks: ChunkResult[];
  history: { role: string; content: string }[];
  userMessage: string;
}

interface BuiltPrompt {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  citations: SourceCitation[];
}

export function buildPrompt(input: PromptInput): BuiltPrompt {
  const contextBlock = input.chunks
    .map((c) => `[Source: ${c.source_title}]\n${c.chunk_text}`)
    .join("\n\n");

  const system = `${input.personalityPrompt}

Here is relevant content from your videos to reference when answering:

${contextBlock}

Guidelines:
- Answer in the creator's natural voice and style based on the content above.
- Reference specific video content when relevant.
- If the question is outside your content, say so honestly.
- Never claim to be a licensed medical, financial, or legal professional.
- Keep responses conversational and helpful.`;

  const messages = [
    ...input.history.map((m) => ({
      role: (m.role === "fan" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    })),
    { role: "user" as const, content: input.userMessage },
  ];

  const citations: SourceCitation[] = input.chunks.map((c) => ({
    source_url: c.source_url,
    source_title: c.source_title,
    similarity: c.similarity,
  }));

  return { system, messages, citations };
}
