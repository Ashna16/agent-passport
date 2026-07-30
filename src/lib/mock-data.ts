import type { StatusKey } from "./design-tokens";

export type ProviderId =
  | "auth0"
  | "neon"
  | "vercel"
  | "openrouter"
  | "elevenlabs";

export type Provider = {
  id: ProviderId;
  /** Real Stripe Projects catalog slug. */
  slug: string;
  name: string;
  category: string;
  metric: string;
  value: string;
  delta: string;
  deltaTone: "positive" | "negative" | "neutral";
  /** The actual CLI/API call Passport issues on a headcount change. */
  action: string;
  color: string;
};

export type OrgSummary = {
  id: string;
  name: string;
  department: string;
  seats: number;
  activeSeats: number;
  idleSeats: number;
  scope: string;
  lastSync: string;
  product: string;
};

export type Metric = {
  label: string;
  value: string;
  change: string;
  changeTone: "positive" | "negative" | "neutral";
  hint: string;
};

export type SpendPoint = {
  label: string;
  spend: number;
  seats: number;
};

export type SeatRow = {
  id: string;
  agent: string;
  org: string;
  scope: string;
  status: StatusKey;
  lastActive: string;
  monthlyCost: string;
  product: string;
};

export type ActivityItem = {
  id: string;
  time: string;
  source: "auth0" | "passport" | "stripe";
  title: string;
  detail: string;
};

export const currentOrg = {
  id: "org_notion",
  name: "Notion",
  plan: "Agent Passport · Enterprise",
};

/**
 * Real Stripe Projects catalog services in Notion's agent stack.
 * One Auth0 headcount event → Passport rebalances spend limits across all of them.
 */
export const providers: Provider[] = [
  {
    id: "auth0",
    slug: "auth0/client",
    name: "Auth0",
    category: "Agent identity",
    metric: "Active passports",
    value: "59",
    delta: "−2 revoked",
    deltaTone: "positive",
    action: "projects rotate auth0/client",
    color: "#0B0B0F",
  },
  {
    id: "openrouter",
    slug: "openrouter/api",
    name: "OpenRouter",
    category: "Model inference",
    metric: "Spend limit",
    value: "$820",
    delta: "−$140 cap",
    deltaTone: "positive",
    action: "billing update --limit 820 --provider openrouter",
    color: "#2B6CFF",
  },
  {
    id: "elevenlabs",
    slug: "elevenlabs/tts",
    name: "ElevenLabs",
    category: "Voice synthesis",
    metric: "Spend limit",
    value: "$240",
    delta: "−$60 cap",
    deltaTone: "positive",
    action: "billing update --limit 240 --provider elevenlabs",
    color: "#FF4D8D",
  },
  {
    id: "vercel",
    slug: "vercel/project",
    name: "Vercel",
    category: "Agent hosting",
    metric: "Projects",
    value: "34",
    delta: "−2 deprovisioned",
    deltaTone: "positive",
    action: "projects remove vercel/project",
    color: "#FF7A1A",
  },
  {
    id: "neon",
    slug: "neon/postgres",
    name: "Neon",
    category: "Agent memory",
    metric: "Databases",
    value: "12",
    delta: "−1 branch",
    deltaTone: "positive",
    action: "projects downgrade neon/postgres",
    color: "#0B0B0F",
  },
];

export const orgs: OrgSummary[] = [
  {
    id: "org_eng",
    name: "Engineering",
    department: "Engineering",
    seats: 48,
    activeSeats: 41,
    idleSeats: 7,
    scope: "projects:* · billing:write",
    lastSync: "2 min ago",
    product: "Full agent stack",
  },
  {
    id: "org_mkt",
    name: "Marketing",
    department: "Marketing",
    seats: 22,
    activeSeats: 18,
    idleSeats: 4,
    scope: "elevenlabs/tts · billing:read",
    lastSync: "6 min ago",
    product: "Voice stack",
  },
];

export const dashboardMetrics: Metric[] = [
  {
    label: "Provisioned services",
    value: "5",
    change: "via Stripe Projects",
    changeTone: "neutral",
    hint: "one consolidated bill",
  },
  {
    label: "Net headcount Δ",
    value: "−1",
    change: "−2 quit · +1 hire",
    changeTone: "positive",
    hint: "Auth0 this cycle",
  },
  {
    label: "Projects spend",
    value: "$12.4k",
    change: "−9.2%",
    changeTone: "positive",
    hint: "after limit rebalance",
  },
  {
    label: "Est. savings",
    value: "$2,180",
    change: "+24%",
    changeTone: "positive",
    hint: "policy-enforced",
  },
];

export const spendSeries: SpendPoint[] = [
  { label: "Jan", spend: 14200, seats: 68 },
  { label: "Feb", spend: 13800, seats: 66 },
  { label: "Mar", spend: 15100, seats: 71 },
  { label: "Apr", spend: 13600, seats: 64 },
  { label: "May", spend: 12900, seats: 62 },
  { label: "Jun", spend: 12400, seats: 60 },
  { label: "Jul", spend: 12400, seats: 59 },
];

export const seatRows: SeatRow[] = [
  {
    id: "pass_01",
    agent: "notion-voice-agent",
    org: "Marketing",
    scope: "elevenlabs/tts",
    status: "active",
    lastActive: "4 min ago",
    monthlyCost: "$0.18/min",
    product: "ElevenLabs",
  },
  {
    id: "pass_02",
    agent: "notion-ship-bot",
    org: "Engineering",
    scope: "vercel/project",
    status: "active",
    lastActive: "12 min ago",
    monthlyCost: "$20",
    product: "Vercel",
  },
  {
    id: "pass_03",
    agent: "notion-model-router",
    org: "Engineering",
    scope: "openrouter/api",
    status: "active",
    lastActive: "18 min ago",
    monthlyCost: "$0.02/1k",
    product: "OpenRouter",
  },
  {
    id: "pass_04",
    agent: "notion-memory-agent",
    org: "Engineering",
    scope: "neon/postgres",
    status: "active",
    lastActive: "26 min ago",
    monthlyCost: "$19",
    product: "Neon",
  },
  {
    id: "pass_05",
    agent: "ex-employee-agent",
    org: "Engineering",
    scope: "auth0/client",
    status: "reclaimed",
    lastActive: "Offboarded today",
    monthlyCost: "$0",
    product: "Auth0",
  },
  {
    id: "pass_06",
    agent: "new-hire-pending",
    org: "Engineering",
    scope: "projects:onboard",
    status: "pending",
    lastActive: "Awaiting provision",
    monthlyCost: "TBD",
    product: "Passport",
  },
];

export const recentActivity: ActivityItem[] = [
  {
    id: "act_1",
    time: "10:48:12",
    source: "auth0",
    title: "organization.member.deleted ×2",
    detail: "Notion Engineering · 2 employees deactivated",
  },
  {
    id: "act_2",
    time: "10:48:13",
    source: "passport",
    title: "policy.fanout.started",
    detail: "Rebalance auth0, openrouter, elevenlabs, vercel, neon",
  },
  {
    id: "act_3",
    time: "10:48:14",
    source: "stripe",
    title: "projects rotate auth0/client",
    detail: "2 agent passports revoked · credentials rotated",
  },
  {
    id: "act_4",
    time: "10:48:15",
    source: "stripe",
    title: "projects billing update --limit",
    detail: "OpenRouter cap $960 → $820 · ElevenLabs $300 → $240",
  },
  {
    id: "act_5",
    time: "11:02:41",
    source: "auth0",
    title: "organization.member.added",
    detail: "1 new hire · Engineering",
  },
  {
    id: "act_6",
    time: "11:02:43",
    source: "passport",
    title: "passport.issue.queued",
    detail: "Net Δ −2+1=−1 · issue passport + raise limits next cycle",
  },
];
