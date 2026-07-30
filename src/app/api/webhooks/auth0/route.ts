import { NextResponse } from "next/server";
import { publishEvent } from "@/lib/event-bus";

export const runtime = "nodejs";

/**
 * Auth0 Log Stream → Custom Webhook receiver.
 *
 * Auth0 batches tenant logs into POST { logs: [...] }. We always log raw
 * type codes to the server console so we can confirm which events fire
 * during M2M / Management API scope checks, then filter for the types that
 * should light the Auth0 pipeline stage.
 *
 * Relevant Auth0 type codes (see log-event-type-codes docs):
 *   seccft  — Success Exchange · Client Credentials for Access Token (M2M)
 *   feccft  — Failed Exchange · Client Credentials for Access Token
 *   sapi    — Success API Operation (Management API)
 *   fapi    — Failed API Operation
 *   mgmt_api_read — Management API read (when present)
 */

/** Types that map to the “Auth0 — verifying agent scope” stage card. */
const SCOPE_RELATED_TYPES = new Set([
  "seccft",
  "feccft",
  "sapi",
  "fapi",
  "mgmt_api_read",
]);

type Auth0LogEntry = {
  log_id?: string;
  _id?: string;
  date?: string;
  type?: string;
  description?: string;
  client_id?: string;
  client_name?: string;
  audience?: string;
  scope?: string;
  ip?: string;
  user_id?: string;
  details?: Record<string, unknown>;
  data?: {
    type?: string;
    description?: string;
    client_id?: string;
    client_name?: string;
    audience?: string;
    scope?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

function isAuth0LogStreamConfigured() {
  return Boolean(process.env.AUTH0_LOG_STREAM_TOKEN);
}

function extractBearer(header: string | null): string | null {
  if (!header) return null;
  const trimmed = header.trim();
  if (/^Bearer\s+/i.test(trimmed)) {
    return trimmed.replace(/^Bearer\s+/i, "").trim();
  }
  // Auth0 can send the configured token verbatim (with or without Bearer)
  return trimmed;
}

function logTypeOf(entry: Auth0LogEntry): string {
  return String(entry?.data?.type || entry?.type || "unknown");
}

function descriptionOf(entry: Auth0LogEntry): string {
  return String(
    entry?.data?.description ||
      entry?.description ||
      `Auth0 log · ${logTypeOf(entry)}`
  );
}

/** Parse Auth0 body — JSON object with `logs`, raw array, JSON Lines, or single object. */
async function parseLogEntries(request: Request): Promise<Auth0LogEntry[]> {
  const raw = await request.text();
  if (!raw.trim()) return [];

  // JSON Lines (one object per line)
  if (
    !raw.trimStart().startsWith("{") &&
    !raw.trimStart().startsWith("[")
  ) {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Auth0LogEntry);
  }

  // NDJSON where first line starts with {
  if (raw.includes("\n") && !raw.trimStart().startsWith("[")) {
    const lines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 1 && lines.every((l) => l.startsWith("{"))) {
      try {
        return lines.map((line) => JSON.parse(line) as Auth0LogEntry);
      } catch {
        // fall through to single JSON parse
      }
    }
  }

  const body = JSON.parse(raw) as
    | { logs?: Auth0LogEntry[] }
    | Auth0LogEntry[]
    | Auth0LogEntry;

  if (Array.isArray(body)) return body;
  if (body && typeof body === "object" && Array.isArray((body as { logs?: Auth0LogEntry[] }).logs)) {
    return (body as { logs: Auth0LogEntry[] }).logs;
  }
  return [body as Auth0LogEntry];
}

export async function POST(request: Request) {
  const expected = process.env.AUTH0_LOG_STREAM_TOKEN;
  if (!expected) {
    return NextResponse.json(
      { error: "AUTH0_LOG_STREAM_TOKEN is not configured" },
      { status: 503 }
    );
  }

  const provided = extractBearer(request.headers.get("authorization"));
  if (!provided || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let logs: Auth0LogEntry[];
  try {
    logs = await parseLogEntries(request);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  // Always dump raw types first — Auth0 streams are noisy; confirm codes in terminal
  const typeCodes = logs.map((entry) => logTypeOf(entry));
  console.log("[auth0-log-stream] batch size=%d types=%j", logs.length, typeCodes);
  for (const entry of logs) {
    console.log(
      "[auth0-log-stream] raw type=%s id=%s desc=%s",
      logTypeOf(entry),
      entry.log_id || entry._id || entry.data?.type || "—",
      descriptionOf(entry).slice(0, 120)
    );
  }

  let matched = 0;

  for (const entry of logs) {
    const type = logTypeOf(entry);
    const data = (entry.data ?? entry) as Record<string, unknown>;

    // Every line into the event bus for the Details log (source of truth)
    publishEvent({
      source: "auth0",
      type: `auth0.log.${type}`,
      summary: `Auth0 log · ${type} · ${descriptionOf(entry)}`,
      payload: {
        logId: entry.log_id || entry._id,
        type,
        date: entry.date,
        clientId: entry.client_id || entry.data?.client_id,
        clientName: entry.client_name || entry.data?.client_name,
        audience: entry.audience || entry.data?.audience,
        scope: entry.scope || entry.data?.scope,
        raw: entry,
      },
    });

    if (!SCOPE_RELATED_TYPES.has(type)) continue;

    matched += 1;

    // Lights the “Auth0 — verifying agent scope” stage on the split demo
    publishEvent({
      source: "auth0",
      type: "pipeline.auth0.verified",
      summary:
        type === "seccft" || type === "feccft"
          ? `Auth0 — M2M token exchange · ${type}`
          : `Auth0 — Management API · ${type}`,
      payload: {
        source: "auth0_log_stream",
        type,
        decision: type.startsWith("f") ? "denied" : "approved",
        mode: "live",
        description: descriptionOf(entry),
        clientId: data.client_id ?? entry.client_id,
        audience: data.audience ?? entry.audience,
        scope: data.scope ?? entry.scope,
        logId: entry.log_id || entry._id,
      },
    });
  }

  return NextResponse.json({
    received: true,
    count: logs.length,
    matched,
    types: typeCodes,
  });
}

/** Health probe for Auth0 Log Stream / ngrok wiring. */
export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/auth0",
    tokenRequired: isAuth0LogStreamConfigured(),
    scopeRelatedTypes: Array.from(SCOPE_RELATED_TYPES),
  });
}
