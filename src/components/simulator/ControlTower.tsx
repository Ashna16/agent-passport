"use client";

import { SimulationProvider } from "@/lib/simulation-store";
import { SimTerminal } from "./SimTerminal";
import { TriggerDeck } from "./TriggerDeck";
import { SeatManager } from "./SeatManager";
import { BudgetGauge } from "./BudgetGauge";
import { VendorMatrix } from "./VendorMatrix";

export function ControlTower() {
  return (
    <SimulationProvider>
      <div className="space-y-6">
        <section className="relative pb-2 pt-6 sm:pt-8">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/75">
            Live demo · Auth0 × Stripe Projects
          </p>
          <h1 className="mt-2 max-w-3xl text-[36px] font-bold leading-[1.05] tracking-tight text-white sm:text-[44px]">
            Hi Notion,
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-white/80">
            Agent Passport Control Tower — click a trigger and watch seat
            optimization and M2M budget guardrails fire in real time.
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
          {/* Left simulator — frosted glass like reference cards */}
          <section className="ap-card flex min-h-0 flex-col gap-5 p-5 sm:p-6">
            <TriggerDeck />
            <div className="min-h-[260px] flex-1">
              <SimTerminal />
            </div>
          </section>

          {/* Right tower widgets */}
          <section className="flex min-h-0 flex-col gap-4">
            <SeatManager />
            <BudgetGauge />
            <VendorMatrix />
          </section>
        </div>
      </div>
    </SimulationProvider>
  );
}
