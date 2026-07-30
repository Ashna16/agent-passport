"use client";

import { useCallback, useEffect, useState } from "react";

type DirectoryUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  state: string;
};

/**
 * Real WorkOS directory hire/fire via SCIM.
 * Admin Portal only configures the connection — it cannot add/remove users.
 */
export function TeamDirectoryControls() {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/workos/directory/users");
    const data = (await res.json()) as {
      users?: DirectoryUser[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error || "Failed to load directory");
      return;
    }
    setUsers(data.users || []);
    setError(null);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function hireTeammate() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const stamp = Date.now().toString(36).slice(-4);
      const res = await fetch("/api/workos/directory/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: "Casey",
          lastName: stamp.charAt(0).toUpperCase() + stamp.slice(1),
          email: `casey.${stamp}@notion.so`,
          department: "Engineering",
          title: "Engineer",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Hire failed");
        return;
      }
      setNote("Hired via WorkOS SCIM — watch pending Vercel seat");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function fireUser(user: DirectoryUser) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/workos/directory/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          directoryUserId: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          active: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Remove failed");
        return;
      }
      setNote(`Removed ${user.firstName || user.email} via WorkOS SCIM`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const active = users.filter((u) => u.state === "active");

  return (
    <div className="mt-4 rounded-[20px] border border-[#1C1333]/[0.08] bg-[#FAF8FC] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-[#1C1333]">
            WorkOS team directory
          </p>
          <p className="mt-1 text-[12px] text-[#8E88A3]">
            Hire/fire through real WorkOS SCIM (same webhooks as production).
            Admin Portal only configures the directory — it cannot edit users.
          </p>
        </div>
        <button
          type="button"
          onClick={hireTeammate}
          disabled={busy}
          className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#3B5AE0] px-4 text-[12px] font-semibold text-white transition hover:bg-[#2F4BC4] disabled:opacity-50"
        >
          {busy ? "Working…" : "Add teammate"}
        </button>
      </div>

      {error ? (
        <p className="mt-2 text-[12px] font-medium text-[#D92D20]">{error}</p>
      ) : null}
      {note ? (
        <p className="mt-2 text-[12px] font-medium text-[#12B76A]">{note}</p>
      ) : null}

      <ul className="mt-3 max-h-36 space-y-1.5 overflow-y-auto">
        {active.length === 0 ? (
          <li className="text-[12px] text-[#8E88A3]">No active users</li>
        ) : (
          active.map((u) => (
            <li
              key={u.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5"
            >
              <span className="min-w-0 truncate text-[12px] text-[#1C1333]">
                {[u.firstName, u.lastName].filter(Boolean).join(" ") || u.email}
                <span className="text-[#8E88A3]"> · {u.email}</span>
              </span>
              <button
                type="button"
                onClick={() => void fireUser(u)}
                disabled={busy}
                className="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-[#D92D20] hover:bg-[#FEE4E2] disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          ))
        )}
      </ul>

      <a
        href="/api/workos/portal-link"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-block text-[11px] font-medium text-[#3B5AE0] underline-offset-2 hover:underline"
      >
        Open WorkOS Admin Portal (directory setup only) ↗
      </a>
    </div>
  );
}
