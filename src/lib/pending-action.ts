import { publishEvent } from "@/lib/event-bus";
import type { Entitlement } from "@/lib/schematic";

export type PendingKind = "hire" | "fire";

export type PendingFigmaAction = {
  id: string;
  kind: PendingKind;
  delta: 1 | -1;
  userId: string;
  name: string;
  email: string;
  department: string;
  entitlements: Entitlement[];
  monthlyImpact: number;
  createdAt: string;
  summary: string;
};

type Store = {
  pending: PendingFigmaAction | null;
};

const globalKey = "__agent_passport_pending_figma__";

function store(): Store {
  const g = globalThis as typeof globalThis & { [globalKey]?: Store };
  if (!g[globalKey]) g[globalKey] = { pending: null };
  return g[globalKey]!;
}

type Listener = (action: PendingFigmaAction | null) => void;
const listeners = new Set<Listener>();

export function getPendingAction(): PendingFigmaAction | null {
  const pending = store().pending;
  return pending
    ? { ...pending, entitlements: [...pending.entitlements] }
    : null;
}

export function subscribePending(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  const snapshot = getPendingAction();
  for (const listener of Array.from(listeners)) {
    try {
      listener(snapshot);
    } catch {
      // ignore
    }
  }
}

export function setPendingAction(
  input: Omit<PendingFigmaAction, "id" | "createdAt">
): PendingFigmaAction {
  const pending: PendingFigmaAction = {
    ...input,
    id: `pending_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  store().pending = pending;
  notify();
  publishEvent({
    source: "passport",
    type: "pipeline.pending.figma_seat",
    summary: pending.summary,
    payload: { ...pending },
  });
  return getPendingAction()!;
}

export function clearPendingAction(reason?: string) {
  const prev = store().pending;
  store().pending = null;
  notify();
  if (prev) {
    publishEvent({
      source: "passport",
      type: "pipeline.pending.cleared",
      summary: reason ?? "Pending Figma seat action cleared",
      payload: { previousId: prev.id, reason },
    });
  }
}
