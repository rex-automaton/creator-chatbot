import { stripe } from "./client";

interface CreateProductInput {
  creatorName: string;
  creatorId: string;
  priceCents: number;
}

interface CreateProductResult {
  productId: string;
  priceId: string;
}

export async function createCreatorProduct(
  input: CreateProductInput
): Promise<CreateProductResult> {
  const product = await stripe.products.create({
    name: `Chat with ${input.creatorName}`,
    metadata: { creator_id: input.creatorId },
  });

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: input.priceCents,
    currency: "usd",
    recurring: { interval: "month" },
    metadata: { creator_id: input.creatorId },
  });

  return { productId: product.id, priceId: price.id };
}

export async function updateCreatorPrice(
  creatorId: string,
  productId: string,
  newPriceCents: number
): Promise<string> {
  const price = await stripe.prices.create({
    product: productId,
    unit_amount: newPriceCents,
    currency: "usd",
    recurring: { interval: "month" },
    metadata: { creator_id: creatorId },
  });
  return price.id;
}
