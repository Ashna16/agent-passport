import { NextResponse } from "next/server";
import {
  getWorkOS,
  isWorkOSConfigured,
  isWorkOSWebhookConfigured,
} from "@/lib/workos";
import {
  processWorkOSDirectoryEvent,
  type WorkOSWebhookBody,
} from "@/lib/workos-pipeline";

export const runtime = "nodejs";

/**
 * WorkOS Directory Sync webhooks (real events).
 * Event types: dsync.user.created | dsync.user.updated | dsync.user.deleted
 *
 * Signature verification uses WORKOS_WEBHOOK_SECRET when present.
 * Until the secret is set, unsigned JSON is accepted for local fixture testing.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("workos-signature") ||
    request.headers.get("WorkOS-Signature");

  let payload: WorkOSWebhookBody;

  try {
    if (isWorkOSWebhookConfigured()) {
      if (!signature) {
        return NextResponse.json(
          { error: "Missing WorkOS-Signature header" },
          { status: 400 }
        );
      }
      if (!isWorkOSConfigured()) {
        return NextResponse.json(
          { error: "WORKOS_API_KEY not configured" },
          { status: 503 }
        );
      }

      const workos = getWorkOS();
      // Prefer raw string payload for signature verification
      payload = (await workos.webhooks.constructEvent({
        payload: rawBody,
        sigHeader: signature,
        secret: process.env.WORKOS_WEBHOOK_SECRET!,
      })) as WorkOSWebhookBody;
    } else {
      // Local/dev: allow unsigned payloads until WORKOS_WEBHOOK_SECRET is set
      payload = JSON.parse(rawBody) as WorkOSWebhookBody;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid WorkOS webhook";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const result = await processWorkOSDirectoryEvent(payload);
  return NextResponse.json(result);
}

/** Health probe for ngrok / WorkOS dashboard connectivity checks. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/workos",
    signatureRequired: isWorkOSWebhookConfigured(),
    workosConfigured: isWorkOSConfigured(),
  });
}
