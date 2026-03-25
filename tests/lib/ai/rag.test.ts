import { describe, it, expect, vi } from "vitest";
import { retrieveContext, buildPrompt } from "@/lib/ai/rag";

vi.mock("@/lib/ai/embeddings", () => ({
  generateEmbedding: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
}));

const mockChunks = [
  {
    id: "1",
    chunk_text: "Gut health is all about the microbiome.",
    source_url: "https://youtube.com/watch?v=abc",
    source_title: "Gut Health 101",
    similarity: 0.92,
  },
  {
    id: "2",
    chunk_text: "Probiotics are essential for digestion.",
    source_url: "https://youtube.com/watch?v=def",
    source_title: "Probiotics Guide",
    similarity: 0.87,
  },
];

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    rpc: vi.fn().mockResolvedValue({
      data: [
        {
          id: "1",
          chunk_text: "Gut health is all about the microbiome.",
          source_url: "https://youtube.com/watch?v=abc",
          source_title: "Gut Health 101",
          similarity: 0.92,
        },
        {
          id: "2",
          chunk_text: "Probiotics are essential for digestion.",
          source_url: "https://youtube.com/watch?v=def",
          source_title: "Probiotics Guide",
          similarity: 0.87,
        },
      ],
      error: null,
    }),
  }),
}));

describe("rag", () => {
  it("retrieves relevant context chunks for a query", async () => {
    const chunks = await retrieveContext("gut health tips", "creator-123");
    expect(chunks).toHaveLength(2);
    expect(chunks[0].similarity).toBeGreaterThan(chunks[1].similarity);
  });

  it("builds a prompt with system instruction, context, and history", () => {
    const prompt = buildPrompt({
      personalityPrompt: "You are Nick's AI assistant, a holistic nutritionist.",
      chunks: mockChunks,
      history: [
        { role: "fan", content: "Hi Nick!" },
        { role: "creator_ai", content: "Hey! What can I help with?" },
      ],
      userMessage: "What should I eat for bloating?",
    });

    expect(prompt.system).toContain("Nick's AI assistant");
    expect(prompt.system).toContain("Gut health is all about");
    expect(prompt.messages).toHaveLength(3);
    expect(prompt.messages[2].content).toBe("What should I eat for bloating?");
  });
});
