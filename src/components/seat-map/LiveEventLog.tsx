"use client";

import type { PassportEvent } from "@/lib/event-bus";

const sourceColor: Record<string, string> = {
  workos: "text-[#E85A35] bg-[#FFE8CC]",
  schematic: "text-[#4A22C9] bg-[#E4DCF8]",
  passport: "text-[#D92D7A] bg-[#F9D7E8]",
  stripe: "text-[#3B5AE0] bg-[#E8EDFF]",
  auth0: "text-[#E85A35] bg-[#FFE8CC]",
  system: "text-[#8E88A3] bg-[#F0EEF5]",
};

export function LiveEventLog({ events }: { events: PassportEvent[] }) {
  return (
    <div className="ap-card flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold text-[#1C1333]">Live Events</h2>
          <p className="text-[12px] text-[#8E88A3]">WorkOS → Schematic → Stripe</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D92D7A] text-[18px] font-bold leading-none text-white">
          +
        </span>
      </div>
      <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {events.length === 0 && (
          <li className="py-10 text-center text-[12px] text-[#8E88A3]">
            Waiting for Directory Sync events…
          </li>
        )}
        {events.slice(0, 8).map((e) => {
          const initials = e.source.slice(0, 2).toUpperCase();
          return (
            <li key={e.id} className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${sourceColor[e.source] ?? sourceColor.system}`}
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#1C1333]">
                  {e.summary}
                </p>
                <p className="truncate text-[11px] text-[#8E88A3]">
                  {new Date(e.ts).toLocaleTimeString()} · {e.type}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
