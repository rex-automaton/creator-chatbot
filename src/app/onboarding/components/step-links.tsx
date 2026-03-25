"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AvatarUpload } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/client";
import type { Creator } from "@/types";

interface Props {
  creator: Partial<Creator>;
  onUpdate: (updates: Partial<Creator>) => void;
  onNext: () => void;
}

export function StepLinks({ creator, onUpdate, onNext }: Props) {
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleAvatarUpload = async (file: File) => {
    const ext = file.name.split(".").pop();
    const path = `avatars/${Date.now()}.${ext}`;
    const { data } = await supabase.storage
      .from("avatars")
      .upload(path, file);

    if (data) {
      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(path);
      onUpdate({ avatar_url: publicUrl });
    }
  };

  const handleSubmit = async () => {
    if (!creator.display_name) return;
    setLoading(true);

    try {
      // Create the creator record + trigger ingestion
      const res = await fetch("/api/creators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: creator.display_name,
          avatar_url: creator.avatar_url,
          bio: creator.bio,
          youtube_channel_url: creator.youtube_channel_url,
          tiktok_username: creator.tiktok_username,
        }),
      });

      const data = await res.json();
      onUpdate(data);

      // Trigger ingestion immediately
      if (data.id) {
        fetch("/api/ingest/trigger", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId: data.id }),
        });
      }

      onNext();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Let&apos;s build your AI clone</h1>
        <p className="text-gray-400 mt-2">
          We&apos;ll pull your latest content to train your AI. Takes about 10
          minutes.
        </p>
      </div>

      <div className="flex items-center gap-6">
        <AvatarUpload
          imageUrl={creator.avatar_url || null}
          onUpload={handleAvatarUpload}
        />
        <div className="flex-1 space-y-3">
          <Input
            placeholder="Your display name (as on social media)"
            value={creator.display_name || ""}
            onChange={(e) => onUpdate({ display_name: e.target.value })}
          />
          <Input
            placeholder="Short bio — what you teach"
            value={creator.bio || ""}
            onChange={(e) => onUpdate({ bio: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-3">
        <Input
          placeholder="YouTube channel URL (e.g., youtube.com/@yourchannel)"
          value={creator.youtube_channel_url || ""}
          onChange={(e) => onUpdate({ youtube_channel_url: e.target.value })}
        />
        <Input
          placeholder="TikTok username (e.g., @yourhandle)"
          value={creator.tiktok_username || ""}
          onChange={(e) => onUpdate({ tiktok_username: e.target.value })}
        />
        <p className="text-xs text-gray-500">
          Provide at least one. We&apos;ll use your latest videos to train your AI.
        </p>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={
          loading ||
          !creator.display_name ||
          (!creator.youtube_channel_url && !creator.tiktok_username)
        }
        size="lg"
        className="w-full"
      >
        {loading ? "Setting up..." : "Continue"}
      </Button>
    </div>
  );
}
