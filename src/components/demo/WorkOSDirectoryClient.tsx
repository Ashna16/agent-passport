"use client";

import { useCallback, useEffect, useState } from "react";

type DirectoryUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  state: string;
  jobTitle?: string | null;
};

type DirectoryGroup = {
  id: string;
  name: string;
  idpId?: string | null;
};

type Snapshot = {
  directoryId?: string;
  organizationId?: string | null;
  users: DirectoryUser[];
  groups: DirectoryGroup[];
  error?: string;
};

function displayName(u: DirectoryUser) {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ");
  return name || u.email;
}

export function WorkOSDirectoryClient() {
  const [data, setData] = useState<Snapshot>({ users: [], groups: [] });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/workos/directory/users");
    const json = (await res.json()) as Snapshot & { error?: string };
    if (!res.ok) {
      setData({ users: [], groups: [], error: json.error || "Failed to load" });
      setLoading(false);
      return;
    }
    setData({
      directoryId: json.directoryId,
      organizationId: json.organizationId,
      users: json.users || [],
      groups: json.groups || [],
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const t = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(t);
  }, [refresh]);

  const active = data.users.filter((u) => u.state === "active");
  const inactive = data.users.filter((u) => u.state !== "active");

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#8E88A3]">
            WorkOS Directory Sync
          </p>
          <h1 className="mt-2 text-[28px] font-bold tracking-tight text-[#1C1333]">
            Live team & groups
          </h1>
          <p className="mt-2 max-w-xl text-[14px] leading-6 text-[#5C5670]">
            Pulled live from the WorkOS API — same directory your hire/fire SCIM
            events update. Use this after the demo to prove a user was added or
            removed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex h-10 items-center rounded-full bg-[#3B5AE0] px-4 text-[13px] font-semibold text-white hover:bg-[#2F4BC4]"
        >
          Refresh
        </button>
      </div>

      {data.error ? (
        <p className="mt-6 rounded-2xl bg-[#FEE4E2] px-4 py-3 text-[13px] font-medium text-[#D92D20]">
          {data.error}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[20px] border border-[#1C1333]/[0.08] bg-white px-4 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E88A3]">
            Active users
          </p>
          <p className="mt-1 text-[28px] font-bold text-[#1C1333]">
            {loading ? "—" : active.length}
          </p>
        </div>
        <div className="rounded-[20px] border border-[#1C1333]/[0.08] bg-white px-4 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E88A3]">
            Inactive / removed
          </p>
          <p className="mt-1 text-[28px] font-bold text-[#1C1333]">
            {loading ? "—" : inactive.length}
          </p>
        </div>
        <div className="rounded-[20px] border border-[#1C1333]/[0.08] bg-white px-4 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E88A3]">
            Groups
          </p>
          <p className="mt-1 text-[28px] font-bold text-[#1C1333]">
            {loading ? "—" : data.groups.length}
          </p>
        </div>
      </div>

      <section className="mt-8 rounded-[24px] border border-[#1C1333]/[0.08] bg-white p-5 sm:p-6">
        <h2 className="text-[15px] font-bold text-[#1C1333]">Groups</h2>
        <p className="mt-1 text-[12px] text-[#8E88A3]">
          Directory groups from WorkOS
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {data.groups.length === 0 && !loading ? (
            <p className="text-[13px] text-[#8E88A3]">No groups yet</p>
          ) : (
            data.groups.map((g) => (
              <span
                key={g.id}
                className="inline-flex items-center rounded-full bg-[#3B5AE0]/[0.1] px-3 py-1.5 text-[12px] font-semibold text-[#3B5AE0]"
              >
                {g.name}
                {g.idpId ? (
                  <span className="ml-2 font-medium text-[#8E88A3]">
                    {g.idpId}
                  </span>
                ) : null}
              </span>
            ))
          )}
        </div>
      </section>

      <section className="mt-5 rounded-[24px] border border-[#1C1333]/[0.08] bg-white p-5 sm:p-6">
        <h2 className="text-[15px] font-bold text-[#1C1333]">Active teammates</h2>
        <ul className="mt-4 space-y-2">
          {active.map((u) => (
            <li
              key={u.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8FC] px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#1C1333]">
                  {displayName(u)}
                </p>
                <p className="truncate text-[12px] text-[#8E88A3]">{u.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#12B76A]/[0.12] px-2.5 py-1 text-[11px] font-semibold text-[#027A48]">
                active
              </span>
            </li>
          ))}
          {!loading && active.length === 0 ? (
            <li className="text-[13px] text-[#8E88A3]">No active users</li>
          ) : null}
        </ul>
      </section>

      {inactive.length > 0 ? (
        <section className="mt-5 rounded-[24px] border border-[#1C1333]/[0.08] bg-white p-5 sm:p-6">
          <h2 className="text-[15px] font-bold text-[#1C1333]">
            Removed / inactive
          </h2>
          <ul className="mt-4 space-y-2">
            {inactive.map((u) => (
              <li
                key={u.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8FC] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#1C1333]">
                    {displayName(u)}
                  </p>
                  <p className="truncate text-[12px] text-[#8E88A3]">{u.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#D92D20]/[0.1] px-2.5 py-1 text-[11px] font-semibold text-[#D92D20]">
                  {u.state}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-6 text-[11px] text-[#8E88A3]">
        Directory {data.directoryId || "—"}
        {data.organizationId ? ` · Org ${data.organizationId}` : ""}
        {" · "}
        Auto-refreshes every 4s
      </p>

      <a
        href="/"
        className="mt-4 inline-block text-[13px] font-semibold text-[#3B5AE0] hover:underline"
      >
        ← Back to demo
      </a>
    </div>
  );
}
