import { publishEvent } from "@/lib/event-bus";
import {
  classifyWorkOSEvent,
  normalizeWorkOSUser,
  type WorkOSDirectoryUserPayload,
} from "@/lib/workos";
import { planRevocations, entitlementsForDepartment } from "@/lib/schematic";
import { markBillingProcessing } from "@/lib/billing-state";
import { getPendingAction, setPendingAction } from "@/lib/pending-action";

export type WorkOSWebhookBody = {
  id?: string;
  event?: string;
  data?: WorkOSDirectoryUserPayload;
};

/**
 * WorkOS → pending Figma seat action (Auth0 + Stripe happen after agent login).
 * Does not mutate Stripe quantity here.
 */
export async function processWorkOSDirectoryEvent(payload: WorkOSWebhookBody) {
  const eventType = payload.event ?? "unknown";
  const data = (payload.data ?? {}) as WorkOSDirectoryUserPayload;
  const action = classifyWorkOSEvent(eventType, data);
  const user = normalizeWorkOSUser(data);

  publishEvent({
    source: "workos",
    type: "pipeline.workos.received",
    summary: `WorkOS — employee count changed · ${user.name}`,
    payload: {
      id: payload.id,
      eventType,
      action,
      userId: user.userId,
      name: user.name,
      email: user.email,
      department: user.department,
      state: user.state,
    },
  });

  publishEvent({
    source: "workos",
    type: eventType,
    summary: `WorkOS · ${eventType} · ${user.name} (${user.department})`,
    payload: {
      id: payload.id,
      action,
      userId: user.userId,
      name: user.name,
      email: user.email,
      department: user.department,
      state: user.state,
      data,
    },
  });

  if (action === "ignored") {
    return { received: true as const, action, user };
  }

  // Dedupe SCIM route + webhook for the same person (demo speed path)
  const existing = getPendingAction();
  if (
    existing &&
    existing.email.toLowerCase() === user.email.toLowerCase() &&
    Date.now() - new Date(existing.createdAt).getTime() < 20_000
  ) {
    const expectKind = action === "deactivated" ? "fire" : "hire";
    if (existing.kind === expectKind) {
      return {
        received: true as const,
        action,
        user,
        pending: existing,
        awaitingAuth0: true,
        deduped: true,
      };
    }
  }

  markBillingProcessing();

  if (action === "deactivated") {
    const plan = await planRevocations({
      userId: user.userId,
      email: user.email,
      department: user.department,
    });

    publishEvent({
      source: "schematic",
      type: "entitlements.revoke.planned",
      summary: `Schematic · revoke ${plan.entitlements.map((e) => e.label).join(", ")} (−$${plan.monthlySavings}/mo)`,
      payload: { ...plan, ...user },
    });

    const pending = setPendingAction({
      kind: "fire",
      delta: -1,
      userId: user.userId,
      name: user.name,
      email: user.email,
      department: user.department,
      entitlements: plan.entitlements,
      monthlyImpact: plan.monthlySavings,
      summary: `Pending −1 Vercel seat · ${user.name} left`,
    });

    return {
      received: true as const,
      action,
      user,
      plan,
      pending,
      awaitingAuth0: true,
    };
  }

  // activated / created — propose +1 Figma seat (Checkout after Auth0)
  const entitlements = entitlementsForDepartment(user.department || "Engineering");
  const monthlyImpact = entitlements.reduce((s, e) => s + e.monthlyCost, 0);

  publishEvent({
    source: "schematic",
    type: "entitlements.grant.planned",
    summary: `Schematic · grant ${entitlements.map((e) => e.label).join(", ")} (+$${monthlyImpact}/mo)`,
    payload: { entitlements, monthlyImpact, ...user },
  });

  const pending = setPendingAction({
    kind: "hire",
    delta: 1,
    userId: user.userId,
    name: user.name,
    email: user.email,
    department: user.department,
    entitlements,
    monthlyImpact,
    summary: `Pending +1 Vercel seat · ${user.name} hired`,
  });

  return {
    received: true as const,
    action,
    user,
    pending,
    awaitingAuth0: true,
  };
}
