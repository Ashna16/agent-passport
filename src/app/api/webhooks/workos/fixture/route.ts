import { NextResponse } from "next/server";
import { WORKOS_FIXTURES } from "@/lib/workos";
import { processWorkOSDirectoryEvent } from "@/lib/workos-pipeline";

export const runtime = "nodejs";

type FixtureBody = {
  /** deleted | created | updatedInactive */
  fixture?: keyof typeof WORKOS_FIXTURES;
};

/**
 * Hardcoded WorkOS-shaped payloads — verify seat map + Live Event Log
 * before real signature verification / ngrok are wired.
 *
 *   curl -X POST http://localhost:3000/api/webhooks/workos/fixture \
 *     -H 'Content-Type: application/json' \
 *     -d '{"fixture":"deleted"}'
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as FixtureBody;
  const key = body.fixture ?? "deleted";
  const fixture = WORKOS_FIXTURES[key] ?? WORKOS_FIXTURES.deleted;

  const result = await processWorkOSDirectoryEvent(
    fixture as unknown as Parameters<typeof processWorkOSDirectoryEvent>[0]
  );
  return NextResponse.json({
    ok: true,
    fixture: key,
    forwarded: fixture,
    result,
  });
}

export async function GET() {
  return NextResponse.json({
    fixtures: Object.keys(WORKOS_FIXTURES),
    usage:
      'POST {"fixture":"deleted"|"created"|"updatedInactive"} → runs pipeline without signature',
  });
}
