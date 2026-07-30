import { NextResponse } from "next/server";
import { processWorkOSDirectoryEvent } from "@/lib/workos-pipeline";

export const runtime = "nodejs";

type DemoBody = {
  action?: "deactivate" | "activate";
  name?: string;
  email?: string;
  department?: string;
  userId?: string;
};

/**
 * Demo helper that runs the WorkOS Directory Sync pipeline in-process
 * (same seat-map memory as the UI).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as DemoBody;
  const action = body.action ?? "deactivate";

  const defaults =
    action === "deactivate"
      ? {
          userId: body.userId ?? "usr_jordan",
          name: body.name ?? "Jordan Lee",
          email: body.email ?? "jordan@notion.so",
          department: body.department ?? "Engineering",
          event: "dsync.user.deleted",
          state: "inactive",
        }
      : {
          userId: body.userId ?? `usr_hire_${Date.now().toString(36)}`,
          name: body.name ?? "Avery Nguyen",
          email: body.email ?? "avery@notion.so",
          department: body.department ?? "Engineering",
          event: "dsync.user.created",
          state: "active",
        };

  const payload = {
    id: `evt_demo_${Date.now()}`,
    event: defaults.event,
    data: {
      id: defaults.userId,
      email: defaults.email,
      first_name: defaults.name.split(" ")[0],
      last_name: defaults.name.split(" ").slice(1).join(" ") || "Hire",
      state: defaults.state,
      custom_attributes: {
        department: defaults.department,
        job_title: action === "activate" ? "New Hire" : "Engineer",
      },
    },
  };

  const result = await processWorkOSDirectoryEvent(payload);
  return NextResponse.json({ ok: true, forwarded: payload, result });
}
