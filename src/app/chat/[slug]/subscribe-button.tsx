"use client";

export function SubscribeButton({
  creatorId,
  priceCents,
  isLoggedIn,
}: {
  creatorId: string;
  priceCents: number;
  isLoggedIn: boolean;
}) {
  const handleSubscribe = async () => {
    if (!isLoggedIn) {
      window.location.href = "/login";
      return;
    }

    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorId }),
    });

    const { checkoutUrl } = await res.json();
    if (checkoutUrl) window.location.href = checkoutUrl;
  };

  return (
    <button
      onClick={handleSubscribe}
      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-8 rounded-2xl text-lg transition-all"
    >
      Subscribe — ${(priceCents / 100).toFixed(2)}/mo
    </button>
  );
}
