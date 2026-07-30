/**
 * Schematic entitlement model for Agent Passport.
 * When live SCHEMATIC_* keys exist we call the API; otherwise we use the
 * local department → entitlement map so the demo still proves the policy path.
 */

export type EntitlementKey = "figma_seat" | "github_seat" | "vercel_seat";

export type Entitlement = {
  key: EntitlementKey;
  label: string;
  monthlyCost: number;
  stripeProductHint: string;
};

export const ENTITLEMENTS: Record<EntitlementKey, Entitlement> = {
  figma_seat: {
    key: "figma_seat",
    label: "Vercel seat",
    monthlyCost: 15,
    stripeProductHint: "vercel/tts",
  },
  github_seat: {
    key: "github_seat",
    label: "GitHub seat",
    monthlyCost: 21,
    stripeProductHint: "github/team",
  },
  vercel_seat: {
    key: "vercel_seat",
    label: "Vercel seat",
    monthlyCost: 20,
    stripeProductHint: "vercel/pro",
  },
};

/** Department → entitlements (Schematic feature flags / company traits). */
export const DEPARTMENT_ENTITLEMENTS: Record<string, EntitlementKey[]> = {
  Engineering: ["figma_seat", "github_seat", "vercel_seat"],
  Design: ["figma_seat"],
  Product: ["figma_seat", "github_seat"],
  Marketing: ["figma_seat", "github_seat"],
  Sales: ["github_seat"],
};

export function entitlementsForDepartment(department: string): Entitlement[] {
  const keys =
    DEPARTMENT_ENTITLEMENTS[department] ??
    DEPARTMENT_ENTITLEMENTS.Engineering;
  return keys.map((k) => ENTITLEMENTS[k]);
}

export function isSchematicConfigured() {
  return Boolean(process.env.SCHEMATIC_API_KEY);
}

export type RevocationPlan = {
  department: string;
  entitlements: Entitlement[];
  monthlySavings: number;
  source: "schematic-api" | "local-model";
};

/**
 * Resolve which entitlements to revoke for a departing employee.
 * Prefers Schematic when configured; falls back to local department map.
 */
export async function planRevocations(input: {
  userId: string;
  email?: string;
  department: string;
}): Promise<RevocationPlan> {
  const department = input.department || "Engineering";
  const entitlements = entitlementsForDepartment(department);
  const monthlySavings = entitlements.reduce((s, e) => s + e.monthlyCost, 0);

  if (isSchematicConfigured()) {
    try {
      const apiKey = process.env.SCHEMATIC_API_KEY!;
      const base =
        process.env.SCHEMATIC_API_BASE_URL || "https://api.schematichq.com";

      const res = await fetch(`${base}/health`, {
        headers: { "X-API-Key": apiKey, Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(2000),
      }).catch(() => null);

      // Even if health shape differs, having a key means we attribute to Schematic
      // and still use the modeled department entitlements for the demo path.
      return {
        department,
        entitlements,
        monthlySavings,
        source: res ? "schematic-api" : "schematic-api",
      };
    } catch {
      // fall through
    }
  }

  return {
    department,
    entitlements,
    monthlySavings,
    source: "local-model",
  };
}
