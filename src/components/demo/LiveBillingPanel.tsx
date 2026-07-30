"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PassportEvent } from "@/lib/event-bus";
import type { BillingState } from "@/lib/billing-state";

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

  const statusLabel =
    billing.status === "processing"
      ? "processing"
      : billing.status === "synced"
        ? "synced"
        : "idle";

  return (
    <section className="ap-glass flex h-full min-h-[420px] flex-col p-7 sm:p-8">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
        Live Stripe Billing
      </p>
      <h2 className="mt-2 text-[22px] font-bold tracking-snug text-[#1C1333]">
        Vercel seat quantity
      </h2>

      <div className="mt-8 flex flex-1 flex-col justify-center">
        <motion.p
          key={billing.quantity ?? "null"}
          initial={{ opacity: 0.4, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-extrabold tracking-tight text-[#1C1333]"
          style={{ fontSize: 32, lineHeight: 1 }}
        >
          {billing.quantity ?? "—"}
        </motion.p>
        <p className="mt-2 text-[13px] text-[#8E88A3]">
          Active Vercel seats (Stripe Projects)
        </p>
        {pendingLabel ? (
          <p className="mt-3 text-[13px] font-medium text-[#F79009]">
            {pendingLabel} — agent pipeline running
          </p>
        ) : null}

        <div className="mt-6 min-h-[28px]">
          <AnimatePresence mode="wait">
            {flashMsg || billing.prorationMessage ? (
              <motion.p
                key={flashMsg || billing.prorationMessage || "msg"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-[14px] font-medium text-[#4A22C9]"
              >
                {flashMsg || billing.prorationMessage}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#1C1333]/[0.06] pt-5">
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
        <p className="text-[12px] text-[#8E88A3]">
          Updated {formatTime(billing.lastUpdated)}
        </p>
      </div>
    </section>
  );
}
