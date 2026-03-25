"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers";
import { useRouter } from "next/navigation";
import { StepLinks } from "./components/step-links";
import { StepPrice } from "./components/step-price";
import { StepInterview } from "./components/step-interview";
import { StepPreview } from "./components/step-preview";
import { StepPublish } from "./components/step-publish";
import type { Creator } from "@/types";

const STEPS = ["Links", "Price", "Interview", "Preview", "Publish"] as const;

export default function OnboardingPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [creator, setCreator] = useState<Partial<Creator>>({});

  if (loading) return null;
  if (!session) {
    router.push("/login");
    return null;
  }

  const updateCreator = (updates: Partial<Creator>) => {
    setCreator((prev) => ({ ...prev, ...updates }));
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Progress bar */}
        <div className="flex gap-2 mb-12">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  i <= step ? "bg-indigo-600" : "bg-white/10"
                }`}
              />
              <p
                className={`text-xs mt-2 ${
                  i <= step ? "text-indigo-400" : "text-gray-600"
                }`}
              >
                {label}
              </p>
            </div>
          ))}
        </div>

        {/* Steps */}
        {step === 0 && (
          <StepLinks
            creator={creator}
            onUpdate={updateCreator}
            onNext={() => setStep(1)}
          />
        )}
        {step === 1 && (
          <StepPrice
            creator={creator}
            onUpdate={updateCreator}
            onNext={() => setStep(2)}
            onBack={() => setStep(0)}
          />
        )}
        {step === 2 && (
          <StepInterview
            creator={creator}
            onUpdate={updateCreator}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        )}
        {step === 3 && (
          <StepPreview
            creator={creator}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        )}
        {step === 4 && (
          <StepPublish creator={creator} onBack={() => setStep(3)} />
        )}
      </div>
    </div>
  );
}
