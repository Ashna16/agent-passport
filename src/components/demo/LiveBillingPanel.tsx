"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PassportEvent } from "@/lib/event-bus";
import type { BillingState } from "@/lib/billing-state";

const SEAT_PRICE_USD = 20;

function formatTime(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SeatGrid({ quantity }: { quantity: number | null }) {
  const count = Math.max(0, Math.min(quantity ?? 0, 24));
  const slots = Math.max(12, Math.ceil(count / 4) * 4);

  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
      {Array.from({ length: slots }).map((_, i) => {
        const filled = i < count;
        return (
          <motion.span
            key={i}
            initial={false}
            animate={{
              scale: filled ? 1 : 0.92,
              opacity: filled ? 1 : 0.28,
              backgroundColor: filled ? "#000000" : "rgba(28,19,51,0.08)",
            }}
            transition={{ type: "spring", stiffness: 420, damping: 28, delay: i * 0.012 }}
            className="aspect-square rounded-[6px]"
          />
        );
      })}
    </div>
  );
}

export function LiveBillingPanel() {
  const [billing, setBilling] = useState<BillingState>({
    quantity: null,
    previousQuantity: null,
    status: "idle",
    prorationMessage: null,
    lastUpdated: null,
    subscriptionId: null,
  });
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let es: EventSource | null = null;

    (async () => {
      const res = await fetch("/api/stripe/subscription");
      if (!cancelled && res.ok) {
        const data = (await res.json()) as BillingState;
        setBilling(data);
      }
      const pendingRes = await fetch("/api/stripe/figma-seat");
      if (!cancelled && pendingRes.ok) {
        const data = (await pendingRes.json()) as {
          pending?: { summary?: string; kind?: string; name?: string } | null;
        };
        if (data.pending?.summary) setPendingLabel(data.pending.summary);
      }
    })();

    es = new EventSource("/api/events/stream");
    es.onmessage = (ev) => {
      try {
        const event = JSON.parse(ev.data) as PassportEvent;
        if (event.type === "pipeline.pending.figma_seat") {
          const payload = event.payload as { summary?: string };
          setPendingLabel(payload.summary ?? event.summary);
          setBilling((b) => ({
            ...b,
            status: "processing",
            prorationMessage: payload.summary ?? event.summary,
            lastUpdated: event.ts,
          }));
        }
        if (event.type === "pipeline.pending.cleared") {
          setPendingLabel(null);
        }
        if (event.type === "pipeline.workos.received") {
          setBilling((b) => ({
            ...b,
            status: "processing",
            lastUpdated: event.ts,
          }));
        }
        if (
          event.type === "billing.subscription.synced" ||
          event.type === "pipeline.stripe.updated"
        ) {
          const payload = event.payload as Partial<BillingState> & {
            quantity?: number | null;
            previous?: number | null;
            prorationMessage?: string | null;
          };
          const qty =
            typeof payload.quantity === "number"
              ? payload.quantity
              : undefined;
          const msg =
            typeof payload.prorationMessage === "string"
              ? payload.prorationMessage
              : null;
          setBilling((b) => ({
            ...b,
            quantity: qty ?? b.quantity,
            previousQuantity:
              typeof payload.previousQuantity === "number"
                ? payload.previousQuantity
                : typeof payload.previous === "number"
                  ? payload.previous
                  : b.previousQuantity,
            status: "synced",
            prorationMessage: msg ?? b.prorationMessage,
            lastUpdated: event.ts,
            subscriptionId:
              (payload.subscriptionId as string | null | undefined) ??
              b.subscriptionId,
          }));
          if (msg) {
            setFlashMsg(msg);
            window.setTimeout(() => setFlashMsg(null), 3200);
          }
        }
      } catch {
        // ignore
      }
    };

    return () => {
      cancelled = true;
      es?.close();
    };
  }, []);

  const qty = billing.quantity;
  const prev = billing.previousQuantity;
  const delta =
    typeof qty === "number" && typeof prev === "number" ? qty - prev : null;
  const monthly =
    typeof qty === "number" ? qty * SEAT_PRICE_USD : null;

  const statusLabel =
    billing.status === "processing"
      ? "processing"
      : billing.status === "synced"
        ? "synced"
        : "idle";

  const shortSub = useMemo(() => {
    const id = billing.subscriptionId;
    if (!id) return "Stripe Projects · live qty";
    return id.length > 18 ? `${id.slice(0, 14)}…` : id;
  }, [billing.subscriptionId]);

  return (
    <section className="ap-glass relative flex h-full min-h-[420px] flex-col overflow-hidden p-7 sm:p-8">
      {/* Vercel-toned atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 0% 0%, rgba(0,0,0,0.06), transparent 55%), radial-gradient(ellipse 70% 50% at 100% 100%, rgba(74,34,201,0.08), transparent 50%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full border border-[#1C1333]/[0.06]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-16 -left-10 h-52 w-52 rounded-full border border-[#1C1333]/[0.05]"
      />

      <div className="relative z-[1] flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
            Live Stripe Billing
          </p>
          <h2 className="mt-2 text-[22px] font-bold tracking-snug text-[#1C1333]">
            Vercel seat quantity
          </h2>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black text-white shadow-sm">
          <svg width="18" height="16" viewBox="0 0 76 65" fill="currentColor" aria-hidden>
            <path d="M37.7854 0L75.5708 65H0L37.7854 0Z" />
          </svg>
        </div>
      </div>

      <div className="relative z-[1] mt-8 flex flex-1 flex-col">
        <div className="flex items-end justify-between gap-4">
          <div>
            <motion.p
              key={qty ?? "null"}
              initial={{ opacity: 0.35, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="font-extrabold tracking-tight text-[#1C1333]"
              style={{ fontSize: 72, lineHeight: 0.92 }}
            >
              {qty ?? "—"}
            </motion.p>
            <p className="mt-2 text-[13px] text-[#8E88A3]">
              Active Vercel seats
            </p>
          </div>

          <div className="mb-1 text-right">
            {delta !== null && delta !== 0 ? (
              <motion.p
                key={delta}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={[
                  "text-[18px] font-bold",
                  delta > 0 ? "text-[#12B76A]" : "text-[#D92D20]",
                ].join(" ")}
              >
                {delta > 0 ? `+${delta}` : delta}
              </motion.p>
            ) : (
              <p className="text-[18px] font-bold text-[#8E88A3]">—</p>
            )}
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#8E88A3]">
              vs last sync
            </p>
          </div>
        </div>

        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E88A3]">
              Seat map
            </p>
            <p className="text-[11px] text-[#8E88A3]">
              ${SEAT_PRICE_USD}/seat · Pro
            </p>
          </div>
          <SeatGrid quantity={qty} />
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#1C1333]/[0.04] px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#8E88A3]">
              Est. monthly
            </p>
            <p className="mt-1 text-[20px] font-bold tracking-tight text-[#1C1333]">
              {monthly == null ? "—" : `$${monthly.toLocaleString()}`}
            </p>
          </div>
          <div className="rounded-2xl bg-[#1C1333]/[0.04] px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#8E88A3]">
              Provider
            </p>
            <p className="mt-1 text-[20px] font-bold tracking-tight text-[#1C1333]">
              Vercel
            </p>
          </div>
        </div>

        <div className="mt-4 min-h-[44px]">
          <AnimatePresence mode="wait">
            {pendingLabel ? (
              <motion.p
                key={pendingLabel}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl bg-[#F79009]/[0.12] px-3 py-2 text-[13px] font-medium text-[#B54708]"
              >
                {pendingLabel} — agent pipeline running
              </motion.p>
            ) : flashMsg || billing.prorationMessage ? (
              <motion.p
                key={flashMsg || billing.prorationMessage || "msg"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl bg-[#12B76A]/[0.1] px-3 py-2 text-[13px] font-medium text-[#027A48]"
              >
                {flashMsg || billing.prorationMessage}
              </motion.p>
            ) : (
              <motion.p
                key="idle-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-[13px] text-[#8E88A3]"
              >
                Headcount changes on the right update this quantity live.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative z-[1] mt-auto flex items-center justify-between gap-3 border-t border-[#1C1333]/[0.06] pt-5">
        <div className="flex items-center gap-2">
          <span
            className={[
              "h-2 w-2 rounded-full",
              billing.status === "processing"
                ? "animate-pulse bg-[#F79009]"
                : billing.status === "synced"
                  ? "bg-[#12B76A]"
                  : "bg-[#8E88A3]",
            ].join(" ")}
          />
          <span className="text-[13px] font-medium capitalize text-[#5C5670]">
            {statusLabel}
          </span>
        </div>
        <div className="text-right">
          <p className="text-[12px] text-[#8E88A3]">
            Updated {formatTime(billing.lastUpdated)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#A8A2B8]">{shortSub}</p>
        </div>
      </div>
    </section>
  );
}
