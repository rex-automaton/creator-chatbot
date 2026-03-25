import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: creator } = await supabase
    .from("creators")
    .select("display_name, slug, avatar_url")
    .eq("user_id", user.id)
    .single();

  if (!creator) redirect("/onboarding");

  const tabs = [
    { label: "Overview", href: "/dashboard" },
    { label: "My AI", href: "/dashboard/ai" },
    { label: "Earnings", href: "/dashboard/earnings" },
    { label: "Settings", href: "/dashboard/settings" },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {creator.avatar_url && (
              <img
                src={creator.avatar_url}
                alt=""
                className="w-9 h-9 rounded-full object-cover"
              />
            )}
            <span className="font-semibold">{creator.display_name}</span>
          </div>
          <a
            href={`/chat/${creator.slug}`}
            target="_blank"
            className="text-sm text-indigo-400 hover:text-indigo-300"
          >
            View public profile →
          </a>
        </div>
        <div className="max-w-5xl mx-auto px-4 flex gap-0">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="px-5 py-3 text-sm text-gray-400 hover:text-white border-b-2 border-transparent hover:border-indigo-500 transition-all"
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
