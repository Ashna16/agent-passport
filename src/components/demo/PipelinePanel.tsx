"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Users, ShieldCheck, CreditCard, ArrowDown } from "lucide-react";
import type { PassportEvent } from "@/lib/event-bus";
import { TeamDirectoryControls } from "./TeamDirectoryControls";

type StageId = "workos" | "auth0" | "stripe";

type PendingAction = {
  id?: string;
  kind: "hire" | "fire";
  delta: 1 | -1;
  name: string;
  summary: string;
  monthlyImpact?: number;
};

type SessionPayload = {
  authenticated: boolean;
  loginUrl?: string;
  pending: PendingAction | null;
  user?: { email?: string; name?: string } | null;
};

const STAGES: Array<{
  id: StageId;
  title: string;
  color: string;
  soft: string;
  Icon: typeof Users;
}> = [
  {
    id: "workos",
    title: "WorkOS — employee count changed",
    color: "#3B5AE0",
    soft: "rgba(59, 90, 224, 0.14)",
    Icon: Users,
  },
  {
    id: "auth0",
    title: "Auth0 — verifying agent scope",
    color: "#4A22C9",
    soft: "rgba(74, 34, 201, 0.14)",
    Icon: ShieldCheck,
  },
  {
    id: "stripe",
    title: "Stripe — Vercel",
    color: "#12B76A",
    soft: "rgba(18, 183, 106, 0.14)",
    Icon: CreditCard,
  },
];

const AUTO_LOGIN = `/auth/login?returnTo=${encodeURIComponent("/?autoApprove=1")}&prompt=login`;

export function PipelinePanel() {
  const [active, setActive] = useState<StageId | null>(null);
  const [busy, setBusy] = useState(false);
  const [approving, setApproving] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Partial<Record<StageId, boolean>>>(
    {}
  );
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runIdRef = useRef<string | null>(null);
  const approvingRef = useRef(false);
  const authRef = useRef(false);
  /** Ignore SSE replay buffer so page load doesn't auto-redirect. */
  const liveReadyRef = useRef(false);

  const refreshSession = useCallback(async () => {
    const res = await fetch("/api/stripe/figma-seat");
    const data = (await res.json()) as SessionPayload;
    const authed = Boolean(data.authenticated);
    authRef.current = authed;
    setPending(data.pending);
    return data;
  }, []);

  const highlight = useCallback((id: StageId, markDone = true) => {
    setActive(id);
    if (markDone) {
      setCompleted((prev) => ({ ...prev, [id]: true }));
    }
  }, []);

  const openStripeAction = useCallback(async () => {
    if (approvingRef.current) return;
    approvingRef.current = true;
    setApproving(true);
    setError(null);
    highlight("stripe");
    setStatusLine("Opening Stripe…");
    try {
      const res = await fetch("/api/stripe/figma-seat", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        loginUrl?: string;
        checkoutUrl?: string | null;
        planUrl?: string | null;
      };
      if (res.status === 401) {
        window.location.href = data.loginUrl || AUTO_LOGIN;
        return;
      }
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not complete Stripe seat action");
        setStatusLine(null);
        return;
      }
      setCompleted((prev) => ({ ...prev, stripe: true }));
      if (data.checkoutUrl) {
        setStatusLine("Opening Vercel Members (add seat)…");
        window.location.href = data.checkoutUrl;
        return;
      }
      if (data.planUrl) {
        setStatusLine("Opening Vercel Members (remove seat)…");
        window.location.href = data.planUrl;
        return;
      }
      setStatusLine("Vercel seat updated");
      await refreshSession();
    } finally {
      approvingRef.current = false;
      setApproving(false);
    }
  }, [highlight, refreshSession]);

  const runAutoPipeline = useCallback(
    async (action: PendingAction) => {
      const key = action.id || `${action.kind}:${action.name}:${action.summary}`;
      if (!key || runIdRef.current === key) return;
      runIdRef.current = key;

      setCompleted({});
      setError(null);

      // 1 — WorkOS
      highlight("workos");
      setStatusLine("WorkOS directory updated");
      await sleep(800);

      // 2 — Auth0 Universal Login (always — demo beat)
      highlight("auth0");
      setStatusLine("Auth0 — sign in to authorize the agent…");
      await sleep(700);
      try {
        sessionStorage.removeItem("ap_auto_approve_done");
        sessionStorage.setItem("ap_resume_pending", key);
      } catch {
        // ignore
      }
      window.location.href = AUTO_LOGIN;
    },
    [highlight]
  );

  useEffect(() => {
    void refreshSession();
    const t = window.setTimeout(() => {
      liveReadyRef.current = true;
    }, 500);
    return () => window.clearTimeout(t);
  }, [refreshSession]);

  // After Auth0 login → Stripe (step 3)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoApprove") !== "1") return;
    if (sessionStorage.getItem("ap_auto_approve_done") === "1") {
      window.history.replaceState({}, "", "/");
      return;
    }

    (async () => {
      sessionStorage.setItem("ap_auto_approve_done", "1");
      const data = await refreshSession();
      window.history.replaceState({}, "", "/");
      if (!data.pending) return;

      highlight("workos");
      setCompleted({ workos: true });
      highlight("auth0");
      setCompleted({ workos: true, auth0: true });
      setStatusLine("Auth0 agent verified — opening Stripe…");
      await sleep(600);
      await openStripeAction();
    })();
  }, [refreshSession, highlight, openStripeAction]);

  useEffect(() => {
    const es = new EventSource("/api/events/stream");

    es.onmessage = (ev) => {
      try {
        const event = JSON.parse(ev.data) as PassportEvent;

        if (event.type === "pipeline.pending.cleared") {
          setPending(null);
          return;
        }

        // During replay window: update pending label only — never auto-redirect
        if (!liveReadyRef.current) {
          if (event.type === "pipeline.pending.figma_seat") {
            setPending(event.payload as PendingAction);
          }
          return;
        }

        if (event.type === "pipeline.workos.received") {
          highlight("workos");
        }
        if (event.type === "pipeline.auth0.verified") {
          highlight("auth0");
        }
        if (event.type === "pipeline.stripe.updated") {
          highlight("stripe");
        }

        if (event.type === "pipeline.pending.figma_seat") {
          const payload = event.payload as PendingAction;
          setPending(payload);
          void (async () => {
            const data = await refreshSession();
            await runAutoPipeline(data.pending || payload);
          })();
        }
      } catch {
        // ignore
      }
    };

    return () => {
      es.close();
    };
  }, [refreshSession, highlight, runAutoPipeline]);

  async function simulateLeft() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await fetch("/api/demo/workos-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "deactivate",
          userId: "usr_jordan",
          name: "Jordan Lee",
          email: "jordan@notion.so",
          department: "Engineering",
        }),
      });
    } finally {
      setBusy(false);
    }
  }

  const pendingLabel = pending
    ? pending.kind === "hire"
      ? `Pending +1 Vercel seat · ${pending.name}`
      : `Pending −1 Vercel seat · ${pending.name}`
    : null;

  return (
    <section className="ap-glass flex h-full min-h-[420px] flex-col p-7 sm:p-8">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
        Event pipeline
      </p>
      <h2 className="mt-2 text-[22px] font-bold tracking-snug text-[#1C1333]">
        WorkOS → Auth0 → Stripe
      </h2>

      <TeamDirectoryControls />

      {pendingLabel ? (
        <p className="mt-3 rounded-xl bg-[#4A22C9]/[0.08] px-3 py-2 text-[13px] font-medium text-[#4A22C9]">
          {pendingLabel}
        </p>
      ) : null}
      {statusLine ? (
        <p className="mt-2 text-[12px] font-medium text-[#5C5670]">{statusLine}</p>
      ) : null}

      <div className="mt-6 flex flex-1 flex-col justify-center gap-0">
        {STAGES.map((stage, index) => {
          const isActive = active === stage.id;
          const done = completed[stage.id];
          return (
            <div key={stage.id} className="flex flex-col items-stretch">
              <motion.div
                animate={{
                  borderColor: isActive ? stage.color : "rgba(28, 19, 51, 0.1)",
                  backgroundColor: isActive ? stage.soft : "#FFFFFF",
                  boxShadow: isActive
                    ? `0 0 0 1px ${stage.color}33, 0 10px 28px ${stage.color}22`
                    : "0 0 0 0 transparent",
                }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-3 rounded-[20px] border-2 px-4 py-4"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: isActive || done ? stage.soft : "#F4F0F8",
                    color: stage.color,
                  }}
                >
                  <stage.Icon size={18} strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#1C1333]">
                    {stage.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#8E88A3]">
                    {isActive
                      ? stage.id === "stripe" && approving
                        ? "Opening Stripe…"
                        : "Receiving…"
                      : done
                        ? "Complete"
                        : "Waiting for event"}
                  </p>
                </div>
              </motion.div>

              {index < STAGES.length - 1 ? (
                <div className="flex justify-center py-2 text-[#C5C0D4]">
                  <ArrowDown size={18} strokeWidth={2} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-8 border-t border-[#1C1333]/[0.08] pt-5">
        {error ? (
          <p className="mb-2 text-[12px] font-medium text-[#D92D20]">{error}</p>
        ) : null}
        <p className="text-[12px] text-[#5C5670]">
          {approving
            ? "Agent is opening Stripe…"
              : "Add/remove a teammate → WorkOS → Auth0 login → real Vercel page."}
        </p>

        <div className="mt-5 border-t border-dashed border-[#1C1333]/[0.1] pt-4">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#8E88A3]">
            Dev fallback
          </p>
          <button
            type="button"
            onClick={simulateLeft}
            disabled={busy}
            className="rounded-lg border border-[#1C1333]/[0.12] bg-[#FAF8FC] px-3 py-1.5 text-[12px] font-medium text-[#5C5670] transition hover:bg-[#F0EEF5] disabled:opacity-50"
          >
            {busy ? "Running…" : "Simulate employee left"}
          </button>
        </div>
      </div>
    </section>
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
