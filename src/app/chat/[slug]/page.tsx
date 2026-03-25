import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ChatWindow } from "@/components/chat/chat-window";
import { SubscribeButton } from "./subscribe-button";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ subscribed?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: creator } = await supabase
    .from("creators")
    .select("display_name, bio")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (!creator) return { title: "Creator Not Found" };

  return {
    title: `Chat with ${creator.display_name}`,
    description: creator.bio || undefined,
  };
}

export default async function CreatorChatPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { subscribed } = await searchParams;
  const supabase = await createClient();

  // Get creator
  const { data: creator } = await supabase
    .from("creators")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (!creator) notFound();

  // Check if user is subscribed
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let hasSubscription = false;
  if (user) {
    const { data: fan } = await supabase
      .from("fans")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (fan) {
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("id")
        .eq("fan_id", fan.id)
        .eq("creator_id", creator.id)
        .eq("status", "active")
        .single();

      hasSubscription = !!sub;
    }
  }

  // Get existing messages if subscribed
  let messages: any[] = [];
  if (hasSubscription && user) {
    const { data: fan } = await supabase
      .from("fans")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (fan) {
      const { data: conversation } = await supabase
        .from("conversations")
        .select("id")
        .eq("fan_id", fan.id)
        .eq("creator_id", creator.id)
        .single();

      if (conversation) {
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversation.id)
          .order("created_at", { ascending: true })
          .limit(50);

        messages = msgs || [];
      }
    }
  }

  // Suppress unused variable warning for subscribed param
  void subscribed;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto">
        {/* Creator Profile Header */}
        <div className="text-center py-8 px-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-pink-500 mx-auto mb-4 overflow-hidden">
            {creator.avatar_url && (
              <img
                src={creator.avatar_url}
                alt={creator.display_name}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <h1 className="text-2xl font-bold">{creator.display_name}</h1>
          <p className="text-gray-400 mt-1">{creator.bio}</p>

          {/* Desire-driven copy — first person from creator */}
          <p className="text-gray-300 mt-4 max-w-md mx-auto leading-relaxed">
            Get personalised answers from {creator.display_name.split(" ")[0]},
            like having me as your 24/7{" "}
            {creator.interview_answers?.niche || "expert"}
          </p>

          {/* Suggested questions */}
          <div className="mt-6 flex flex-wrap gap-2 justify-center">
            {["What should I start with?", "Give me your top tip", "Help me with my goals"].map(
              (q) => (
                <span
                  key={q}
                  className="text-xs bg-white/5 text-gray-400 px-3 py-1.5 rounded-full border border-white/10"
                >
                  &ldquo;{q}&rdquo;
                </span>
              )
            )}
          </div>
        </div>

        {/* Chat or Subscribe */}
        {hasSubscription ? (
          <div className="h-[500px] border-t border-white/10">
            <ChatWindow
              creatorId={creator.id}
              creatorAvatar={creator.avatar_url || undefined}
              initialMessages={messages}
            />
          </div>
        ) : (
          <div className="px-4 pb-12">
            <SubscribeButton
              creatorId={creator.id}
              priceCents={creator.price_cents}
              isLoggedIn={!!user}
            />
          </div>
        )}
      </div>
    </div>
  );
}
