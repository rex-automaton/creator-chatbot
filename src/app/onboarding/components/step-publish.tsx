"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import type { Creator } from "@/types";

interface Props {
  creator: Partial<Creator>;
  onBack: () => void;
}

export function StepPublish({ creator, onBack }: Props) {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const router = useRouter();

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/chat/${creator.slug}`
      : "";

  const handlePublish = async () => {
    setPublishing(true);
    await fetch(`/api/creators/${creator.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: true }),
    });
    setPublished(true);
    setPublishing(false);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
  };

  if (published) {
    return (
      <div className="space-y-8 text-center py-8">
        <div className="text-6xl">🎉</div>
        <div>
          <h1 className="text-3xl font-bold">You&apos;re live!</h1>
          <p className="text-gray-400 mt-2">
            Share this link with your audience:
          </p>
        </div>

        <div className="bg-white/5 rounded-xl p-4 flex items-center gap-3">
          <code className="flex-1 text-indigo-400 text-sm truncate">
            {shareUrl}
          </code>
          <Button size="sm" onClick={copyLink}>
            Copy
          </Button>
        </div>

        <Button
          size="lg"
          className="w-full"
          onClick={() => router.push("/dashboard")}
        >
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Ready to go live?</h1>
        <p className="text-gray-400 mt-2">
          Once published, fans can find you and subscribe to chat with your AI.
        </p>
      </div>

      <div className="bg-white/5 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-4">
          {creator.avatar_url && (
            <img
              src={creator.avatar_url}
              alt=""
              className="w-16 h-16 rounded-full object-cover"
            />
          )}
          <div>
            <h2 className="text-xl font-bold">{creator.display_name}</h2>
            <p className="text-gray-400 text-sm">{creator.bio}</p>
          </div>
        </div>
        <div className="text-sm text-gray-400">
          Price: ${((creator.price_cents || 799) / 100).toFixed(2)}/mo
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} size="lg">
          Back
        </Button>
        <Button
          onClick={handlePublish}
          disabled={publishing}
          size="lg"
          className="flex-1"
        >
          {publishing ? "Publishing..." : "Publish & Go Live"}
        </Button>
      </div>
    </div>
  );
}
