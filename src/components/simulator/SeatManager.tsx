"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSimulation } from "@/lib/simulation-store";

function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="inline-block"
      >
        {prefix}
        {value}
        {suffix}
      </motion.span>
    </AnimatePresence>
  );
}

export function SeatManager() {
  const { seats, monthlySpend, pricePerSeat, badge } = useSimulation();

  return (
    <div className="relative overflow-hidden rounded-[22px] shadow-card">
      {/* Featured card top — deep blue instead of purple (reference pattern) */}
      <div
        className="relative px-5 pb-8 pt-5 text-white sm:px-6"
        style={{
          background:
            "linear-gradient(145deg, #1e3a8a 0%, #3B6CFF 55%, #FF2D7B 130%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.06) 10px, rgba(255,255,255,0.06) 20px)",
          }}
          aria-hidden
        />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
            B2B Seat & License Manager
          </p>
          <h3 className="mt-1 text-[18px] font-bold">Notion · Engineering</h3>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] text-white/60">Active Seats</p>
              <p className="mt-1 text-[36px] font-bold tabular-nums leading-none">
                <AnimatedNumber value={seats} />
              </p>
              <p className="mt-1 text-[11px] text-white/50">${pricePerSeat}/seat</p>
            </div>
            <div>
              <p className="text-[11px] text-white/60">Monthly Billing</p>
              <p className="mt-1 text-[36px] font-bold tabular-nums leading-none">
                <AnimatedNumber value={monthlySpend} prefix="$" />
              </p>
              <p className="mt-1 text-[11px] text-white/50">/mo · Stripe prorated</p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative -mt-4 rounded-t-[22px] bg-white px-5 py-4 sm:px-6">
        <AnimatePresence mode="wait">
          {badge ? (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={[
                "inline-flex max-w-full rounded-full px-3 py-1.5 text-[11px] font-semibold",
                badge.tone === "ok"
                  ? "bg-emerald-100 text-emerald-700"
                  : badge.tone === "info"
                    ? "bg-[#EAF0FF] text-azure"
                    : "bg-[#FFF1E6] text-orange",
              ].join(" ")}
            >
              {badge.label}
            </motion.div>
          ) : (
            <p className="text-[12px] text-[#5C5670]">
              Run −2 / +1 to watch Autopilot recycle seats live.
            </p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
