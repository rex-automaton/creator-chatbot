import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId } = await req.json();

  const { data: creator } = await supabase
    .from("creators")
    .select("stripe_price_id, stripe_connect_id, display_name, slug")
    .eq("id", creatorId)
    .single();

  if (!creator?.stripe_price_id) {
    return Response.json({ error: "Creator not set up for payments" }, { status: 400 });
  }

  const { data: fan } = await supabase
    .from("fans")
    .upsert(
      { user_id: user.id, display_name: user.user_metadata?.full_name || "Fan" },
      { onConflict: "user_id" }
    )
    .select("id")
    .single();

  const { data: existingSub } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("fan_id", fan!.id)
    .eq("creator_id", creatorId)
    .eq("status", "active")
    .single();

  if (existingSub) {
    return Response.json({ error: "Already subscribed" }, { status: 400 });
  }

  const origin = req.headers.get("origin") || "http://localhost:3000";
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: creator.stripe_price_id, quantity: 1 }],
    success_url: `${origin}/chat/${creator.slug}?subscribed=true`,
    cancel_url: `${origin}/chat/${creator.slug}`,
    metadata: {
      fan_id: fan!.id,
      creator_id: creatorId,
    },
    ...(creator.stripe_connect_id
      ? {
          subscription_data: {
            application_fee_percent: 20,
            transfer_data: { destination: creator.stripe_connect_id },
            metadata: { fan_id: fan!.id, creator_id: creatorId },
          },
        }
      : {
          subscription_data: {
            metadata: { fan_id: fan!.id, creator_id: creatorId },
          },
        }),
  });

  return Response.json({ checkoutUrl: session.url });
}
