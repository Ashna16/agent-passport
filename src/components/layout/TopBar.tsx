"use client";

import { useState } from "react";
import { orgs } from "@/lib/mock-data";

export function TopBar() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("All organizations");

  return (
    <header className="sticky top-0 z-20 flex h-topbar items-center justify-between border-b border-border bg-[#F6F9FC]/90 px-6 backdrop-blur-[8px] md:px-8">
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-[13px] font-medium text-ink transition hover:bg-white"
        >
          <span className="text-ink-tertiary">Workspace</span>
          <span className="text-ink-tertiary">/</span>
          <span>{selected}</span>
          <ChevronDown />
        </button>

        {open ? (
          <>
            <button
              type="button"
              aria-label="Close workspace menu"
              className="fixed inset-0 z-10 cursor-default"
              onClick={() => setOpen(false)}
            />
            <div className="absolute left-0 top-full z-20 mt-1 w-72 overflow-hidden rounded-lg bg-white shadow-popover">
              <div className="border-b border-border px-3.5 py-2.5">
                <p className="text-2xs font-medium uppercase tracking-[0.04em] text-ink-tertiary">
                  Switch organization
                </p>
              </div>
              <ul className="py-1.5">
                <li>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] hover:bg-surface"
                    onClick={() => {
                      setSelected("All organizations");
                      setOpen(false);
                    }}
                  >
                    <span className="font-medium text-ink">All organizations</span>
                  </button>
                </li>
                {orgs.map((org) => (
                  <li key={org.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13px] hover:bg-surface"
                      onClick={() => {
                        setSelected(org.name);
                        setOpen(false);
                      }}
                    >
                      <span className="font-medium text-ink">{org.name}</span>
                      <span className="text-2xs text-ink-tertiary">
                        {org.activeSeats} active
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : null}
      </div>

      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-md bg-[#F8E5B9]/70 px-2 text-2xs font-medium text-warning-text">
          <span className="h-1.5 w-1.5 rounded-full bg-warning" />
          Test mode
        </span>
        <button type="button" className="ap-btn-secondary">
          Developers
        </button>
        <div className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[10px] font-medium text-white">
          JD
        </div>
      </div>
    </header>
  );
}

function ChevronDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden className="text-ink-tertiary">
      <path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
