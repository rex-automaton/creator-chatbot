import { describe, it, expect, vi } from "vitest";
import { generateEmbedding, generateEmbeddings } from "@/lib/ai/embeddings";

vi.mock("openai", () => {
  const mockCreate = vi.fn().mockImplementation((params: { input: string | string[] }) => {
    const inputs = Array.isArray(params.input) ? params.input : [params.input];
    return Promise.resolve({
      data: inputs.map(() => ({ embedding: new Array(1536).fill(0.1) })),
    });
  });
  class MockOpenAI {
    embeddings = { create: mockCreate };
  }
  return { default: MockOpenAI };
});

describe("embeddings", () => {
  it("generates a single embedding vector of 1536 dimensions", async () => {
    const result = await generateEmbedding("test text");
    expect(result).toHaveLength(1536);
  });

  it("generates multiple embeddings in batch", async () => {
    const results = await generateEmbeddings(["text 1", "text 2"]);
    expect(results).toHaveLength(2);
    expect(results[0]).toHaveLength(1536);
  });
});
