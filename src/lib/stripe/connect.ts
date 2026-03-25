import { stripe } from "./client";

export async function createConnectAccountLink(
  creatorId: string,
  returnUrl: string
): Promise<string> {
  const account = await stripe.accounts.create({
    type: "express",
    metadata: { creator_id: creatorId },
  });

  const link = await stripe.accountLinks.create({
    account: account.id,
    refresh_url: `${returnUrl}?refresh=true`,
    return_url: returnUrl,
    type: "account_onboarding",
  });

  return link.url;
}

export async function createConnectLoginLink(
  stripeConnectId: string
): Promise<string> {
  const link = await stripe.accounts.createLoginLink(stripeConnectId);
  return link.url;
}
