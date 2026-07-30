"use client";

import { motion } from "framer-motion";
import type { SeatPerson, SeatStatus } from "@/lib/seat-map-types";

const statusStyles: Record<
  SeatStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  active: {
    label: "Active",
    bg: "bg-[#E8F8EF]",
    text: "text-[#027A48]",
    dot: "bg-[#12B76A]",
  },
  idle: {
    label: "Idle",
    bg: "bg-[#E4DCF8]",
    text: "text-[#4A22C9]",
    dot: "bg-[#4A22C9]",
  },
  reclaimed: {
    label: "Reclaimed",
    bg: "bg-[#F9D7E8]",
    text: "text-[#D92D7A]",
    dot: "bg-[#D92D7A]",
  },
};

export function SeatCard({
  person,
  compact = false,
}: {
  person: SeatPerson;
  compact?: boolean;
}) {
  const status = statusStyles[person.status];
  const initials = person.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <motion.div
      layout
      layoutId={person.id}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: 0,
        scale: 0.88,
        height: 0,
        marginBottom: 0,
        paddingTop: 0,
        paddingBottom: 0,
      }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={[
        "overflow-hidden rounded-[22px] bg-[#FAF8FC]",
        compact ? "p-3" : "p-3.5",
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
          style={{
            background: `linear-gradient(145deg, hsl(${person.avatarHue} 72% 55%), #D92D7A)`,
          }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[13px] font-bold text-[#1C1333]">
              {person.name}
            </p>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${status.bg} ${status.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>
          <p className="truncate text-[11px] text-[#8E88A3]">
            {person.title} · {person.department}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
