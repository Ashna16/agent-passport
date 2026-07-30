import { NextResponse } from "next/server";
import { WorkOS } from "@workos-inc/node";

export const runtime = "nodejs";

async function createPortalLink() {
  const apiKey = process.env.WORKOS_API_KEY;
  const organization = process.env.WORKOS_ORG_ID;
  const returnUrl = process.env.APP_BASE_URL || "http://localhost:3000";

  if (!apiKey) {
    return { error: "WORKOS_API_KEY is not configured", status: 503 as const };
  }
  if (!organization) {
    return { error: "WORKOS_ORG_ID is not configured", status: 503 as const };
  }

  try {
    const workos = new WorkOS(apiKey);
    const result = await workos.adminPortal.generateLink({
      organization,
      intent: "dsync",
      returnUrl,
    });

    const link =
      typeof result === "string"
        ? result
        : (result as { link?: string }).link;

    if (!link) {
      return {
        error: "WorkOS did not return a portal link",
        status: 502 as const,
      };
    }

    return { link, organization };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate portal link";
    return { error: message, status: 502 as const };
  }
}

/** Browser-friendly: generate + redirect (works with target=_blank). */
export async function GET() {
  const result = await createPortalLink();
  if ("error" in result && result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status ?? 502 }
    );
  }
  return NextResponse.redirect((result as { link: string }).link, 302);
}

/**
 * Short-lived WorkOS Admin Portal link (Directory Sync intent).
 * Generate fresh on every click — links expire ~5 minutes.
 */
export async function POST() {
  const result = await createPortalLink();
  if ("error" in result && result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status ?? 502 }
    );
  }
  const { link, organization } = result as {
    link: string;
    organization: string;
  };
  return NextResponse.json({
    link,
    organization,
    intent: "dsync",
    expiresInMinutes: 5,
  });
}
