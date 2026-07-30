"use client";

import { motion } from "framer-motion";
import { useSimulation, type VendorStatus } from "@/lib/simulation-store";

const iconColors = ["#FF2D7B", "#FF6B1A", "#3B6CFF"];

export function VendorMatrix() {
  const { vendors } = useSimulation();

  return (
    <div className="ap-card p-5 sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-orange">
        Stripe Projects Vendors
      </p>
      <h3 className="mt-1 text-[16px] font-bold text-[#1C1333]">
        Shared Payment Token matrix
      </h3>

      <ul className="mt-4 space-y-3">
        {vendors.map((v, i) => (
          <motion.li
            key={v.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 rounded-2xl border border-[#1C1333]/[0.06] bg-[#F7F4F8]/60 px-3 py-3"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
              style={{ backgroundColor: iconColors[i % iconColors.length] }}
            >
              {v.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#1C1333]">{v.name}</p>
                <StatusPill status={v.status} />
              </div>
              <p className="truncate text-[11px] text-[#5C5670]">{v.tier}</p>
              <p className="mt-0.5 truncate font-mono text-[10px] text-azure">
                {v.spt ?? "spt_—"}
              </p>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function StatusPill({ status }: { status: VendorStatus }) {
  const styles =
    status === "ACTIVE"
      ? "bg-emerald-100 text-emerald-700"
      : status === "BLOCKED"
        ? "bg-[#FFE8F2] text-pink"
        : "bg-[#EAF0FF] text-azure";

  return (
    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide ${styles}`}>
      {status}
    </span>
  );
}
