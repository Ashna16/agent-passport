"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

/**
 * Visible Figma plan editor — remove headcount for next billing cycle.
 * Opened after Auth0 when WorkOS fires someone.
 */
export default function FigmaPlanClient() {
  const params = useSearchParams();
  const name = params.get("name") || "Teammate";
  const email = params.get("email") || "";
  const fromQty = Number(params.get("from") || "0");
  const toQty = Number(params.get("to") || Math.max(1, fromQty - 1));
  const auto = params.get("auto") === "1";

  const [current, setCurrent] = useState<number | null>(fromQty || null);
  const [nextCycle, setNextCycle] = useState<number | null>(fromQty || null);
  const [phase, setPhase] = useState<"review" | "applying" | "done">("review");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const seats = useMemo(() => {
    const n = Math.max(current || fromQty || 1, 1);
    return Array.from({ length: n }, (_, i) => i);
  }, [current, fromQty]);

  useEffect(() => {
    if (!auto || phase !== "review") return;
    const t = window.setTimeout(() => {
      void confirmRemove();
    }, 1400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  async function confirmRemove() {
    if (phase === "applying" || phase === "done") return;
    setPhase("applying");
    setError(null);
    try {
      const res = await fetch("/api/stripe/figma-seat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmRemove: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        loginUrl?: string;
        previous?: number;
        quantity?: number;
        prorationMessage?: string;
      };
      if (res.status === 401 && data.loginUrl) {
        window.location.href = data.loginUrl;
        return;
      }
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not update Figma plan");
        setPhase("review");
        return;
      }
      setCurrent(data.previous ?? fromQty);
      setNextCycle(data.quantity ?? toQty);
      setMessage(
        data.prorationMessage ||
          `Next cycle: ${data.quantity} Figma seats (was ${data.previous})`
      );
      setPhase("done");
      window.setTimeout(() => {
        setCurrent(data.quantity ?? toQty);
      }, 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      setPhase("review");
    }
  }

  return (
    <main className="pb-16 pt-4 animate-fade-up">
      <div className="mx-auto max-w-2xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
          Stripe · Figma plan
        </p>
        <h1 className="mt-2 text-[28px] font-bold tracking-snug text-[#1C1333]">
          Edit Figma seats
        </h1>
        <p className="mt-2 text-[15px] text-[#5C5670]">
          Agent Passport is updating Notion&apos;s Figma subscription after a
          WorkOS headcount change for{" "}
          <span className="font-semibold text-[#1C1333]">{name}</span>
          {email ? (
            <span className="text-[#8E88A3]"> ({email})</span>
          ) : null}
          .
        </p>

        <section className="ap-glass mt-8 p-7 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-[#8E88A3]">
                Current seats (this cycle)
              </p>
              <motion.p
                key={current ?? "x"}
                initial={{ opacity: 0.5, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-1 text-[40px] font-extrabold leading-none text-[#1C1333]"
              >
                {current ?? "—"}
              </motion.p>
            </div>
            <div className="text-right">
              <p className="text-[12px] font-medium text-[#8E88A3]">
                Next billing cycle
              </p>
              <motion.p
                key={`next-${nextCycle}-${phase}`}
                initial={{ opacity: 0.5, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={[
                  "mt-1 text-[40px] font-extrabold leading-none",
                  phase === "done" ? "text-[#12B76A]" : "text-[#4A22C9]",
                ].join(" ")}
              >
                {phase === "review" ? toQty : nextCycle ?? toQty}
              </motion.p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {seats.map((i) => {
              const removed = phase === "done" && i >= (nextCycle || toQty);
              return (
                <motion.span
                  key={i}
                  animate={{
                    opacity: removed ? 0.3 : 1,
                    scale: removed ? 0.92 : 1,
                  }}
                  className={[
                    "flex h-11 w-11 items-center justify-center rounded-xl text-[12px] font-semibold",
                    removed
                      ? "bg-[#FEE4E2] text-[#D92D20] line-through"
                      : "bg-[#E4DCF8] text-[#4A22C9]",
                  ].join(" ")}
                >
                  {i + 1}
                </motion.span>
              );
            })}
          </div>

          <div className="mt-8 rounded-2xl border border-[#1C1333]/[0.08] bg-[#FAF8FC] px-4 py-3">
            <p className="text-[13px] font-medium text-[#1C1333]">
              Remove 1 seat · effective next billing cycle
            </p>
            <p className="mt-1 text-[12px] text-[#8E88A3]">
              Updates the Stripe subscription quantity for the next invoice (
              {fromQty || current} → {toQty}).
            </p>
          </div>

          {error ? (
            <p className="mt-4 text-[13px] font-medium text-[#D92D20]">{error}</p>
          ) : null}
          {message ? (
            <p className="mt-4 text-[14px] font-semibold text-[#12B76A]">
              {message}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            {phase !== "done" ? (
              <button
                type="button"
                onClick={() => void confirmRemove()}
                disabled={phase === "applying"}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#D92D20] px-5 text-[13px] font-semibold text-white transition hover:bg-[#B42318] disabled:opacity-50"
              >
                {phase === "applying"
                  ? "Updating Stripe…"
                  : "Confirm remove for next cycle"}
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#4A22C9] px-5 text-[13px] font-semibold text-white transition hover:bg-[#3A1AA8]"
              >
                Back to Demo
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#1C1333]/[0.12] bg-white px-5 text-[13px] font-semibold text-[#5C5670]"
            >
              Cancel
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
