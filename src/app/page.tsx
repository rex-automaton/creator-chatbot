import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
        <span className="text-xl font-bold">CreatorChat</span>
        <div className="flex gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign In
            </Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="text-5xl font-bold leading-tight">
          Your knowledge.
          <br />
          <span className="text-indigo-400">Always available.</span>
        </h1>
        <p className="text-xl text-gray-400 mt-6 max-w-xl mx-auto">
          Let your fans get personalised answers from your AI — like having you
          by their side, 24/7. You earn while you sleep.
        </p>

        <div className="flex gap-4 justify-center mt-10">
          <Link href="/signup">
            <Button size="lg">Start Building Your AI</Button>
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-3 gap-8 text-left">
          <div>
            <h3 className="font-semibold text-lg">10 minutes to launch</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Connect your YouTube or TikTok. We build your AI from your latest
              content. Set your price and go live.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">You keep 80%</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Fans subscribe monthly at your price. You earn 80% of every
              subscription. Cash out anytime via Stripe.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">Your voice, amplified</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Your AI answers like you — trained on your actual content. Every
              response links back to your videos.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
