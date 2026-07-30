"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup } from "framer-motion";
import type { PassportEvent } from "@/lib/event-bus";
import type { SeatMapState, SeatPerson } from "@/lib/seat-map-types";
import { SeatCard } from "./SeatCard";
import { SavingsOdometer } from "./SavingsOdometer";
import { LiveEventLog } from "./LiveEventLog";

const DEPARTMENTS = ["Engineering", "Marketing", "Design", "Product", "Sales"] as const;

export function SeatMapBoard() {
  const [state, setState] = useState<SeatMapState | null>(null);
  const [logs, setLogs] = useState<PassportEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [focusDept, setFocusDept] = useState<(typeof DEPARTMENTS)[number]>(
    "Engineering"
  );

  useEffect(() => {
    let es: EventSource | null = null;
    let cancelled = false;

    (async () => {
      const res = await fetch("/api/seat-map");
      if (!cancelled && res.ok) setState(await res.json());
    })();

    es = new EventSource("/api/seat-map/stream");
    es.addEventListener("seatmap", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          state: SeatMapState;
        };
        setState(data.state);
      } catch {
        // ignore
      }
    });
    es.addEventListener("log", (ev) => {
      try {
        const event = JSON.parse((ev as MessageEvent).data) as PassportEvent;
        setLogs((prev) => {
          if (prev.some((p) => p.id === event.id)) return prev;
          return [event, ...prev].slice(0, 40);
        });
      } catch {
        // ignore
      }
    });

    return () => {
      cancelled = true;
      es?.close();
    };
  }, []);

  const activeByDept = useMemo(() => {
    const map: Record<string, SeatPerson[]> = {};
    for (const d of DEPARTMENTS) map[d] = [];
    for (const p of state?.people ?? []) {
      if (p.status !== "active") continue;
      if (!map[p.department]) map[p.department] = [];
      map[p.department].push(p);
    }
    return map;
  }, [state]);

  const idlePool = useMemo(
    () =>
      (state?.people ?? []).filter(
        (p) => p.status === "idle" || p.status === "reclaimed"
      ),
    [state]
  );

  const activeCount = (state?.people ?? []).filter((p) => p.status === "active")
    .length;
  const focusPeople = activeByDept[focusDept] ?? [];

  async function reset() {
    setBusy(true);
    try {
      const res = await fetch("/api/seat-map", { method: "DELETE" });
      if (res.ok) setState(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <LayoutGroup>
        {/* 3-column reference board */}
        <section className="grid gap-5 lg:grid-cols-12 lg:items-start">
          {/* LEFT — department roster */}
          <div className="ap-card p-5 lg:col-span-3">
            <h2 className="text-[18px] font-bold text-[#1C1333]">Departments</h2>
            <p className="mt-1 text-[12px] text-[#8E88A3]">Active seats by team</p>
            <ul className="mt-5 space-y-2">
              {DEPARTMENTS.map((dept) => {
                const count = (activeByDept[dept] ?? []).length;
                const selected = focusDept === dept;
                return (
                  <li key={dept}>
                    <button
                      type="button"
                      onClick={() => setFocusDept(dept)}
                      className={[
                        "flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition",
                        selected
                          ? "bg-[#E4DCF8] ring-1 ring-[#4A22C9]/25"
                          : "hover:bg-[#FAF8FC]",
                      ].join(" ")}
                    >
                      <span>
                        <span className="block text-[14px] font-bold text-[#1C1333]">
                          {dept}
                        </span>
                        <span className="text-[11px] text-[#8E88A3]">
                          {count} active passport{count === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#E85A35] to-[#D92D7A] text-[12px] font-bold text-white">
                        {count}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 border-t border-[#1C1333]/[0.06] pt-4">
              <p className="mb-2 text-[12px] font-semibold text-[#8E88A3]">
                {focusDept} roster
              </p>
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {focusPeople.slice(0, 4).map((person) => (
                    <SeatCard key={person.id} person={person} compact />
                  ))}
                </AnimatePresence>
                {focusPeople.length === 0 && (
                  <p className="py-4 text-center text-[12px] text-[#8E88A3]">
                    No active seats
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* CENTER — featured purple card */}
          <div className="relative overflow-hidden rounded-[28px] shadow-card lg:col-span-5">
            <div
              className="relative px-5 pb-8 pt-5 text-white sm:px-6 sm:pt-6"
              style={{
                background:
                  "linear-gradient(160deg, #4A22C9 0%, #3B5AE0 55%, #D92D7A 140%)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(-42deg, transparent, transparent 12px, rgba(255,255,255,0.08) 12px, rgba(255,255,255,0.08) 24px)",
                }}
                aria-hidden
              />
              <div className="relative">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/70">
                  Seat Map
                </p>
                <h2 className="mt-2 text-[28px] font-bold leading-tight tracking-tight">
                  {focusDept} passports
                </h2>

                <div className="mt-5 flex flex-wrap gap-6">
                  <div>
                    <p className="text-[11px] text-white/65">Active seats</p>
                    <p className="text-[36px] font-bold tabular-nums leading-none">
                      {activeCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/65">Monthly savings</p>
                    <p className="text-[36px] font-bold leading-none">
                      <SavingsOdometer value={state?.monthlySavings ?? 0} />
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex -space-x-2">
                  {focusPeople.slice(0, 5).map((p) => (
                    <span
                      key={p.id}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/40 text-[10px] font-bold"
                      style={{
                        background: `hsl(${p.avatarHue} 70% 48%)`,
                      }}
                      title={p.name}
                    >
                      {p.name
                        .split(" ")
                        .map((x) => x[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="relative -mt-5 rounded-t-[28px] bg-white px-5 py-5 sm:px-6">
              <div className="mb-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void reset()}
                  className="inline-flex h-9 items-center rounded-lg border border-[#1C1333]/[0.1] bg-[#FAF8FC] px-3 text-[12px] font-medium text-[#5C5670] transition hover:bg-[#F0EEF5] disabled:opacity-50"
                >
                  Reset map
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <AnimatePresence mode="popLayout">
                  {focusPeople.map((person) => (
                    <SeatCard key={person.id} person={person} />
                  ))}
                </AnimatePresence>
              </div>
              {focusPeople.length === 0 && (
                <p className="py-8 text-center text-[13px] text-[#8E88A3]">
                  No active seats in {focusDept}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — Idle pool + Live events */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <div className="ap-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-bold text-[#1C1333]">Idle Pool</h2>
                  <p className="text-[12px] text-[#8E88A3]">
                    Seats ready to reassign
                  </p>
                </div>
                <span className="rounded-full bg-[#F9D7E8] px-2.5 py-1 text-[11px] font-bold text-[#D92D7A]">
                  {idlePool.length}
                </span>
              </div>
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {idlePool.map((person) => (
                    <SeatCard key={person.id} person={person} compact />
                  ))}
                </AnimatePresence>
                {idlePool.length === 0 && (
                  <p className="py-6 text-center text-[12px] text-[#8E88A3]">
                    Pool empty
                  </p>
                )}
              </div>
            </div>

            <div className="min-h-[280px] flex-1">
              <LiveEventLog events={logs} />
            </div>
          </div>
        </section>
      </LayoutGroup>
    </div>
  );
}
