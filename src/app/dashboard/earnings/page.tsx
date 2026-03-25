import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default async function EarningsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: creator } = await supabase
    .from("creators")
    .select("id, price_cents, stripe_connect_id")
    .eq("user_id", user.id)
    .single();

  if (!creator) redirect("/onboarding");

  const { count: subscriberCount } = await supabase
    .from("subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creator.id)
    .eq("status", "active");

  const monthlyEarnings = (subscriberCount || 0) * creator.price_cents * 0.8;

  return (
    <div className="space-y-8">
      <div className="bg-white/5 rounded-2xl p-8 border border-white/10 text-center">
        <p className="text-sm text-gray-400">Estimated monthly earnings</p>
        <p className="text-4xl font-bold text-emerald-400 mt-2">
          {formatCurrency(Math.round(monthlyEarnings))}
        </p>
        <p className="text-sm text-gray-500 mt-2">
          {subscriberCount || 0} active subscribers ×{" "}
          {formatCurrency(Math.round(creator.price_cents * 0.8))}/mo (your 80%)
        </p>
      </div>

      {!creator.stripe_connect_id ? (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-8 text-center">
          <h3 className="text-lg font-semibold text-emerald-400">
            Connect Stripe to get paid
          </h3>
          <p className="text-gray-400 mt-2 text-sm">
            We&apos;re holding your earnings. Connect your Stripe account to start
            receiving payouts.
          </p>
          <form action="/api/connect-stripe" method="POST" className="mt-4">
            <Button size="lg">Connect Stripe</Button>
          </form>
        </div>
      ) : (
        <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
          <h3 className="font-semibold mb-4">Payout History</h3>
          <p className="text-gray-500 text-sm">
            Payouts are processed automatically via Stripe Connect.
          </p>
        </div>
      )}
    </div>
  );
}
