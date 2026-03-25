import { YoutubeTranscript } from "youtube-transcript";
import type { VideoInfo } from "./fetch-videos.js";

export interface TranscriptResult {
  videoId: string;
  platform: "youtube" | "tiktok";
  url: string;
  title: string;
  transcript: string;
}

export async function extractYouTubeTranscript(
  video: VideoInfo
): Promise<TranscriptResult | null> {
  try {
    const segments = await YoutubeTranscript.fetchTranscript(video.id);
    if (!segments || segments.length === 0) return null;
    const transcript = segments.map((s) => s.text).join(" ").trim();
    if (!transcript) return null;
    return {
      videoId: video.id,
      platform: "youtube",
      url: video.url,
      title: video.title,
      transcript,
    };
  } catch {
    // Video has no captions — skip for MVP
    return null;
  }
}

export async function extractTikTokTranscript(
  video: VideoInfo,
  captionText?: string
): Promise<TranscriptResult | null> {
  // For MVP, only process TikTok videos that have captions provided by Apify
  if (!captionText || captionText.trim().length === 0) return null;
  return {
    videoId: video.id,
    platform: "tiktok",
    url: video.url,
    title: video.title,
    transcript: captionText.trim(),
  };
}
