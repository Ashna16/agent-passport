import { NextResponse } from "next/server";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import {
  applyBillingQuantityUpdate,
  getBillingState,
} from "@/lib/billing-state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live Stripe subscription quantity for the left billing panel. */
export async function GET() {
  if (!isStripeConfigured() || !process.env.STRIPE_DEMO_SUBSCRIPTION_ID) {
    return NextResponse.json({
      ...getBillingState(),
      mode: "unconfigured",
    });
  }

  try {
    const stripe = getStripe();
    const subId = process.env.STRIPE_DEMO_SUBSCRIPTION_ID;
    const sub = await stripe.subscriptions.retrieve(subId);
    const quantity = sub.items.data[0]?.quantity ?? 1;
    const billing = applyBillingQuantityUpdate({
      quantity,
      previousQuantity: getBillingState().quantity,
      prorationMessage: getBillingState().prorationMessage,
      subscriptionId: subId,
      source: "stripe.poll",
      silent: true,
      status: "idle",
    });
    return NextResponse.json({ ...billing, mode: "live" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe error";
    return NextResponse.json(
      { ...getBillingState(), mode: "error", error: message },
      { status: 502 }
    );
  }
}
