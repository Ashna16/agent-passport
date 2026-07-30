import { publishEvent } from "@/lib/event-bus";

export type BillingStatus = "idle" | "processing" | "synced";

export type BillingState = {
  quantity: number | null;
  previousQuantity: number | null;
  status: BillingStatus;
  prorationMessage: string | null;
  lastUpdated: string | null;
  subscriptionId: string | null;
};

let state: BillingState = {
  quantity: null,
  previousQuantity: null,
  status: "idle",
  prorationMessage: null,
  lastUpdated: null,
  subscriptionId: process.env.STRIPE_DEMO_SUBSCRIPTION_ID ?? null,
};

type Listener = (state: BillingState) => void;
const listeners = new Set<Listener>();

export function getBillingState(): BillingState {
  return { ...state };
}

export function subscribeBilling(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  const snapshot = getBillingState();
  for (const listener of Array.from(listeners)) {
    try {
      listener(snapshot);
    } catch {
      // ignore
    }
  }
}

export function markBillingProcessing() {
  state = {
    ...state,
    status: "processing",
    prorationMessage: null,
    lastUpdated: new Date().toISOString(),
  };
  notify();
  publishEvent({
    source: "stripe",
    type: "billing.status",
    summary: "Billing · processing",
    payload: { ...state },
  });
}

export function applyBillingQuantityUpdate(input: {
  quantity: number;
  previousQuantity?: number | null;
  prorationMessage?: string | null;
  subscriptionId?: string | null;
  source?: string;
  /** When true, update in-memory state without emitting SSE (initial poll). */
  silent?: boolean;
  status?: BillingStatus;
}) {
  state = {
    quantity: input.quantity,
    previousQuantity:
      input.previousQuantity ?? state.quantity ?? input.quantity,
    status: input.status ?? "synced",
    prorationMessage: input.prorationMessage ?? null,
    lastUpdated: new Date().toISOString(),
    subscriptionId:
      input.subscriptionId ??
      state.subscriptionId ??
      process.env.STRIPE_DEMO_SUBSCRIPTION_ID ??
      null,
  };
  notify();
  if (!input.silent) {
    publishEvent({
      source: "stripe",
      type: "billing.subscription.synced",
      summary: `Stripe seats · ${state.quantity}`,
      payload: {
        ...state,
        source: input.source ?? "stripe",
      },
    });
  }
  return getBillingState();
}

export function setBillingIdle() {
  state = {
    ...state,
    status: "idle",
    lastUpdated: new Date().toISOString(),
  };
  notify();
}
