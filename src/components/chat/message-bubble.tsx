import type { SourceCitation } from "@/types";

interface Props {
  role: "fan" | "creator_ai";
  content: string;
  citations?: SourceCitation[];
  creatorAvatar?: string;
}

export function MessageBubble({ role, content, citations, creatorAvatar }: Props) {
  const isFan = role === "fan";

  return (
    <div className={`flex gap-2.5 ${isFan ? "justify-end" : "justify-start"}`}>
      {!isFan && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 flex-shrink-0 overflow-hidden">
          {creatorAvatar && (
            <img src={creatorAvatar} alt="" className="w-full h-full object-cover" />
          )}
        </div>
      )}

      <div className={`max-w-[80%] ${isFan ? "items-end" : "items-start"}`}>
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
            isFan
              ? "bg-indigo-600 text-white rounded-br-sm"
              : "bg-white/10 text-gray-200 rounded-bl-sm"
          }`}
        >
          {content}
        </div>

        {citations && citations.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {citations
              .filter((c, i, arr) => arr.findIndex((x) => x.source_url === c.source_url) === i)
              .slice(0, 3)
              .map((citation, i) => (
                <a
                  key={i}
                  href={citation.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full"
                >
                  {citation.source_title}
                </a>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
