import Anthropic from "@anthropic-ai/sdk";
import type { SourceCitation } from "@/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface ChatPrompt {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  citations: SourceCitation[];
}

interface ChatResult {
  fullText: string;
  tokensUsed: number;
  citations: SourceCitation[];
}

export async function streamChatResponse(
  prompt: ChatPrompt,
  onChunk: (text: string) => void
): Promise<ChatResult> {
  let fullText = "";

  const stream = anthropic.messages.stream({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system: prompt.system,
    messages: prompt.messages,
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      fullText += event.delta.text;
      onChunk(event.delta.text);
    }
  }

  const finalMessage = await stream.finalMessage();
  const tokensUsed =
    finalMessage.usage.input_tokens + finalMessage.usage.output_tokens;

  return { fullText, tokensUsed, citations: prompt.citations };
}
