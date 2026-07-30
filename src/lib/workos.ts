import { WorkOS } from "@workos-inc/node";

let client: WorkOS | null = null;

export function isWorkOSConfigured() {
  return Boolean(process.env.WORKOS_API_KEY);
}

export function isWorkOSWebhookConfigured() {
  return Boolean(process.env.WORKOS_WEBHOOK_SECRET);
}

export function getWorkOS() {
  const apiKey = process.env.WORKOS_API_KEY;
  if (!apiKey) {
    throw new Error("WORKOS_API_KEY is not set");
  }
  if (!client) {
    client = new WorkOS(apiKey, {
      clientId: process.env.WORKOS_CLIENT_ID,
    });
  }
  return client;
}

/**
 * Accepts both raw webhook JSON (snake_case) and SDK-deserialized
 * events from constructEvent (camelCase).
 */
export type WorkOSDirectoryUserPayload = {
  id?: string;
  email?: string;
  first_name?: string | null;
  last_name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  state?: string;
  job_title?: string | null;
  jobTitle?: string | null;
  custom_attributes?: {
    department?: string;
    job_title?: string;
    [key: string]: unknown;
  };
  customAttributes?: {
    department?: string;
    job_title?: string;
    jobTitle?: string;
    [key: string]: unknown;
  };
  groups?: Array<{ id?: string; name?: string }>;
  [key: string]: unknown;
};

export type NormalizedWorkOSUser = {
  userId: string;
  name: string;
  email: string;
  department: string;
  title: string;
  state: string | undefined;
};

/** Normalize WorkOS Directory Sync event names into seat-map actions. */
export function classifyWorkOSEvent(
  eventType: string,
  data: WorkOSDirectoryUserPayload
): "deactivated" | "activated" | "ignored" {
  if (eventType === "dsync.user.deleted" || eventType === "dsync.user.deactivated") {
    return "deactivated";
  }
  if (eventType === "dsync.user.created" || eventType === "dsync.user.activated") {
    return "activated";
  }
  if (eventType === "dsync.user.updated") {
    if (data.state === "inactive") return "deactivated";
    if (data.state === "active") return "activated";
  }
  return "ignored";
}

function firstNameOf(data: WorkOSDirectoryUserPayload) {
  return data.first_name ?? data.firstName ?? null;
}

function lastNameOf(data: WorkOSDirectoryUserPayload) {
  return data.last_name ?? data.lastName ?? null;
}

function customAttrsOf(data: WorkOSDirectoryUserPayload) {
  return data.custom_attributes ?? data.customAttributes ?? {};
}

export function displayNameFromWorkOSUser(data: WorkOSDirectoryUserPayload) {
  const full = [firstNameOf(data), lastNameOf(data)].filter(Boolean).join(" ").trim();
  if (full) return full;
  if (data.email) return data.email.split("@")[0] ?? data.email;
  return data.id ?? "Unknown user";
}

export function departmentFromWorkOSUser(data: WorkOSDirectoryUserPayload) {
  const attrs = customAttrsOf(data);
  const fromAttr = attrs.department;
  if (typeof fromAttr === "string" && fromAttr.trim()) return fromAttr.trim();

  const groupName = data.groups?.find((g) => g.name)?.name;
  if (groupName) {
    const lower = groupName.toLowerCase();
    if (lower.includes("engine")) return "Engineering";
    if (lower.includes("market")) return "Marketing";
    if (lower.includes("design")) return "Design";
    if (lower.includes("product")) return "Product";
    if (lower.includes("sales")) return "Sales";
    return groupName;
  }

  return "Engineering";
}

export function normalizeWorkOSUser(
  data: WorkOSDirectoryUserPayload
): NormalizedWorkOSUser {
  const attrs = customAttrsOf(data);
  const email =
    data.email ?? `${String(data.id ?? "user").slice(0, 12)}@notion.demo`;
  const titleFromAttrs =
    (typeof attrs.job_title === "string" && attrs.job_title) ||
    (typeof attrs.jobTitle === "string" && attrs.jobTitle) ||
    null;

  return {
    userId: String(data.id ?? email),
    name: displayNameFromWorkOSUser(data),
    email,
    department: departmentFromWorkOSUser(data),
    title: titleFromAttrs || data.job_title || data.jobTitle || "Teammate",
    state: data.state,
  };
}

/** Hardcoded fixtures shaped like real WorkOS Directory Sync webhooks (snake_case). */
export const WORKOS_FIXTURES = {
  deleted: {
    id: "event_fixture_deleted",
    event: "dsync.user.deleted",
    data: {
      id: "directory_user_jordan_lee",
      email: "jordan@notion.so",
      first_name: "Jordan",
      last_name: "Lee",
      state: "inactive",
      custom_attributes: {
        department: "Engineering",
        job_title: "Platform Engineer",
      },
      groups: [{ id: "directory_group_eng", name: "Engineering" }],
    },
  },
  created: {
    id: "event_fixture_created",
    event: "dsync.user.created",
    data: {
      id: "directory_user_avery_nguyen",
      email: "avery@notion.so",
      first_name: "Avery",
      last_name: "Nguyen",
      state: "active",
      custom_attributes: {
        department: "Engineering",
        job_title: "New Hire",
      },
      groups: [{ id: "directory_group_eng", name: "Engineering" }],
    },
  },
  updatedInactive: {
    id: "event_fixture_updated_inactive",
    event: "dsync.user.updated",
    data: {
      id: "directory_user_maya_chen",
      email: "maya@notion.so",
      first_name: "Maya",
      last_name: "Chen",
      state: "inactive",
      custom_attributes: {
        department: "Engineering",
        job_title: "Staff Engineer",
      },
      groups: [{ id: "directory_group_eng", name: "Engineering" }],
    },
  },
  marketingDeleted: {
    id: "event_fixture_marketing_deleted",
    event: "dsync.user.deleted",
    data: {
      id: "directory_user_nina_ross",
      email: "nina@notion.so",
      first_name: "Nina",
      last_name: "Ross",
      state: "inactive",
      custom_attributes: {
        department: "Marketing",
        job_title: "Growth Marketer",
      },
      groups: [{ id: "directory_group_mkt", name: "Marketing" }],
    },
  },
} as const;
