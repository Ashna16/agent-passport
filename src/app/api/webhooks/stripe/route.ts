import { NextResponse } from "next/server";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { publishEvent } from "@/lib/event-bus";
import { applyBillingQuantityUpdate } from "@/lib/billing-state";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "STRIPE_SECRET_KEY not configured" },
      { status: 503 }
    );
  }

  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  let event;
  try {
    if (secret && signature) {
      event = stripe.webhooks.constructEvent(rawBody, signature, secret);
    } else {
      event = JSON.parse(rawBody);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  publishEvent({
    source: "stripe",
    type: event.type,
    summary: `Stripe webhook · ${event.type}`,
    payload: {
      id: event.id,
      type: event.type,
      data: event.data?.object ?? event.data,
    },
  });

  if (
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.created"
  ) {
    const obj = event.data?.object as {
      id?: string;
      items?: { data?: Array<{ quantity?: number }> };
    };
    const quantity = obj?.items?.data?.[0]?.quantity;
    if (typeof quantity === "number") {
      applyBillingQuantityUpdate({
        quantity,
        subscriptionId: obj.id ?? process.env.STRIPE_DEMO_SUBSCRIPTION_ID,
        source: "stripe.webhook",
        prorationMessage: null,
      });
    }
  }

  return NextResponse.json({ received: true });
}
