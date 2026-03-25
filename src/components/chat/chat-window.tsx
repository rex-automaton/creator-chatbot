"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "./message-bubble";
import { TypingIndicator } from "./typing-indicator";
import type { Message, SourceCitation } from "@/types";

interface ChatMessage {
  role: "fan" | "creator_ai";
  content: string;
  citations?: SourceCitation[];
}

interface Props {
  creatorId: string;
  creatorAvatar?: string;
  initialMessages?: Message[];
}

export function ChatWindow({ creatorId, creatorAvatar, initialMessages = [] }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages.map((m) => ({
      role: m.role,
      content: m.content,
      citations: m.source_citations,
    }))
  );
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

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
        body: JSON.stringify({ creatorId, message: userMsg }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let aiText = "";
      let citations: SourceCitation[] = [];

      setMessages((prev) => [
        ...prev,
        { role: "creator_ai", content: "", citations: [] },
      ]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n").filter((l) => l.startsWith("data: "));

        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.text) {
              aiText += data.text;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "creator_ai",
                  content: aiText,
                  citations,
                };
                return updated;
              });
            }
            if (data.citations) {
              citations = data.citations;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "creator_ai",
                  content: aiText,
                  citations,
                };
                return updated;
              });
            }
          } catch {
            // Skip malformed lines
          }
        }
      }
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <MessageBubble
            key={i}
            role={msg.role}
            content={msg.content}
            citations={msg.citations}
            creatorAvatar={creatorAvatar}
          />
        ))}
        {streaming && messages[messages.length - 1]?.content === "" && (
          <TypingIndicator />
        )}
      </div>

      <div className="p-3 border-t border-white/10 flex gap-2">
        <Input
          placeholder="Ask a question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          disabled={streaming}
        />
        <Button onClick={sendMessage} disabled={streaming || !input.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
}
