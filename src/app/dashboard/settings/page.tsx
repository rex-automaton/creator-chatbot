"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { AvatarUpload } from "@/components/ui/avatar";
import { formatCurrency } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Creator } from "@/types";

export default function SettingsPage() {
  const [creator, setCreator] = useState<Creator | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("creators")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (data) setCreator(data as Creator);
    };
    load();
  }, []);

  if (!creator) return null;

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/creators/${creator.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: creator.display_name,
        bio: creator.bio,
        avatar_url: creator.avatar_url,
        price_cents: creator.price_cents,
        interview_answers: creator.interview_answers,
      }),
    });
    setSaving(false);
  };

  const update = (key: keyof Creator, value: unknown) => {
    setCreator((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  return (
    <div className="max-w-xl space-y-8">
      <h2 className="text-xl font-bold">Settings</h2>

      <div className="space-y-4">
        <AvatarUpload
          imageUrl={creator.avatar_url}
          onUpload={async (file) => {
            const ext = file.name.split(".").pop();
            const path = `avatars/${Date.now()}.${ext}`;
            await supabase.storage.from("avatars").upload(path, file);
            const {
              data: { publicUrl },
            } = supabase.storage.from("avatars").getPublicUrl(path);
            update("avatar_url", publicUrl);
          }}
        />

        <Input
          value={creator.display_name}
          onChange={(e) => update("display_name", e.target.value)}
          placeholder="Display name"
        />

        <Input
          value={creator.bio || ""}
          onChange={(e) => update("bio", e.target.value)}
          placeholder="Bio"
        />

        <div>
          <label className="text-sm text-gray-400 mb-2 block">
            Subscription Price
          </label>
          <Slider
            min={300}
            max={2500}
            step={100}
            value={creator.price_cents}
            onChange={(v) => update("price_cents", v)}
            formatLabel={formatCurrency}
          />
        </div>
      </div>

      <Button onClick={handleSave} disabled={saving} size="lg" className="w-full">
        {saving ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  );
}
