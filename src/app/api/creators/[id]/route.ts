import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateCreatorPrice } from "@/lib/stripe/products";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("creators")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(data);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // If price changed, create new Stripe price
  if (body.price_cents) {
    const { data: creator } = await supabase
      .from("creators")
      .select("stripe_product_id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (creator?.stripe_product_id) {
      const newPriceId = await updateCreatorPrice(
        id,
        creator.stripe_product_id,
        body.price_cents
      );
      body.stripe_price_id = newPriceId;
    }
  }

  const { data, error } = await supabase
    .from("creators")
    .update(body)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json(data);
}
