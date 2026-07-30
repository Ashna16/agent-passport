import { NextResponse } from "next/server";
import { isAuth0Configured } from "@/lib/auth0";
import { isAuth0ManagementConfigured } from "@/lib/auth0-management";
import { isStripeConfigured } from "@/lib/stripe";
import {
  isWorkOSConfigured,
  isWorkOSWebhookConfigured,
} from "@/lib/workos";
import { isSchematicConfigured } from "@/lib/schematic";

export async function GET() {
  return NextResponse.json({
    auth0Login: isAuth0Configured(),
    auth0Management: isAuth0ManagementConfigured(),
    auth0LogStream: Boolean(process.env.AUTH0_LOG_STREAM_TOKEN),
    stripe: isStripeConfigured(),
    stripeSubscription: Boolean(process.env.STRIPE_DEMO_SUBSCRIPTION_ID),
    webhookSecret: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    workos: isWorkOSConfigured(),
    workosWebhook: isWorkOSWebhookConfigured(),
    schematic: isSchematicConfigured(),
  });
}
