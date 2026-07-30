"use client";

import { motion } from "framer-motion";
import { useSimulation } from "@/lib/simulation-store";

export function BudgetGauge() {
  const {
    orgName,
    m2mScope,
    m2mStatus,
    currentAgentSpend,
    maxBudgetCap,
  } = useSimulation();

  const pct = Math.min(100, (currentAgentSpend / maxBudgetCap) * 100);
  const hot = pct >= 80;

  return (
    <div className="ap-card p-5 sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-azure">
        Auth0 M2M Scope & Stripe Budget
      </p>
      <h3 className="mt-1 text-[16px] font-bold text-[#1C1333]">{orgName}</h3>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold tracking-wide text-emerald-700">
          {m2mStatus}
        </span>
        <span className="rounded-full bg-[#EAF0FF] px-2.5 py-1 font-mono text-[10px] text-azure">
          scopes: {m2mScope}
        </span>
        <span className="rounded-full bg-[#FFE8F2] px-2.5 py-1 font-mono text-[10px] text-pink">
          max_cap: ${maxBudgetCap.toFixed(2)}
        </span>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-end justify-between">
          <p className="text-[12px] text-[#5C5670]">Live spend gauge</p>
          <p className="font-mono text-[13px] font-semibold text-[#1C1333]">
            ${currentAgentSpend.toFixed(2)}{" "}
            <span className="text-[#8E88A3]">
              / ${maxBudgetCap.toFixed(2)}
            </span>
          </p>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[#1C1333]/[0.06]">
          <motion.div
            className={[
              "h-full rounded-full",
              hot
                ? "bg-gradient-to-r from-orange to-pink"
                : "bg-gradient-to-r from-azure via-pink to-orange",
            ].join(" ")}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 18 }}
          />
        </div>
      </div>
    </div>
  );
}
