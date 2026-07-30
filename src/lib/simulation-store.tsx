"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type SimLog = {
  id: string;
  ts: string;
  line: string;
  tone?: "default" | "ok" | "warn" | "danger" | "info";
};

export type VendorStatus = "ACTIVE" | "BLOCKED" | "IDLE";

export type Vendor = {
  id: string;
  name: string;
  tier: string;
  status: VendorStatus;
  spt: string | null;
};

export type SeatBadge = {
  id: string;
  tone: "ok" | "info" | "warn";
  label: string;
} | null;

type SimulationState = {
  seats: number;
  monthlySpend: number;
  currentAgentSpend: number;
  maxBudgetCap: number;
  pricePerSeat: number;
  orgName: string;
  m2mScope: string;
  m2mStatus: "ACTIVE" | "LOCKED";
  badge: SeatBadge;
  vendors: Vendor[];
  logs: SimLog[];
  busy: boolean;
};

type SimulationApi = SimulationState & {
  runOffboardTwo: () => Promise<void>;
  runOnboardOne: () => Promise<void>;
  runSafeProvision: () => Promise<void>;
  runRogueSpend: () => Promise<void>;
  resetDemo: () => void;
};

const PRICE_PER_SEAT = 20;
const INITIAL_SEATS = 10;
const INITIAL_SPEND = 35;
const MAX_CAP = 50;

const initialVendors: Vendor[] = [
  {
    id: "vercel",
    name: "Vercel",
    tier: "Pro · preview",
    status: "ACTIVE",
    spt: "spt_verc_7k2mQp",
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    tier: "Inference · S",
    status: "ACTIVE",
    spt: "spt_hf_9aLx2R",
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    tier: "TTS · starter",
    status: "ACTIVE",
    spt: "spt_11_4nWq8Z",
  },
];

function stamp() {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const SimulationContext = createContext<SimulationApi | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [seats, setSeats] = useState(INITIAL_SEATS);
  const [monthlySpend, setMonthlySpend] = useState(INITIAL_SEATS * PRICE_PER_SEAT);
  const [currentAgentSpend, setCurrentAgentSpend] = useState(INITIAL_SPEND);
  const [badge, setBadge] = useState<SeatBadge>(null);
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);
  const [logs, setLogs] = useState<SimLog[]>([
    {
      id: "boot",
      ts: stamp(),
      tone: "info",
      line: "Agent Passport Control Tower online · Auth0 M2M guardrail armed · Stripe Projects linked",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const addLog = useCallback(
    (line: string, tone: SimLog["tone"] = "default") => {
      seq.current += 1;
      setLogs((prev) => [
        ...prev,
        { id: `log_${seq.current}`, ts: stamp(), line, tone },
      ]);
    },
    []
  );

  const streamLogs = useCallback(
    async (entries: Array<{ line: string; tone?: SimLog["tone"]; delay?: number }>) => {
      for (const entry of entries) {
        await sleep(entry.delay ?? 420);
        addLog(entry.line, entry.tone ?? "default");
      }
    },
    [addLog]
  );

  const runOffboardTwo = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setBadge(null);

    await streamLogs([
      { line: "[Auth0 Webhook] Event: org.user.deactivated (Count: 2)", tone: "warn" },
      { line: "[Auth0 M2M Engine] Validating organization scope: Engineering" },
      {
        line: "[Agent Passport] Intercepted event. Executing seat optimization (−2)...",
        tone: "info",
      },
      { line: "[Stripe Projects API] Executing subscription update: quantity = 8" },
      {
        line: "[Stripe Billing] $40.00 pro-rated credit applied to next invoice.",
        tone: "ok",
      },
    ]);

    try {
      const res = await fetch("/api/passport/fanout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario: "offboard",
          quitCount: 2,
          hireCount: 0,
          targetQuantity: 8,
        }),
      });
      const data = await res.json();
      if (data?.results?.stripe?.quantity != null) {
        addLog(
          `[Stripe Live] Subscription quantity → ${data.results.stripe.quantity}`,
          "ok"
        );
      } else if (data?.results?.stripeError) {
        addLog(`[Stripe] ${data.results.stripeError} · UI continues in demo mode`, "warn");
      } else {
        addLog("[Stripe] Dry-run mode · quantity synced locally", "info");
      }
    } catch {
      addLog("[Stripe] Network error · continuing with local seat state", "warn");
    }

    setSeats(8);
    setMonthlySpend(8 * PRICE_PER_SEAT);
    setBadge({
      id: `b_${Date.now()}`,
      tone: "ok",
      label: "[AUTOPILOT] 2 Zombie Seats Recycled (−$40/mo saved)",
    });
    addLog("[Agent Passport] Seat manager updated · Active seats: 8 · $160/mo", "ok");
    setBusy(false);
  }, [busy, streamLogs, addLog]);

  const runOnboardOne = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setBadge(null);

    await streamLogs([
      { line: "[Auth0 Webhook] Event: org.user.created (Role: Engineering)", tone: "info" },
      {
        line: "[Agent Passport] Checking Stripe Projects idle seat pool... Idle slot found!",
        tone: "ok",
      },
      { line: "[Stripe Projects API] Reallocated existing idle slot. Quantity: 9" },
      {
        line: "[Stripe Billing] No new full-price seat purchased · optimized reallocation",
        tone: "ok",
      },
    ]);

    try {
      const res = await fetch("/api/passport/fanout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario: "onboard",
          quitCount: 0,
          hireCount: 1,
          targetQuantity: 9,
        }),
      });
      const data = await res.json();
      if (data?.results?.stripe?.quantity != null) {
        addLog(
          `[Stripe Live] Subscription quantity → ${data.results.stripe.quantity}`,
          "ok"
        );
      } else if (data?.results?.stripeError) {
        addLog(`[Stripe] ${data.results.stripeError} · UI continues in demo mode`, "warn");
      }
    } catch {
      addLog("[Stripe] Network error · continuing with local seat state", "warn");
    }

    setSeats(9);
    setMonthlySpend(9 * PRICE_PER_SEAT);
    setBadge({
      id: `b_${Date.now()}`,
      tone: "info",
      label: "[OPTIMIZED] Reallocated idle slot for new hire",
    });
    addLog("[Agent Passport] Seat manager updated · Active seats: 9 · $180/mo", "ok");
    setBusy(false);
  }, [busy, streamLogs, addLog]);

  const runSafeProvision = useCallback(async () => {
    if (busy) return;
    setBusy(true);

    await streamLogs([
      {
        line: "[Agent CLI] stripe projects add vercel/project --name agent-preview",
        tone: "info",
      },
      { line: "[Auth0 M2M] Verifying scopes: procure:dev-tools · max_cap=$50.00" },
      { line: "[Agent Passport] Estimated cost $12.00 · within allowance", tone: "ok" },
    ]);

    try {
      const res = await fetch("/api/passport/guardrail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 12,
          maxCap: MAX_CAP,
          service: "vercel/project",
          purpose: "standard-dev-provisioning",
        }),
      });
      const data = await res.json();
      if (data.decision === "approved") {
        await streamLogs([
          {
            line: `[Auth0 M2M] APPROVED · Shared Payment Token ${data.spt}`,
            tone: "ok",
          },
          {
            line: "[Stripe Projects] Resource provisioned under org budget guardrail",
            tone: "ok",
          },
        ]);
        setCurrentAgentSpend((s) => Math.min(MAX_CAP, s + 12));
        setVendors((prev) =>
          prev.map((v) =>
            v.id === "vercel"
              ? { ...v, status: "ACTIVE", spt: data.spt, tier: "Pro · agent-preview" }
              : v
          )
        );
      }
    } catch {
      addLog("[Guardrail] Request failed · simulated APPROVED for demo", "warn");
      setCurrentAgentSpend((s) => Math.min(MAX_CAP, s + 12));
    }

    setBusy(false);
  }, [busy, streamLogs, addLog]);

  const runRogueSpend = useCallback(async () => {
    if (busy) return;
    setBusy(true);

    await streamLogs([
      {
        line: "[Agent CLI] Requesting: stripe projects add huggingface/gpu-cluster --cost=$500",
        tone: "warn",
      },
      {
        line: "[Auth0 M2M Interceptor] Evaluating request against Org Scope Limit ($50.00)...",
      },
    ]);

    try {
      const res = await fetch("/api/passport/guardrail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: 500,
          maxCap: MAX_CAP,
          service: "huggingface/gpu-cluster",
          purpose: "rogue-fine-tune",
        }),
      });
      const data = await res.json();

      await streamLogs([
        {
          line: `[SECURITY ALERT] Request EXCEEDS authorized scope! ($500 > $50)`,
          tone: "danger",
        },
        {
          line: `[Agent Passport] ${data.reason ?? "Intercepted"} · Stripe Projects transaction BLOCKED.`,
          tone: "danger",
        },
        {
          line: "[Stripe] No charge created · M2M guardrail killed the call pre-flight",
          tone: "ok",
        },
      ]);

      setVendors((prev) =>
        prev.map((v) =>
          v.id === "huggingface"
            ? { ...v, status: "BLOCKED", tier: "GPU cluster · DENIED" }
            : v
        )
      );
    } catch {
      addLog("[SECURITY ALERT] Rogue spend intercepted (offline)", "danger");
      setVendors((prev) =>
        prev.map((v) =>
          v.id === "huggingface" ? { ...v, status: "BLOCKED" } : v
        )
      );
    }

    setBusy(false);
  }, [busy, streamLogs, addLog]);

  const resetDemo = useCallback(() => {
    setSeats(INITIAL_SEATS);
    setMonthlySpend(INITIAL_SEATS * PRICE_PER_SEAT);
    setCurrentAgentSpend(INITIAL_SPEND);
    setBadge(null);
    setVendors(initialVendors);
    setLogs([
      {
        id: "reset",
        ts: stamp(),
        tone: "info",
        line: "Demo reset · seats=10 · spend=$200/mo · budget $35/$50 · vendors ACTIVE",
      },
    ]);
  }, []);

  const api = useMemo<SimulationApi>(
    () => ({
      seats,
      monthlySpend,
      currentAgentSpend,
      maxBudgetCap: MAX_CAP,
      pricePerSeat: PRICE_PER_SEAT,
      orgName: "Acme Corp — Engineering Dept",
      m2mScope: "procure:dev-tools",
      m2mStatus: "ACTIVE",
      badge,
      vendors,
      logs,
      busy,
      runOffboardTwo,
      runOnboardOne,
      runSafeProvision,
      runRogueSpend,
      resetDemo,
    }),
    [
      seats,
      monthlySpend,
      currentAgentSpend,
      badge,
      vendors,
      logs,
      busy,
      runOffboardTwo,
      runOnboardOne,
      runSafeProvision,
      runRogueSpend,
      resetDemo,
    ]
  );

  return (
    <SimulationContext.Provider value={api}>{children}</SimulationContext.Provider>
  );
}

export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error("useSimulation must be used within SimulationProvider");
  }
  return ctx;
}
