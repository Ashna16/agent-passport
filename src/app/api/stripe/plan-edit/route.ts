import { NextResponse } from "next/server";
import { getAuth0, isAuth0Configured } from "@/lib/auth0";
import { publishEvent } from "@/lib/event-bus";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import {
  applyBillingQuantityUpdate,
  getBillingState,
  markBillingProcessing,
} from "@/lib/billing-state";

export const runtime = "nodejs";

const LOGIN_URL = "/auth/login?returnTo=/billing/edit";

type PlanEditBody = {
  delta?: 1 | -1;
};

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
          error: "Auth0 login required before Stripe plan edits",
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

/** Session probe for the billing edit UI. */
export async function GET() {
  let billing = getBillingState();
  if (isStripeConfigured() && process.env.STRIPE_DEMO_SUBSCRIPTION_ID) {
    try {
      const stripe = getStripe();
      const sub = await stripe.subscriptions.retrieve(
        process.env.STRIPE_DEMO_SUBSCRIPTION_ID
      );
      const quantity = sub.items.data[0]?.quantity ?? 1;
      billing = applyBillingQuantityUpdate({
        quantity,
        previousQuantity: billing.quantity,
        prorationMessage: billing.prorationMessage,
        subscriptionId: process.env.STRIPE_DEMO_SUBSCRIPTION_ID,
        silent: true,
        status: "idle",
      });
    } catch {
      // keep in-memory snapshot
    }
  }

  if (!isAuth0Configured()) {
    return NextResponse.json({
      authenticated: false,
      auth0Configured: false,
      loginUrl: LOGIN_URL,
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
    billing,
  });
}

/**
 * Agent Stripe plan edit — requires Auth0 Universal Login session.
 * Emits pipeline.auth0.verified + pipeline.stripe.updated for the demo stages.
 */
export async function POST(request: Request) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;

  const body = (await request.json().catch(() => ({}))) as PlanEditBody;
  const delta = body.delta === -1 ? -1 : 1;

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
      action: "plan_edit",
    },
  });

  if (!isStripeConfigured() || !process.env.STRIPE_DEMO_SUBSCRIPTION_ID) {
    publishEvent({
      source: "stripe",
      type: "pipeline.stripe.updated",
      summary: "Stripe — plan edit dry-run (keys missing)",
      payload: { mode: "dry-run", delta },
    });
    return NextResponse.json({
      ok: true,
      mode: "dry-run",
      delta,
      user: gate.user,
    });
  }

  try {
    const stripe = getStripe();
    const subId = process.env.STRIPE_DEMO_SUBSCRIPTION_ID;
    const sub = await stripe.subscriptions.retrieve(subId);
    const item = sub.items.data[0];
    if (!item) throw new Error("No subscription item");

    const previous = item.quantity ?? 1;
    const nextQty = Math.max(1, previous + delta);
    await stripe.subscriptions.update(subId, {
      items: [{ id: item.id, quantity: nextQty }],
      proration_behavior: "create_prorations",
      metadata: {
        agent_passport: "true",
        source: "auth0_gated_plan_edit",
        actor: gate.user.sub ?? "",
      },
    });

    const prorationMessage =
      delta < 0 ? "− prorated refund applied" : "+ seat provisioned";

    applyBillingQuantityUpdate({
      quantity: nextQty,
      previousQuantity: previous,
      prorationMessage,
      subscriptionId: subId,
      source: "auth0_gated_plan_edit",
    });

    publishEvent({
      source: "stripe",
      type: "customer.subscription.updated",
      summary: `Stripe quantity ${previous} → ${nextQty}`,
      payload: { previous, quantity: nextQty, delta, actor: gate.user },
    });

    publishEvent({
      source: "stripe",
      type: "pipeline.stripe.updated",
      summary: `Stripe — subscription updated · qty ${nextQty}`,
      payload: {
        mode: "live",
        previous,
        quantity: nextQty,
        delta,
        prorationMessage,
        actor: gate.user,
      },
    });

    return NextResponse.json({
      ok: true,
      mode: "live",
      previous,
      quantity: nextQty,
      delta,
      prorationMessage,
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
