import { describe, it, expect, vi } from "vitest";
import { streamChatResponse } from "@/lib/ai/chat";

vi.mock("@anthropic-ai/sdk", () => {
  const mockStream = {
    async *[Symbol.asyncIterator]() {
      yield {
        type: "content_block_delta",
        delta: { type: "text_delta", text: "Hello " },
      };
      yield {
        type: "content_block_delta",
        delta: { type: "text_delta", text: "there!" },
      };
      yield {
        type: "message_stop",
      };
    },
    finalMessage: vi.fn().mockResolvedValue({
      usage: { input_tokens: 100, output_tokens: 20 },
    }),
  };

  class MockAnthropic {
    messages = {
      stream: vi.fn().mockReturnValue(mockStream),
    };
  }

  return { default: MockAnthropic };
});

describe("chat", () => {
  it("streams a response and returns full text with token count", async () => {
    const chunks: string[] = [];
    const result = await streamChatResponse(
      {
        system: "You are a helpful assistant.",
        messages: [{ role: "user", content: "Hi" }],
        citations: [],
      },
      (chunk) => chunks.push(chunk)
    );

    expect(chunks.join("")).toBe("Hello there!");
    expect(result.tokensUsed).toBeGreaterThan(0);
  });
});
