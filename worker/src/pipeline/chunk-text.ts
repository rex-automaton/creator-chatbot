interface ChunkOptions {
  targetTokens: number;
  overlapTokens: number;
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function splitIntoSegments(text: string): string[] {
  // Try sentence-based splitting first
  const sentences = text.match(/[^.!?]+[.!?]+\s*/g);
  if (sentences && sentences.length > 1) return sentences;

  // Fall back to word-based splitting (groups of ~50 words as segments)
  const words = text.trim().split(/\s+/);
  const segmentSize = 50;
  const segments: string[] = [];
  for (let i = 0; i < words.length; i += segmentSize) {
    segments.push(words.slice(i, i + segmentSize).join(" ") + " ");
  }
  return segments;
}

export function chunkText(
  text: string,
  options: ChunkOptions = { targetTokens: 300, overlapTokens: 50 }
): string[] {
  const { targetTokens, overlapTokens } = options;
  if (estimateTokens(text) <= targetTokens) return [text.trim()];

  const segments = splitIntoSegments(text);
  const chunks: string[] = [];
  let currentChunk = "";

  for (const segment of segments) {
    const potential = currentChunk + segment;
    if (estimateTokens(potential) > targetTokens && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      const words = currentChunk.trim().split(/\s+/);
      const overlapWordCount = Math.ceil(overlapTokens * 1.33);
      const overlapBuffer = words.slice(-overlapWordCount).join(" ");
      currentChunk = overlapBuffer + " " + segment;
    } else {
      currentChunk = potential;
    }
  }
  if (currentChunk.trim()) chunks.push(currentChunk.trim());
  return chunks;
}
