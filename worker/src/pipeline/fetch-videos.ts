export interface VideoInfo {
  id: string;
  platform: "youtube" | "tiktok";
  url: string;
  title: string;
  description?: string;
  captionText?: string;
}

export async function fetchYouTubeVideos(channelHandle: string): Promise<VideoInfo[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error("YOUTUBE_API_KEY is not set");

  // Resolve channel handle to channel ID
  const searchRes = await fetch(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(channelHandle)}&type=channel&key=${apiKey}`
  );
  if (!searchRes.ok) throw new Error(`YouTube channel search failed: ${searchRes.statusText}`);
  const searchData = await searchRes.json() as {
    items?: Array<{ id: { channelId: string } }>;
  };
  const channelId = searchData.items?.[0]?.id?.channelId;
  if (!channelId) throw new Error(`Could not find YouTube channel for: ${channelHandle}`);

  // Fetch latest videos from channel (up to 50)
  const videosRes = await fetch(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&type=video&maxResults=50&order=date&key=${apiKey}`
  );
  if (!videosRes.ok) throw new Error(`YouTube videos fetch failed: ${videosRes.statusText}`);
  const videosData = await videosRes.json() as {
    items?: Array<{
      id: { videoId: string };
      snippet: { title: string; description: string };
    }>;
  };

  const videos: VideoInfo[] = (videosData.items || []).map((item) => ({
    id: item.id.videoId,
    platform: "youtube",
    url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    title: item.snippet.title,
    description: item.snippet.description,
  }));

  return videos;
}

export async function fetchTikTokVideos(profileUrl: string): Promise<VideoInfo[]> {
  const apifyToken = process.env.APIFY_API_TOKEN;
  if (!apifyToken) throw new Error("APIFY_API_TOKEN is not set");

  // Start Apify TikTok scraper run
  const startRes = await fetch(
    "https://api.apify.com/v2/acts/clockworks~free-tiktok-scraper/runs?token=" + apifyToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profiles: [profileUrl],
        resultsPerPage: 50,
        shouldDownloadVideos: false,
        shouldDownloadCovers: false,
      }),
    }
  );
  if (!startRes.ok) throw new Error(`Apify TikTok scraper start failed: ${startRes.statusText}`);
  const startData = await startRes.json() as { data: { id: string } };
  const runId = startData.data.id;

  // Poll until finished (max ~2 minutes)
  const maxAttempts = 24;
  const pollInterval = 5000;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((r) => setTimeout(r, pollInterval));

    const statusRes = await fetch(
      `https://api.apify.com/v2/acts/clockworks~free-tiktok-scraper/runs/${runId}?token=${apifyToken}`
    );
    if (!statusRes.ok) throw new Error(`Apify run status check failed`);
    const statusData = await statusRes.json() as { data: { status: string; defaultDatasetId: string } };

    if (statusData.data.status === "SUCCEEDED") {
      const datasetId = statusData.data.defaultDatasetId;
      const itemsRes = await fetch(
        `https://api.apify.com/v2/datasets/${datasetId}/items?token=${apifyToken}`
      );
      if (!itemsRes.ok) throw new Error(`Apify dataset fetch failed`);
      const items = await itemsRes.json() as Array<{
        id: string;
        webVideoUrl: string;
        text: string;
        subtitleLinks?: Array<{ url: string }>;
      }>;

      const videos: VideoInfo[] = items.map((item) => ({
        id: item.id,
        platform: "tiktok",
        url: item.webVideoUrl,
        title: item.text,
      }));
      return videos;
    }

    if (statusData.data.status === "FAILED" || statusData.data.status === "ABORTED") {
      throw new Error(`Apify run ${runId} ended with status: ${statusData.data.status}`);
    }
  }

  throw new Error(`Apify run ${runId} timed out after polling`);
}
