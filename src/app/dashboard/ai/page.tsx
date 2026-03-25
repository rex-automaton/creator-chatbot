"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function MyAIPage() {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Would fetch creator ID from context, then trigger ingestion
    // For now, placeholder
    setTimeout(() => setRefreshing(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Test Your AI</h2>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "🔄 Refresh — add new videos"}
        </Button>
      </div>

      <div className="bg-white/5 rounded-2xl border border-white/10 h-[500px]">
        <p className="p-8 text-gray-400 text-center">
          Chat preview loads after connecting to your creator profile.
        </p>
      </div>
    </div>
  );
}
