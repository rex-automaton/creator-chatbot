import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { formatCurrency } from "@/lib/utils";

export default async function DashboardOverview() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: creator } = await supabase
    .from("creators")
    .select("id, price_cents, slug, stripe_connect_id")
    .eq("user_id", user.id)
    .single();

  if (!creator) redirect("/onboarding");

  // Get stats
  const { count: subscriberCount } = await supabase
    .from("subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", creator.id)
    .eq("status", "active");

  const earnings = (subscriberCount || 0) * creator.price_cents * 0.8;

  const { count: messageCount } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", creator.id); // simplified — would need join in production

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Subscribers" value={String(subscriberCount || 0)} />
        <StatCard
          label="Your Earnings"
          value={formatCurrency(Math.round(earnings))}
          highlight
        />
        <StatCard label="Messages This Month" value={String(messageCount || 0)} />
        <StatCard label="Share Link" value={`/chat/${creator.slug}`} small />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <QuickAction href="/dashboard/ai" label="🔄 Refresh AI — add new videos" />
        <QuickAction href="/dashboard/ai" label="💬 Test my AI" />
        <QuickAction href="/dashboard/settings" label="✏️ Edit interview answers" />
        {!creator.stripe_connect_id && (
          <QuickAction
            href="/dashboard/earnings"
            label="💰 Connect Stripe to cash out"
            highlight
          />
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight,
  small,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  small?: boolean;
}) {
  return (
    <div className="bg-white/5 rounded-xl p-5 border border-white/10">
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p
        className={`mt-1 font-bold ${
          highlight
            ? "text-emerald-400 text-2xl"
            : small
              ? "text-sm text-indigo-400 truncate"
              : "text-2xl text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function QuickAction({
  href,
  label,
  highlight,
}: {
  href: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <a
      href={href}
      className={`p-4 rounded-xl border transition-all text-sm font-medium ${
        highlight
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
          : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
      }`}
    >
      {label}
    </a>
  );
}
