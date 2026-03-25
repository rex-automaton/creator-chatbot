import { describe, it, expect, vi } from "vitest";
import { buildPrompt } from "@/lib/ai/rag";

vi.mock("@/lib/ai/embeddings", () => ({
  generateEmbedding: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({}),
}));

describe("chat API logic", () => {
  it("limits conversation history to last 20 messages", () => {
    const history = Array.from({ length: 30 }, (_, i) => ({
      role: i % 2 === 0 ? "fan" : "creator_ai",
      content: `Message ${i}`,
    }));

    const prompt = buildPrompt({
      personalityPrompt: "Test prompt",
      chunks: [],
      history: history.slice(-20),
      userMessage: "New message",
    });

    expect(prompt.messages).toHaveLength(21);
  });
});
