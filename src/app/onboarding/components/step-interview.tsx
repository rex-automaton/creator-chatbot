"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { Creator, InterviewAnswers } from "@/types";

interface Props {
  creator: Partial<Creator>;
  onUpdate: (updates: Partial<Creator>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepInterview({ creator, onUpdate, onNext, onBack }: Props) {
  const [answers, setAnswers] = useState<InterviewAnswers>(
    creator.interview_answers || {}
  );
  const [ingestionStatus, setIngestionStatus] = useState(
    creator.ingestion_status || "processing"
  );
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  // Poll ingestion status for live auto-suggestions
  useEffect(() => {
    if (!creator.id || ingestionStatus === "ready") return;

    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("creators")
        .select("ingestion_status")
        .eq("id", creator.id!)
        .single();

      if (data) {
        setIngestionStatus(data.ingestion_status);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [creator.id, ingestionStatus, supabase]);

  const updateAnswer = (key: keyof InterviewAnswers, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await fetch(`/api/creators/${creator.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interview_answers: answers }),
      });
      onUpdate({ interview_answers: answers });
      onNext();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Quick interview</h1>
        <p className="text-gray-400 mt-2">
          Help your AI know what to say — and what not to.
          {ingestionStatus === "processing" && (
            <span className="text-indigo-400">
              {" "}
              We&apos;re analyzing your content now — suggestions will appear as we
              go...
            </span>
          )}
          {ingestionStatus === "ready" && (
            <span className="text-emerald-400">
              {" "}
              We&apos;ve analyzed your content! Check the suggestions below.
            </span>
          )}
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">
            What&apos;s your niche?
          </label>
          <Input
            placeholder="e.g., Holistic nutrition and gut health"
            value={answers.niche || ""}
            onChange={(e) => updateAnswer("niche", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">
            Any topics your AI should avoid or add disclaimers for?
          </label>
          <textarea
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[100px]"
            placeholder="e.g., I'm not a licensed doctor — add medical disclaimer. Never recommend specific supplements by brand."
            value={answers.boundaries || ""}
            onChange={(e) => updateAnswer("boundaries", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">Tone</label>
          <div className="flex gap-3">
            {(["casual", "professional", "motivational"] as const).map(
              (tone) => (
                <button
                  key={tone}
                  onClick={() => updateAnswer("tone", tone)}
                  className={`flex-1 py-3 rounded-xl border transition-all capitalize ${
                    answers.tone === tone
                      ? "border-indigo-500 bg-indigo-500/10 text-indigo-400"
                      : "border-white/10 bg-white/5 text-gray-400 hover:border-white/20"
                  }`}
                >
                  {tone}
                </button>
              )
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">
            Anything else your AI should know?
          </label>
          <Input
            placeholder="e.g., I always recommend checking out my course for deeper learning"
            value={answers.custom_instructions || ""}
            onChange={(e) =>
              updateAnswer("custom_instructions", e.target.value)
            }
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} size="lg">
          Back
        </Button>
        <Button onClick={handleSubmit} disabled={saving} size="lg" className="flex-1">
          {saving ? "Saving..." : "Continue"}
        </Button>
      </div>
    </div>
  );
}
