import { NextResponse } from "next/server";
import { getAuth0, isAuth0Configured } from "@/lib/auth0";
import { publishEvent } from "@/lib/event-bus";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import {
  applyBillingQuantityUpdate,
  getBillingState,
  markBillingProcessing,
} from "@/lib/billing-state";
import {
  clearPendingAction,
  getPendingAction,
} from "@/lib/pending-action";
import { applySeatMapMutation } from "@/lib/seat-map-server";

export const runtime = "nodejs";

const LOGIN_URL = `/auth/login?returnTo=${encodeURIComponent("/?autoApprove=1")}&prompt=login`;

function appBaseUrl() {
  return process.env.APP_BASE_URL || "http://localhost:3000";
}

/** Real Vercel team seat URLs (Stripe Projects provider) — add/remove headcount. */
const VERCEL_BUY_URL =
  process.env.VERCEL_BUY_URL ||
  "https://vercel.com/ashnaparekh1998-9116-stripe/~/settings/members";
const VERCEL_MANAGE_URL =
  process.env.VERCEL_MANAGE_URL ||
  "https://vercel.com/ashnaparekh1998-9116-stripe/~/settings/members";


async function requireSession() {
  if (!isAuth0Configured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          authenticated: false,
          error: "Auth0 is not configured",
          loginUrl: LOGIN_URL,
        },
        { status: 503 }
      ),
    };
  }

  const session = await getAuth0().getSession();
  if (!session?.user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          authenticated: false,
          loginUrl: LOGIN_URL,
          error: "Auth0 login required before Stripe Figma seat actions",
          pending: getPendingAction(),
        },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true as const,
    user: {
      sub: session.user.sub as string | undefined,
      email: session.user.email as string | undefined,
      name: session.user.name as string | undefined,
    },
  };
}

async function adjustSubscriptionQuantity(
  delta: number,
  actorSub?: string,
  opts?: { nextCycle?: boolean }
) {
  const stripe = getStripe();
  const subId = process.env.STRIPE_DEMO_SUBSCRIPTION_ID!;
  const sub = await stripe.subscriptions.retrieve(subId);
  const item = sub.items.data[0];
  if (!item) throw new Error("No subscription item");
  const previous = item.quantity ?? 1;
  const nextQty = Math.max(1, previous + delta);
  await stripe.subscriptions.update(subId, {
    items: [{ id: item.id, quantity: nextQty }],
    // none = change applies without mid-cycle credit (demo: "next cycle")
    proration_behavior: opts?.nextCycle ? "none" : "create_prorations",
    metadata: {
      agent_passport: "true",
      source: "auth0_figma_seat",
      actor: actorSub ?? "",
      next_cycle: opts?.nextCycle ? "true" : "false",
    },
  });
  return { previous, nextQty, subId };
}

/** Pending action + Auth0 session for Demo UI. */
export async function GET() {
  const pending = getPendingAction();
  const billing = getBillingState();

  if (!isAuth0Configured()) {
    return NextResponse.json({
      authenticated: false,
      auth0Configured: false,
      loginUrl: LOGIN_URL,
      pending,
      billing,
    });
  }

  const session = await getAuth0().getSession();
  const user = session?.user
    ? {
        sub: session.user.sub,
        email: session.user.email,
        name: session.user.name,
      }
    : null;

  return NextResponse.json({
    authenticated: Boolean(user),
    auth0Configured: true,
    user,
    loginUrl: LOGIN_URL,
    pending,
    billing,
  });
}

/**
 * After Auth0 Universal Login: approve pending WorkOS action.
 * Hire → Stripe Checkout. Fire → open Figma plan editor (confirm remove).
 * Fire confirm: POST { confirmRemove: true }
 */
export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;

  const body = (await request.json().catch(() => ({}))) as {
    confirmRemove?: boolean;
  };

  const pending = getPendingAction();
  if (!pending) {
    return NextResponse.json(
      { ok: false, error: "No pending Figma seat action from WorkOS" },
      { status: 400 }
    );
  }

  markBillingProcessing();

  publishEvent({
    source: "auth0",
    type: "pipeline.auth0.verified",
    summary: `Auth0 — agent identity verified · ${gate.user.email || gate.user.name || gate.user.sub}`,
    payload: {
      mode: "live",
      decision: "approved",
      source: "universal_login",
      user: gate.user,
      action: pending.kind,
      pendingId: pending.id,
    },
  });

  if (!isStripeConfigured() || !process.env.STRIPE_DEMO_SUBSCRIPTION_ID) {
    clearPendingAction("dry-run");
    publishEvent({
      source: "stripe",
      type: "pipeline.stripe.updated",
      summary: "Stripe — Figma seat dry-run (keys missing)",
      payload: { mode: "dry-run", pending },
    });
    return NextResponse.json({
      ok: true,
      mode: "dry-run",
      pending,
      user: gate.user,
    });
  }

  try {
    if (pending.kind === "hire") {
      // Real Vercel Members page — invite = add headcount seat
      const { previous, nextQty, subId } = await adjustSubscriptionQuantity(
        1,
        gate.user.sub
      );
      applyBillingQuantityUpdate({
        quantity: nextQty,
        previousQuantity: previous,
        prorationMessage: "+ Vercel seat — opening real Vercel Members (invite)",
        subscriptionId: subId,
        source: "auth0_vercel_hire",
      });

      applySeatMapMutation({
        type: "activate",
        userId: pending.userId,
        email: pending.email,
        name: pending.name,
        department: pending.department,
      });

      publishEvent({
        source: "stripe",
        type: "pipeline.stripe.updated",
        summary: `Vercel — open real Members (add seat) · qty ${nextQty}`,
        payload: {
          mode: "provider_url",
          checkoutUrl: VERCEL_BUY_URL,
          previous,
          quantity: nextQty,
          pending,
          actor: gate.user,
        },
      });

      clearPendingAction("approved_hire_vercel");

      return NextResponse.json({
        ok: true,
        mode: "provider_url",
        checkoutUrl: VERCEL_BUY_URL,
        previous,
        quantity: nextQty,
        pending,
        user: gate.user,
      });
    }

    // fire — real Vercel Members page (remove teammate / seat)
    if (!body.confirmRemove) {
      const { previous, nextQty, subId } = await adjustSubscriptionQuantity(
        -1,
        gate.user.sub,
        { nextCycle: true }
      );
      const prorationMessage = `Next cycle: ${nextQty} Vercel seats (was ${previous})`;

      applyBillingQuantityUpdate({
        quantity: nextQty,
        previousQuantity: previous,
        prorationMessage,
        subscriptionId: subId,
        source: "auth0_vercel_fire",
      });

      applySeatMapMutation({
        type: "deactivate",
        userId: pending.userId,
        email: pending.email,
        name: pending.name,
        department: pending.department,
        monthlySavings: pending.monthlyImpact,
        entitlements: pending.entitlements.map((e) => e.key),
      });

      publishEvent({
        source: "stripe",
        type: "pipeline.stripe.updated",
        summary: `Vercel — open real Members (remove seat) · qty ${nextQty}`,
        payload: {
          mode: "provider_url",
          planUrl: VERCEL_MANAGE_URL,
          previous,
          quantity: nextQty,
          prorationMessage,
          pending,
          actor: gate.user,
        },
      });

      clearPendingAction("approved_fire_vercel");

      return NextResponse.json({
        ok: true,
        mode: "provider_url",
        planUrl: VERCEL_MANAGE_URL,
        previous,
        quantity: nextQty,
        prorationMessage,
        pending,
        user: gate.user,
      });
    }

    // Legacy confirmRemove path (unused when opening real provider URL)
    const { previous, nextQty, subId } = await adjustSubscriptionQuantity(
      -1,
      gate.user.sub,
      { nextCycle: true }
    );
    const prorationMessage = `Next cycle: ${nextQty} Vercel seats (was ${previous})`;

    applyBillingQuantityUpdate({
      quantity: nextQty,
      previousQuantity: previous,
      prorationMessage,
      subscriptionId: subId,
      source: "auth0_vercel_fire",
    });

    applySeatMapMutation({
      type: "deactivate",
      userId: pending.userId,
      email: pending.email,
      name: pending.name,
      department: pending.department,
      monthlySavings: pending.monthlyImpact,
      entitlements: pending.entitlements.map((e) => e.key),
    });

    publishEvent({
      source: "stripe",
      type: "pipeline.stripe.updated",
      summary: `Vercel seats next cycle · ${nextQty}`,
      payload: {
        mode: "live",
        previous,
        quantity: nextQty,
        delta: -1,
        prorationMessage,
        pending,
        actor: gate.user,
      },
    });

    clearPendingAction("approved_fire");

    return NextResponse.json({
      ok: true,
      mode: "live",
      previous,
      quantity: nextQty,
      delta: -1,
      prorationMessage,
      pending,
      user: gate.user,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe error";
    publishEvent({
      source: "system",
      type: "stripe.error",
      summary: message,
      payload: { error: message },
    });
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
