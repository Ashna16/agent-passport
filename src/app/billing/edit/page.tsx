"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type SessionPayload = {
  authenticated: boolean;
  auth0Configured?: boolean;
  loginUrl?: string;
  user?: { sub?: string; email?: string; name?: string } | null;
  billing?: { quantity?: number | null };
  error?: string;
};

type EditResult = {
  ok?: boolean;
  mode?: string;
  previous?: number;
  quantity?: number;
  delta?: number;
  prorationMessage?: string;
  error?: string;
  loginUrl?: string;
};

/**
 * Return target after Auth0 Universal Login.
 * Agent must be authenticated before Stripe plan edits.
 */
export default function BillingEditPage() {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<EditResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    const res = await fetch("/api/stripe/plan-edit");
    const data = (await res.json()) as SessionPayload;
    setSession(data);
    if (!data.authenticated && data.loginUrl) {
      window.location.href = data.loginUrl;
    }
    return data;
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  async function applyDelta(delta: 1 | -1) {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/stripe/plan-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      });
      const data = (await res.json()) as EditResult;
      if (res.status === 401 && data.loginUrl) {
        window.location.href = data.loginUrl;
        return;
      }
      if (!res.ok || data.ok === false) {
        setError(data.error || "Plan edit failed");
        return;
      }
      setResult(data);
      await loadSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <main className="pb-8 pt-6 animate-fade-up">
        <div className="ap-glass mx-auto max-w-lg p-8 text-center text-[14px] text-[#5C5670]">
          Checking Auth0 session…
        </div>
      </main>
    );
  }

  if (!session.authenticated) {
    return (
      <main className="pb-8 pt-6 animate-fade-up">
        <div className="ap-glass mx-auto max-w-lg p-8 text-center">
          <p className="text-[14px] text-[#5C5670]">
            Redirecting to Auth0 login…
          </p>
          <a
            href={session.loginUrl || "/auth/login?returnTo=/billing/edit"}
            className="mt-4 inline-flex text-[13px] font-semibold text-[#4A22C9] underline"
          >
            Continue to login
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="pb-8 pt-4 animate-fade-up">
      <div className="mb-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
          Agent · Stripe plan
        </p>
        <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-white sm:text-[32px]">
          Edit subscription
        </h1>
        <p className="mt-1 max-w-xl text-[14px] text-white/85">
          Auth0 login required before Stripe plan changes. Signed in as{" "}
          <span className="font-semibold text-white">
            {session.user?.email || session.user?.name || session.user?.sub}
          </span>
          .
        </p>
      </div>

      <section className="ap-glass mx-auto max-w-lg p-7 sm:p-8">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
          Live subscription
        </p>
        <p className="mt-3 text-[32px] font-extrabold tracking-tight text-[#1C1333]">
          {session.billing?.quantity ?? "—"}
          <span className="ml-2 text-[14px] font-medium text-[#8E88A3]">
            seats
          </span>
        </p>

        <p className="mt-4 text-[13px] leading-5 text-[#5C5670]">
          Apply a seat change to the demo Stripe subscription. This is the
          gated agent path — Universal Login must succeed first.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyDelta(1)}
            className="inline-flex h-11 items-center rounded-full bg-[#4A22C9] px-5 text-[13px] font-semibold text-white transition hover:bg-[#3A1AA8] disabled:opacity-50"
          >
            {busy ? "Updating…" : "Add seat (+1)"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void applyDelta(-1)}
            className="inline-flex h-11 items-center rounded-full bg-[#1C1333] px-5 text-[13px] font-semibold text-white transition hover:bg-[#4A22C9] disabled:opacity-50"
          >
            {busy ? "Updating…" : "Remove seat (−1)"}
          </button>
        </div>

        {error ? (
          <p className="mt-4 text-[13px] font-medium text-[#B42318]">{error}</p>
        ) : null}

        {result?.ok ? (
          <p className="mt-4 text-[13px] font-medium text-[#027A48]">
            Updated {result.previous} → {result.quantity}
            {result.prorationMessage ? ` · ${result.prorationMessage}` : ""}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-4 border-t border-[#1C1333]/[0.08] pt-5 text-[13px]">
          <Link href="/" className="font-semibold text-[#4A22C9] hover:underline">
            ← Back to Demo
          </Link>
          <a
            href="/auth/logout?returnTo=/"
            className="text-[#8E88A3] hover:text-[#5C5670]"
          >
            Log out
          </a>
        </div>
      </section>
    </main>
  );
}
