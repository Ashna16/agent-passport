import { NextResponse } from "next/server";
import { getWorkOS, isWorkOSConfigured } from "@/lib/workos";
import { processWorkOSDirectoryEvent } from "@/lib/workos-pipeline";

export const runtime = "nodejs";

function scimConfig() {
  const endpoint = process.env.WORKOS_SCIM_ENDPOINT?.replace(/\/$/, "");
  const token = process.env.WORKOS_SCIM_BEARER_TOKEN;
  return { endpoint, token };
}

async function resolveDirectoryId() {
  const configured = process.env.WORKOS_DIRECTORY_ID;
  if (configured) return configured;
  const workos = getWorkOS();
  const listed = await workos.directorySync.listDirectories({
    organizationId: process.env.WORKOS_ORG_ID,
    limit: 10,
  });
  const dir = listed.data?.[0];
  if (!dir) throw new Error("No WorkOS directory found for this organization");
  return dir.id;
}

/** List directory users from WorkOS Directory Sync. */
export async function GET() {
  if (!isWorkOSConfigured()) {
    return NextResponse.json(
      { error: "WORKOS_API_KEY is not configured" },
      { status: 503 }
    );
  }

  try {
    const directoryId = await resolveDirectoryId();
    const workos = getWorkOS();
    const [users, groups] = await Promise.all([
      workos.directorySync.listUsers({
        directory: directoryId,
        limit: 50,
      }),
      workos.directorySync.listGroups({
        directory: directoryId,
        limit: 50,
      }),
    ]);

    return NextResponse.json({
      directoryId,
      organizationId: process.env.WORKOS_ORG_ID || null,
      directoryName: "Test Organization",
      users: (users.data || []).map((u) => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        state: u.state,
        jobTitle: u.jobTitle,
        customAttributes: u.customAttributes,
      })),
      groups: (groups.data || []).map((g) => ({
        id: g.id,
        name: g.name,
        idpId: g.idpId,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list users";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

type CreateBody = {
  firstName?: string;
  lastName?: string;
  email?: string;
  department?: string;
  title?: string;
};

/** Hire — create user via WorkOS SCIM (fires dsync.user.created webhook). */
export async function POST(request: Request) {
  const { endpoint, token } = scimConfig();
  if (!endpoint || !token) {
    return NextResponse.json(
      {
        error:
          "WORKOS_SCIM_ENDPOINT / WORKOS_SCIM_BEARER_TOKEN required to add users",
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as CreateBody;
  const firstName = (body.firstName || "Alex").trim();
  const lastName = (body.lastName || "Rivera").trim();
  const email =
    (body.email || "").trim() ||
    `${firstName.toLowerCase()}.${lastName.toLowerCase()}@notion.so`;
  const department = (body.department || "Engineering").trim();
  const title = (body.title || "Teammate").trim();

  try {
    const res = await fetch(`${endpoint}/Users`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/scim+json",
      },
      body: JSON.stringify({
        schemas: ["urn:ietf:params:scim:schemas:core:2.0:User"],
        userName: email,
        name: { givenName: firstName, familyName: lastName },
        emails: [{ value: email, primary: true, type: "work" }],
        active: true,
        title,
        "urn:ietf:params:scim:schemas:extension:enterprise:2.0:User": {
          department,
        },
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: "SCIM create failed", details: data },
        { status: 502 }
      );
    }

    // Immediate pipeline — don't wait for tunnel webhook (demo speed)
    const pipeline = await processWorkOSDirectoryEvent({
      id: `scim_hire_${Date.now()}`,
      event: "dsync.user.created",
      data: {
        id: data.id || `usr_${Date.now()}`,
        email,
        first_name: firstName,
        last_name: lastName,
        state: "active",
        job_title: title,
        custom_attributes: { department },
      },
    });

    return NextResponse.json({
      ok: true,
      action: "hire",
      user: data,
      pipeline,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SCIM create failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

type PatchBody = {
  scimUserId?: string;
  directoryUserId?: string;
  email?: string;
  active?: boolean;
};

/**
 * Fire — deactivate via SCIM PATCH active:false
 * (fires dsync.user.updated / deleted webhooks).
 */
export async function PATCH(request: Request) {
  const { endpoint, token } = scimConfig();
  if (!endpoint || !token) {
    return NextResponse.json(
      {
        error:
          "WORKOS_SCIM_ENDPOINT / WORKOS_SCIM_BEARER_TOKEN required to remove users",
      },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as PatchBody;
  let scimUserId = body.scimUserId;
  let email = body.email;
  let firstName: string | undefined;
  let lastName: string | undefined;
  let department = "Engineering";

  // Resolve SCIM id from directory user email if needed
  if (!scimUserId && body.email) {
    const listRes = await fetch(
      `${endpoint}/Users?filter=${encodeURIComponent(`userName eq "${body.email}"`)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const listed = await listRes.json().catch(() => ({}));
    scimUserId = listed?.Resources?.[0]?.id;
  }

  if (!scimUserId && body.directoryUserId) {
    if (isWorkOSConfigured()) {
      try {
        const directoryId = await resolveDirectoryId();
        const workos = getWorkOS();
        const users = await workos.directorySync.listUsers({
          directory: directoryId,
          limit: 50,
        });
        const match = users.data?.find((u) => u.id === body.directoryUserId);
        if (match) {
          email = match.email || email;
          firstName = match.firstName || undefined;
          lastName = match.lastName || undefined;
          department =
            (match.customAttributes as { department?: string } | undefined)
              ?.department || department;
          if (match.email) {
            const listRes = await fetch(
              `${endpoint}/Users?filter=${encodeURIComponent(`userName eq "${match.email}"`)}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            const listed = await listRes.json().catch(() => ({}));
            scimUserId = listed?.Resources?.[0]?.id;
          }
        }
      } catch {
        // continue
      }
    }
  }

  if (!scimUserId) {
    return NextResponse.json(
      { error: "Could not resolve SCIM user id to deactivate" },
      { status: 400 }
    );
  }

  const active = body.active === true;

  try {
    const res = await fetch(`${endpoint}/Users/${scimUserId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/scim+json",
      },
      body: JSON.stringify({
        schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
        Operations: [{ op: "Replace", path: "active", value: active }],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: "SCIM patch failed", details: data },
        { status: 502 }
      );
    }

    const pipeline = await processWorkOSDirectoryEvent({
      id: `scim_fire_${Date.now()}`,
      event: active ? "dsync.user.updated" : "dsync.user.deleted",
      data: {
        id: body.directoryUserId || scimUserId,
        email: email || data.userName || "",
        first_name: firstName || data.name?.givenName || "Teammate",
        last_name: lastName || data.name?.familyName || "",
        state: active ? "active" : "inactive",
        custom_attributes: { department },
      },
    });

    return NextResponse.json({
      ok: true,
      action: active ? "reactivate" : "fire",
      user: data,
      pipeline,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "SCIM patch failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
