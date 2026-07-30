"use client";

import {
  RefreshCcw,
  UserPlus,
  Zap,
  ShieldAlert,
  RotateCcw,
} from "lucide-react";
import { useSimulation } from "@/lib/simulation-store";

const triggers = [
  {
    id: "offboard",
    icon: RefreshCcw,
    title: "Trigger: Offboard 2 Engineers (−2 Seats)",
    blurb: "Auth0 user.deactivated ×2 → Stripe quantity 8 + $40 credit",
    tone: "orange" as const,
    run: "runOffboardTwo" as const,
  },
  {
    id: "onboard",
    icon: UserPlus,
    title: "Trigger: Onboard 1 New Hire (+1 Seat)",
    blurb: "Auth0 user.created → recycle idle slot → quantity 9",
    tone: "azure" as const,
    run: "runOnboardOne" as const,
  },
  {
    id: "safe",
    icon: Zap,
    title: "Run: Standard Dev Provisioning",
    blurb: "M2M scope OK → Shared Payment Token under $50 cap",
    tone: "ok" as const,
    run: "runSafeProvision" as const,
  },
  {
    id: "rogue",
    icon: ShieldAlert,
    title: "Run: Rogue Agent Heavy Fine-Tune ($500)",
    blurb: "Auth0 M2M interceptor kills $500 GPU spend pre-Stripe",
    tone: "danger" as const,
    run: "runRogueSpend" as const,
  },
];

export function TriggerDeck() {
  const sim = useSimulation();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-pink">
            Event & Agent Simulator
          </p>
          <h2 className="mt-1 text-[18px] font-bold tracking-snug text-[#1C1333]">
            Trigger Deck
          </h2>
        </div>
        <button
          type="button"
          onClick={sim.resetDemo}
          disabled={sim.busy}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1333]/[0.06] px-3 text-[11px] font-semibold text-[#5C5670] transition hover:bg-[#1C1333]/[0.1] disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="grid gap-2.5">
        {triggers.map((t) => {
          const Icon = t.icon;
          const handler = sim[t.run];
          return (
            <button
              key={t.id}
              type="button"
              disabled={sim.busy}
              onClick={() => void handler()}
              className={[
                "group relative overflow-hidden rounded-2xl border px-4 py-3.5 text-left transition",
                "disabled:cursor-wait disabled:opacity-55",
                toneBorder(t.tone),
              ].join(" ")}
            >
              <div className="relative flex items-start gap-3">
                <span
                  className={[
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
                    toneIcon(t.tone),
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-[#1C1333]">
                    {t.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-[#5C5670]">
                    {t.blurb}
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function toneBorder(tone: "orange" | "azure" | "ok" | "danger") {
  switch (tone) {
    case "orange":
      return "border-orange/25 bg-[#FFF1E6] hover:border-orange/50";
    case "azure":
      return "border-azure/25 bg-[#EAF0FF] hover:border-azure/50";
    case "ok":
      return "border-emerald-400/30 bg-emerald-50 hover:border-emerald-500/50";
    case "danger":
      return "border-pink/30 bg-[#FFE8F2] hover:border-pink/55";
  }
}

function toneIcon(tone: "orange" | "azure" | "ok" | "danger") {
  switch (tone) {
    case "orange":
      return "bg-orange";
    case "azure":
      return "bg-azure";
    case "ok":
      return "bg-emerald-500";
    case "danger":
      return "bg-pink";
  }
}
