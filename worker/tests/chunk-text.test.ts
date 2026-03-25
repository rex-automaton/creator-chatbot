import { describe, it, expect } from "vitest";
import { chunkText } from "../src/pipeline/chunk-text.js";

describe("chunkText", () => {
  it("splits text into chunks of roughly the target size", () => {
    const text = "word ".repeat(500);
    const chunks = chunkText(text, { targetTokens: 300, overlapTokens: 50 });
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      const wordCount = chunk.split(/\s+/).length;
      expect(wordCount).toBeLessThanOrEqual(450);
    }
  });

  it("preserves overlap between consecutive chunks", () => {
    const sentences = Array.from({ length: 20 }, (_, i) => `This is sentence number ${i}.`);
    const text = sentences.join(" ");
    const chunks = chunkText(text, { targetTokens: 100, overlapTokens: 30 });
    if (chunks.length >= 2) {
      const endOfFirst = chunks[0].split(/\s+/).slice(-5).join(" ");
      expect(chunks[1]).toContain(endOfFirst);
    }
  });

  it("returns the full text as a single chunk if it's short enough", () => {
    const text = "Short text here.";
    const chunks = chunkText(text, { targetTokens: 300, overlapTokens: 50 });
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toBe(text);
  });
});
