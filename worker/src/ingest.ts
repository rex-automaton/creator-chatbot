import { supabase } from "./lib/supabase.js";
import { fetchYouTubeVideos, fetchTikTokVideos } from "./pipeline/fetch-videos.js";
import {
  extractYouTubeTranscript,
  extractTikTokTranscript,
} from "./pipeline/extract-transcripts.js";
import { chunkText } from "./pipeline/chunk-text.js";
import { generateEmbeddingsBatch } from "./pipeline/generate-embeddings.js";

interface Creator {
  id: string;
  youtube_channel_url: string | null;
  tiktok_username: string | null;
}

export async function runIngestion(creatorId: string): Promise<void> {
  console.log(`[ingest] Starting ingestion for creator: ${creatorId}`);

  // Update status to processing
  await supabase
    .from("creators")
    .update({ ingestion_status: "processing" })
    .eq("id", creatorId);

  try {
    // Fetch creator record
    const { data: creator, error: creatorError } = await supabase
      .from("creators")
      .select("id, youtube_channel_url, tiktok_username")
      .eq("id", creatorId)
      .single();

    if (creatorError || !creator) {
      throw new Error(`Creator not found: ${creatorId}`);
    }

    const c = creator as Creator;

    // Delete existing chunks for a fresh ingestion
    await supabase
      .from("creator_content_chunks")
      .delete()
      .eq("creator_id", creatorId);

    const chunksToInsert: Array<{
      creator_id: string;
      source_type: "youtube" | "tiktok";
      source_url: string;
      source_title: string | null;
      chunk_text: string;
      embedding: number[];
    }> = [];

    // --- YouTube ---
    if (c.youtube_channel_url) {
      console.log(`[ingest] Fetching YouTube videos for: ${c.youtube_channel_url}`);
      const ytVideos = await fetchYouTubeVideos(c.youtube_channel_url).catch((err) => {
        console.warn(`[ingest] YouTube fetch failed: ${err.message}`);
        return [];
      });

      for (const video of ytVideos) {
        const result = await extractYouTubeTranscript(video);
        if (!result) continue;

        const chunks = chunkText(result.transcript, {
          targetTokens: 300,
          overlapTokens: 50,
        });

        const embeddings = await generateEmbeddingsBatch(chunks);
        for (const { text, embedding } of embeddings) {
          chunksToInsert.push({
            creator_id: creatorId,
            source_type: "youtube",
            source_url: video.url,
            source_title: video.title,
            chunk_text: text,
            embedding,
          });
        }
      }
    }

    // --- TikTok ---
    if (c.tiktok_username) {
      const profileUrl = `https://www.tiktok.com/@${c.tiktok_username.replace(/^@/, "")}`;
      console.log(`[ingest] Fetching TikTok videos for: ${profileUrl}`);
      const ttVideos = await fetchTikTokVideos(profileUrl).catch((err) => {
        console.warn(`[ingest] TikTok fetch failed: ${err.message}`);
        return [];
      });

      for (const video of ttVideos) {
        const result = await extractTikTokTranscript(video, video.captionText);
        if (!result) continue;

        const chunks = chunkText(result.transcript, {
          targetTokens: 300,
          overlapTokens: 50,
        });

        const embeddings = await generateEmbeddingsBatch(chunks);
        for (const { text, embedding } of embeddings) {
          chunksToInsert.push({
            creator_id: creatorId,
            source_type: "tiktok",
            source_url: video.url,
            source_title: video.title,
            chunk_text: text,
            embedding,
          });
        }
      }
    }

    // Bulk insert chunks in batches of 500
    const INSERT_BATCH = 500;
    for (let i = 0; i < chunksToInsert.length; i += INSERT_BATCH) {
      const batch = chunksToInsert.slice(i, i + INSERT_BATCH);
      const { error: insertError } = await supabase
        .from("creator_content_chunks")
        .insert(batch);
      if (insertError) throw new Error(`Chunk insert failed: ${insertError.message}`);
    }

    console.log(
      `[ingest] Completed for creator ${creatorId}: ${chunksToInsert.length} chunks stored`
    );

    // Update status to ready
    await supabase
      .from("creators")
      .update({ ingestion_status: "ready" })
      .eq("id", creatorId);
  } catch (err) {
    console.error(`[ingest] Failed for creator ${creatorId}:`, err);
    await supabase
      .from("creators")
      .update({ ingestion_status: "failed" })
      .eq("id", creatorId);
    throw err;
  }
}
