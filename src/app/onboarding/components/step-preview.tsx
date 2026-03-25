"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { Creator } from "@/types";

interface Props {
  creator: Partial<Creator>;
  onNext: () => void;
  onBack: () => void;
}

export function StepPreview({ creator, onNext, onBack }: Props) {
  const [messages, setMessages] = useState<
    { role: string; content: string }[]
  >([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [ready, setReady] = useState(
    creator.ingestion_status === "ready"
  );
  const supabase = createClient();

  // Wait for ingestion if not ready
  useEffect(() => {
    if (ready || !creator.id) return;

    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("creators")
        .select("ingestion_status")
        .eq("id", creator.id!)
        .single();

      if (data?.ingestion_status === "ready") {
        setReady(true);
        clearInterval(interval);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [ready, creator.id, supabase]);

  const sendMessage = async () => {
    if (!input.trim() || streaming) return;

    const userMsg = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "fan", content: userMsg }]);
    setStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId: creator.id,
          message: userMsg,
        }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let aiText = "";

      setMessages((prev) => [...prev, { role: "creator_ai", content: "" }]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          const data = JSON.parse(line.slice(6));
          if (data.text) {
            aiText += data.text;
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                role: "creator_ai",
                content: aiText,
              };
              return updated;
            });
          }
        }
      }
    } finally {
      setStreaming(false);
    }
  };

  if (!ready) {
    return (
      <div className="space-y-8 text-center py-12">
        <div className="animate-spin w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto" />
        <div>
          <h1 className="text-2xl font-bold">Building your AI...</h1>
          <p className="text-gray-400 mt-2">
            We&apos;re processing your videos. This usually takes 2-5 minutes.
          </p>
        </div>
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Test your AI</h1>
        <p className="text-gray-400 mt-2">
          Chat with your AI clone. Does it sound like you?
        </p>
      </div>

      <div className="bg-white/5 rounded-2xl border border-white/10 h-[400px] flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${
                msg.role === "fan" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                  msg.role === "fan"
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-white/10 text-gray-200 rounded-bl-sm"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-white/10 flex gap-2">
          <Input
            placeholder="Ask your AI something..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <Button onClick={sendMessage} disabled={streaming}>
            Send
          </Button>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} size="lg">
          Back
        </Button>
        <Button onClick={onNext} size="lg" className="flex-1">
          Looks good — continue
        </Button>
      </div>
    </div>
  );
}
