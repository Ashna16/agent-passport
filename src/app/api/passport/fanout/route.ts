import { NextResponse } from "next/server";
import { publishEvent } from "@/lib/event-bus";
import { getStripe, isStripeConfigured } from "@/lib/stripe";

export const runtime = "nodejs";

type FanoutBody = {
  quitCount?: number;
  hireCount?: number;
  /** Absolute seat quantity — preferred for demo seat manager */
  targetQuantity?: number;
  scenario?: "offboard" | "onboard" | "provision" | "rogue";
  providers?: string[];
};

/**
 * Auth0 → Passport policy fan-out → Stripe quantity / meter updates.
 * Demo endpoint: simulates HR events and adjusts the demo subscription.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as FanoutBody;
  const quitCount = body.quitCount ?? 0;
  const hireCount = body.hireCount ?? 0;
  const net = hireCount - quitCount;
  const scenario = body.scenario ?? (net < 0 ? "offboard" : "onboard");
  const targets = body.providers ?? [
    "auth0",
    "vercel",
    "elevenlabs",
    "openrouter",
    "neon",
  ];

  publishEvent({
    source: "auth0",
    type: "organization.members.changed",
    summary:
      scenario === "offboard"
        ? `Auth0 org · user.deactivated ×${quitCount || 2}`
        : `Auth0 org · user.created ×${hireCount || 1}`,
    payload: { quitCount, hireCount, net, org: "Acme Corp", scenario },
  });

  publishEvent({
    source: "passport",
    type: "policy.fanout.started",
    summary: `Seat optimization · scenario=${scenario}`,
    payload: { targets, net, scenario, targetQuantity: body.targetQuantity },
  });

  const results: Record<string, unknown> = { scenario };

  if (isStripeConfigured() && process.env.STRIPE_DEMO_SUBSCRIPTION_ID) {
    try {
      const stripe = getStripe();
      const subId = process.env.STRIPE_DEMO_SUBSCRIPTION_ID;
      const sub = await stripe.subscriptions.retrieve(subId);
      const item = sub.items.data[0];
      if (!item) {
        throw new Error("Subscription has no items");
      }

      const previous = item.quantity ?? 1;
      const nextQty =
        typeof body.targetQuantity === "number"
          ? Math.max(1, body.targetQuantity)
          : Math.max(1, previous + net);

      const updated = await stripe.subscriptions.update(subId, {
        items: [{ id: item.id, quantity: nextQty }],
        proration_behavior: "create_prorations",
        metadata: {
          agent_passport: "true",
          scenario,
          net_delta: String(nextQty - previous),
          providers: targets.join(","),
        },
      });

      results.stripe = {
        subscriptionId: updated.id,
        quantity: nextQty,
        previous,
        creditHint:
          nextQty < previous
            ? `$${(previous - nextQty) * 20}.00 pro-rated credit queued`
            : null,
      };

      publishEvent({
        source: "stripe",
        type: "customer.subscription.updated",
        summary: `Subscription quantity ${previous} → ${nextQty}`,
        payload: results.stripe as Record<string, unknown>,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Stripe update failed";
      results.stripeError = message;
      publishEvent({
        source: "system",
        type: "stripe.error",
        summary: message,
        payload: { error: message },
      });
    }
  } else {
    results.mode = "dry-run";
    const dryStripe = {
      quantity: body.targetQuantity ?? Math.max(1, 10 + net),
      previous: 10,
      mode: "dry-run" as const,
    };
    results.stripe = dryStripe;
    publishEvent({
      source: "stripe",
      type: "subscriptions.update.dry-run",
      summary: `Dry-run quantity → ${dryStripe.quantity} (set STRIPE_* to go live)`,
      payload: dryStripe,
    });
  }

  publishEvent({
    source: "passport",
    type: "policy.fanout.completed",
    summary: "Fan-out complete — waiting for Stripe CLI webhooks",
    payload: results,
  });

  return NextResponse.json({ ok: true, net, results });
}
