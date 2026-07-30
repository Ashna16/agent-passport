import { publishEvent, type PassportEvent } from "@/lib/event-bus";
import type {
  SeatMapMutation,
  SeatMapState,
  SeatPerson,
} from "@/lib/seat-map-types";

export type {
  SeatMapMutation,
  SeatMapState,
  SeatPerson,
  SeatStatus,
} from "@/lib/seat-map-types";

const INITIAL: SeatPerson[] = [
  {
    id: "usr_maya",
    name: "Maya Chen",
    email: "maya@notion.so",
    department: "Engineering",
    title: "Staff Engineer",
    status: "active",
    avatarHue: 210,
    monthlyCost: 56,
    entitlements: ["figma_seat", "github_seat", "vercel_seat"],
  },
  {
    id: "usr_jordan",
    name: "Jordan Lee",
    email: "jordan@notion.so",
    department: "Engineering",
    title: "Platform Engineer",
    status: "active",
    avatarHue: 265,
    monthlyCost: 56,
    entitlements: ["figma_seat", "github_seat", "vercel_seat"],
  },
  {
    id: "usr_priya",
    name: "Priya Nair",
    email: "priya@notion.so",
    department: "Engineering",
    title: "SWE",
    status: "active",
    avatarHue: 190,
    monthlyCost: 56,
    entitlements: ["figma_seat", "github_seat", "vercel_seat"],
  },
  {
    id: "usr_nina",
    name: "Nina Ross",
    email: "nina@notion.so",
    department: "Marketing",
    title: "Growth Marketer",
    status: "active",
    avatarHue: 350,
    monthlyCost: 36,
    entitlements: ["figma_seat", "github_seat"],
  },
  {
    id: "usr_blake",
    name: "Blake Ortiz",
    email: "blake@notion.so",
    department: "Marketing",
    title: "Content Lead",
    status: "active",
    avatarHue: 25,
    monthlyCost: 36,
    entitlements: ["figma_seat", "github_seat"],
  },
  {
    id: "usr_alex",
    name: "Alex Rivera",
    email: "alex@notion.so",
    department: "Design",
    title: "Product Designer",
    status: "active",
    avatarHue: 330,
    monthlyCost: 15,
    entitlements: ["figma_seat"],
  },
  {
    id: "usr_sam",
    name: "Sam Okonkwo",
    email: "sam@notion.so",
    department: "Design",
    title: "Design Systems",
    status: "active",
    avatarHue: 20,
    monthlyCost: 15,
    entitlements: ["figma_seat"],
  },
  {
    id: "usr_casey",
    name: "Casey Park",
    email: "casey@notion.so",
    department: "Product",
    title: "PM",
    status: "active",
    avatarHue: 160,
    monthlyCost: 36,
    entitlements: ["figma_seat", "github_seat"],
  },
  {
    id: "usr_riley",
    name: "Riley Brooks",
    email: "riley@notion.so",
    department: "Product",
    title: "PM",
    status: "idle",
    avatarHue: 45,
    monthlyCost: 36,
    entitlements: ["figma_seat", "github_seat"],
  },
  {
    id: "usr_taylor",
    name: "Taylor Kim",
    email: "taylor@notion.so",
    department: "Sales",
    title: "AE",
    status: "active",
    avatarHue: 280,
    monthlyCost: 21,
    entitlements: ["github_seat"],
  },
  {
    id: "usr_drew",
    name: "Drew Santos",
    email: "drew@notion.so",
    department: "Sales",
    title: "AE",
    status: "reclaimed",
    avatarHue: 12,
    monthlyCost: 21,
    entitlements: ["github_seat"],
  },
  {
    id: "usr_quinn",
    name: "Quinn Adler",
    email: "quinn@notion.so",
    department: "Engineering",
    title: "SWE",
    status: "active",
    avatarHue: 200,
    monthlyCost: 56,
    entitlements: ["figma_seat", "github_seat", "vercel_seat"],
  },
];

let state: SeatMapState = {
  people: INITIAL.map((p) => ({ ...p })),
  monthlySavings: 21,
  lastMutationId: null,
};

type MutationListener = (event: {
  mutation: SeatMapMutation;
  state: SeatMapState;
  passportEvent?: PassportEvent;
}) => void;

const mutationListeners = new Set<MutationListener>();

export function getSeatMapState(): SeatMapState {
  return {
    people: state.people.map((p) => ({ ...p })),
    monthlySavings: state.monthlySavings,
    lastMutationId: state.lastMutationId,
  };
}

export function subscribeSeatMap(listener: MutationListener) {
  mutationListeners.add(listener);
  return () => mutationListeners.delete(listener);
}

function notify(mutation: SeatMapMutation) {
  const snapshot = getSeatMapState();
  for (const listener of Array.from(mutationListeners)) {
    try {
      listener({ mutation, state: snapshot });
    } catch {
      // ignore
    }
  }
}

export function resetSeatMap() {
  state = {
    people: INITIAL.map((p) => ({ ...p })),
    monthlySavings: 21,
    lastMutationId: null,
  };
  publishEvent({
    source: "system",
    type: "seatmap.reset",
    summary: "Seat map reset to demo baseline",
    payload: {},
  });
  return getSeatMapState();
}

export function applySeatMapMutation(mutation: SeatMapMutation): {
  state: SeatMapState;
  usedIdlePool: boolean;
} {
  const id = `mut_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  state.lastMutationId = id;
  let usedIdlePool = false;

  if (mutation.type === "deactivate") {
    const existing = state.people.find(
      (p) =>
        p.id === mutation.userId ||
        p.email.toLowerCase() === mutation.email.toLowerCase() ||
        p.name.toLowerCase() === mutation.name.toLowerCase()
    );

    if (existing) {
      existing.status = "reclaimed";
      state.monthlySavings += mutation.monthlySavings || existing.monthlyCost;
    } else {
      state.people.push({
        id: mutation.userId,
        name: mutation.name,
        email: mutation.email,
        department: mutation.department,
        title: "Teammate",
        status: "reclaimed",
        avatarHue: Math.floor(Math.random() * 360),
        monthlyCost: mutation.monthlySavings || 40,
        entitlements: mutation.entitlements,
      });
      state.monthlySavings += mutation.monthlySavings || 40;
    }
  } else {
    const poolSeat =
      state.people.find((p) => p.status === "idle") ??
      state.people.find((p) => p.status === "reclaimed");

    if (poolSeat) {
      usedIdlePool = true;
      const fromId = poolSeat.id;
      const wasStatus = poolSeat.status;
      poolSeat.status = "active";
      poolSeat.name = mutation.name;
      poolSeat.email = mutation.email;
      poolSeat.department = mutation.department;
      poolSeat.title = "New hire";
      if (wasStatus === "reclaimed" || wasStatus === "idle") {
        state.monthlySavings = Math.max(
          0,
          state.monthlySavings - poolSeat.monthlyCost
        );
      }

      publishEvent({
        source: "passport",
        type: "seat.reassign",
        summary: `Reassigned ${wasStatus} seat → ${mutation.name}`,
        payload: {
          fromId,
          toId: poolSeat.id,
          name: mutation.name,
          department: mutation.department,
        },
      });
    } else {
      state.people.push({
        id: mutation.userId,
        name: mutation.name,
        email: mutation.email,
        department: mutation.department,
        title: "New hire",
        status: "active",
        avatarHue: Math.floor(Math.random() * 360),
        monthlyCost: 40,
        entitlements: ["github_seat"],
      });
    }
  }

  notify(mutation);
  return { state: getSeatMapState(), usedIdlePool };
}
