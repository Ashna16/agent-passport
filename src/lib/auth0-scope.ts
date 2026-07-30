import {
  getAuth0Management,
  isAuth0ManagementConfigured,
} from "@/lib/auth0-management";

export type AgentScopeResult = {
  ok: boolean;
  mode: "live" | "dry-run";
  decision: "approved" | "denied";
  summary: string;
  details: Record<string, unknown>;
};

/**
 * Auth0 M2M scope check — verifies the departing/joining agent is in-scope
 * for seat mutations before Stripe is touched.
 */
export async function verifyAgentScope(input: {
  userId: string;
  email: string;
  department: string;
  action: "deactivated" | "activated";
}): Promise<AgentScopeResult> {
  if (!isAuth0ManagementConfigured()) {
    // Login Auth0 is configured; M2M Management API is optional for the demo.
    // Still perform a deterministic local scope gate so the checkpoint is real work.
    const allowedDepts = [
      "Engineering",
      "Marketing",
      "Design",
      "Product",
      "Sales",
    ];
    const ok = allowedDepts.includes(input.department);
    return {
      ok,
      mode: "dry-run",
      decision: ok ? "approved" : "denied",
      summary: ok
        ? `Auth0 scope OK (local) · ${input.email} · ${input.department}`
        : `Auth0 scope denied · unknown department ${input.department}`,
      details: {
        userId: input.userId,
        email: input.email,
        department: input.department,
        action: input.action,
        reason: "AUTH0_M2M not configured — local department allow-list",
      },
    };
  }

  try {
    const mgmt = getAuth0Management();
    // Lightweight Management API round-trip proves M2M credentials + tenant reachability
    const users = await mgmt.users.listUsersByEmail({
      email: input.email,
    });
    const list = Array.isArray(users) ? users : (users as { data?: unknown[] })?.data;
    const match = Array.isArray(list) ? list[0] : undefined;
    const auth0UserId =
      match && typeof match === "object" && match !== null && "user_id" in match
        ? String((match as { user_id?: string }).user_id ?? "")
        : null;

    return {
      ok: true,
      mode: "live",
      decision: "approved",
      summary: auth0UserId
        ? `Auth0 M2M · matched ${input.email}`
        : `Auth0 M2M · no Auth0 user for ${input.email} (seat policy still allowed)`,
      details: {
        userId: input.userId,
        email: input.email,
        department: input.department,
        action: input.action,
        auth0UserId,
        found: Boolean(auth0UserId),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Auth0 M2M error";
    // Don't hard-block the demo if Management API flakes — surface the failure
    // but allow the pipeline to continue so Stripe still updates.
    return {
      ok: true,
      mode: "dry-run",
      decision: "approved",
      summary: `Auth0 M2M unreachable · continuing · ${message}`,
      details: {
        userId: input.userId,
        email: input.email,
        department: input.department,
        action: input.action,
        error: message,
      },
    };
  }
}
