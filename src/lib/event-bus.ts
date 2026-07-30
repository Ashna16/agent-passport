export type PassportEventSource =
  | "auth0"
  | "passport"
  | "stripe"
  | "system"
  | "workos"
  | "schematic";

export type PassportEvent = {
  id: string;
  ts: string;
  source: PassportEventSource;
  type: string;
  summary: string;
  payload: Record<string, unknown>;
};

type Listener = (event: PassportEvent) => void;

const listeners = new Set<Listener>();
const buffer: PassportEvent[] = [];
const MAX_BUFFER = 200;

export function publishEvent(
  partial: Omit<PassportEvent, "id" | "ts"> & { id?: string; ts?: string }
) {
  const event: PassportEvent = {
    id: partial.id ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ts: partial.ts ?? new Date().toISOString(),
    source: partial.source,
    type: partial.type,
    summary: partial.summary,
    payload: partial.payload,
  };

  buffer.unshift(event);
  if (buffer.length > MAX_BUFFER) buffer.pop();

  for (const listener of Array.from(listeners)) {
    try {
      listener(event);
    } catch {
      // ignore broken listeners
    }
  }

  return event;
}

export function getRecentEvents(limit = 50) {
  return buffer.slice(0, limit);
}

export function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
