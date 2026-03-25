import { describe, it, expect, vi } from "vitest";
import { createCreatorProduct } from "@/lib/stripe/products";

vi.mock("@/lib/stripe/client", () => ({
  stripe: {
    products: {
      create: vi.fn().mockResolvedValue({ id: "prod_test123" }),
    },
    prices: {
      create: vi.fn().mockResolvedValue({ id: "price_test123" }),
    },
  },
}));

describe("stripe products", () => {
  it("creates a product and price for a creator", async () => {
    const result = await createCreatorProduct({
      creatorName: "Nutrition Nick",
      creatorId: "creator-123",
      priceCents: 799,
    });

    expect(result.productId).toBe("prod_test123");
    expect(result.priceId).toBe("price_test123");
  });
});
