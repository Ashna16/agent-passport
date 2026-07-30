import type { EntitlementKey } from "@/lib/schematic";

export type SeatStatus = "active" | "idle" | "reclaimed";

export type SeatPerson = {
  id: string;
  name: string;
  email: string;
  department: string;
  title: string;
  status: SeatStatus;
  avatarHue: number;
  monthlyCost: number;
  entitlements: EntitlementKey[];
};

export type SeatMapState = {
  people: SeatPerson[];
  monthlySavings: number;
  lastMutationId: string | null;
};

export type SeatMapMutation =
  | {
      type: "deactivate";
      userId: string;
      email: string;
      name: string;
      department: string;
      monthlySavings: number;
      entitlements: EntitlementKey[];
    }
  | {
      type: "activate";
      userId: string;
      email: string;
      name: string;
      department: string;
    };
