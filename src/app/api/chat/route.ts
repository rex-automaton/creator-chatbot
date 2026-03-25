import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { retrieveContext, buildPrompt } from "@/lib/ai/rag";
import { streamChatResponse } from "@/lib/ai/chat";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId, message } = await req.json();

  if (!creatorId || !message?.trim()) {
    return Response.json({ error: "Missing creatorId or message" }, { status: 400 });
  }

  // Verify active subscription
  const { data: fan } = await supabase
    .from("fans")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!fan) {
    return Response.json({ error: "Fan profile not found" }, { status: 404 });
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("id, status")
    .eq("fan_id", fan.id)
    .eq("creator_id", creatorId)
    .eq("status", "active")
    .single();

  if (!subscription) {
    return Response.json({ error: "Active subscription required" }, { status: 403 });
  }

  // Get or create conversation
  const { data: conversation } = await supabase
    .from("conversations")
    .upsert(
      { fan_id: fan.id, creator_id: creatorId },
      { onConflict: "fan_id,creator_id" }
    )
    .select("id")
    .single();

  if (!conversation) {
    return Response.json({ error: "Failed to get conversation" }, { status: 500 });
  }

  // Store fan message
  await supabase.from("messages").insert({
    conversation_id: conversation.id,
    role: "fan",
    content: message,
  });

  // Get creator info
  const { data: creator } = await supabase
    .from("creators")
    .select("personality_prompt, display_name")
    .eq("id", creatorId)
    .single();

  if (!creator) {
    return Response.json({ error: "Creator not found" }, { status: 404 });
  }

  // Get conversation history (last 20 messages)
  const { data: historyRows } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversation.id)
    .order("created_at", { ascending: true })
    .limit(20);

  const history = (historyRows || []).slice(0, -1); // Exclude the message we just inserted

  // RAG retrieval
  const chunks = await retrieveContext(message, creatorId);

  // Build prompt
  const prompt = buildPrompt({
    personalityPrompt:
      creator.personality_prompt || `You are ${creator.display_name}'s AI assistant.`,
    chunks,
    history,
    userMessage: message,
  });

  // Stream response
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const result = await streamChatResponse(prompt, (chunk) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`)
          );
        });

        // Store AI response
        await supabase.from("messages").insert({
          conversation_id: conversation.id,
          role: "creator_ai",
          content: result.fullText,
          source_citations: result.citations,
          tokens_used: result.tokensUsed,
        });

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ done: true, citations: result.citations })}\n\n`
          )
        );
        controller.close();
      } catch (error) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: "Chat failed" })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
