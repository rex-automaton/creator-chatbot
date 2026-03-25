"use client";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatCurrency } from "@/lib/utils";
import type { Creator } from "@/types";

interface Props {
  creator: Partial<Creator>;
  onUpdate: (updates: Partial<Creator>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function StepPrice({ creator, onUpdate, onNext, onBack }: Props) {
  const priceCents = creator.price_cents || 799;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Set your price</h1>
        <p className="text-gray-400 mt-2">
          How much should fans pay monthly to chat with your AI? You keep 80%.
        </p>
      </div>

      <div className="bg-white/5 rounded-2xl p-8 space-y-6">
        <Slider
          min={300}
          max={2500}
          step={100}
          value={priceCents}
          onChange={(v) => onUpdate({ price_cents: v })}
          formatLabel={formatCurrency}
        />

        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-sm text-gray-400">You earn per subscriber</p>
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(Math.round(priceCents * 0.8))}
            </p>
          </div>
          <div className="bg-white/5 rounded-xl p-4">
            <p className="text-sm text-gray-400">100 subscribers =</p>
            <p className="text-2xl font-bold text-emerald-400">
              {formatCurrency(Math.round(priceCents * 0.8 * 100))}/mo
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} size="lg">
          Back
        </Button>
        <Button onClick={onNext} size="lg" className="flex-1">
          Continue
        </Button>
      </div>
    </div>
  );
}
