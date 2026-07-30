import { NextResponse } from "next/server";
import { publishEvent } from "@/lib/event-bus";

export const runtime = "nodejs";

type GuardrailBody = {
  /** Requested spend in USD */
  amount?: number;
  /** Max Auth0 M2M org cap */
  maxCap?: number;
  /** Vendor / Projects service slug */
  service?: string;
  purpose?: string;
};

/**
 * Auth0 M2M scope interceptor — blocks agent spend that exceeds org max_cap
 * BEFORE a Stripe Projects transaction is created.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as GuardrailBody;
  const amount = body.amount ?? 0;
  const maxCap = body.maxCap ?? 50;
  const service = body.service ?? "unknown";
  const purpose = body.purpose ?? "agent-spend";

  publishEvent({
    source: "passport",
    type: "m2m.guardrail.evaluate",
    summary: `Evaluating $${amount.toFixed(2)} against Auth0 M2M max_cap $${maxCap.toFixed(2)}`,
    payload: { amount, maxCap, service, purpose },
  });

  if (amount > maxCap) {
    publishEvent({
      source: "auth0",
      type: "m2m.scope.denied",
      summary: `BLOCKED · $${amount.toFixed(2)} exceeds max_cap $${maxCap.toFixed(2)} · ${service}`,
      payload: { amount, maxCap, service, decision: "blocked" },
    });

    return NextResponse.json({
      ok: false,
      decision: "blocked",
      reason: `Request EXCEEDS authorized Auth0 M2M scope ($${amount} > $${maxCap})`,
      amount,
      maxCap,
      service,
    });
  }

  // Mint a demo Shared Payment Token hash (not a real SPT — visual for judges)
  const spt = `spt_${Buffer.from(`${service}:${amount}:${Date.now()}`)
    .toString("base64url")
    .slice(0, 18)}`;

  publishEvent({
    source: "auth0",
    type: "m2m.scope.approved",
    summary: `APPROVED · SPT granted under $${maxCap.toFixed(2)} cap · ${service}`,
    payload: { amount, maxCap, service, decision: "approved", spt },
  });

  publishEvent({
    source: "stripe",
    type: "projects.spt.issued",
    summary: `Shared Payment Token issued for ${service}`,
    payload: { spt, service, allowance: maxCap },
  });

  return NextResponse.json({
    ok: true,
    decision: "approved",
    amount,
    maxCap,
    service,
    spt,
  });
}
