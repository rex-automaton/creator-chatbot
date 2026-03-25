import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createCreatorProduct } from "@/lib/stripe/products";
import { slugify } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const slug = slugify(body.display_name);

  // Check slug uniqueness
  const { data: existing } = await supabase
    .from("creators")
    .select("id")
    .eq("slug", slug)
    .single();

  const finalSlug = existing ? `${slug}-${Date.now().toString(36)}` : slug;

  // Create Stripe product + price
  const { productId, priceId } = await createCreatorProduct({
    creatorName: body.display_name,
    creatorId: "pending", // Will update after insert
    priceCents: body.price_cents || 799,
  });

  const { data: creator, error } = await supabase
    .from("creators")
    .insert({
      user_id: user.id,
      display_name: body.display_name,
      slug: finalSlug,
      avatar_url: body.avatar_url,
      bio: body.bio,
      youtube_channel_url: body.youtube_channel_url,
      tiktok_username: body.tiktok_username,
      price_cents: body.price_cents || 799,
      stripe_product_id: productId,
      stripe_price_id: priceId,
    })
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  return Response.json(creator);
}
