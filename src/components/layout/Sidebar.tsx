"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const primaryNav = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/organizations", label: "Organizations", icon: OrgsIcon },
  { href: "/billing", label: "Billing", icon: BillingIcon },
  { href: "/logs", label: "Logs", icon: LogsIcon },
] as const;

const secondaryNav = [
  { href: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-sidebar flex-col bg-navy text-white">
      <div className="px-4 pb-3 pt-5">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-pink">
            <PassportMark />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium tracking-snug">
              Agent Passport
            </p>
          </div>
        </div>

        <div className="relative mt-4">
          <SearchIcon />
          <input
            type="search"
            placeholder="Search"
            className="h-8 w-full rounded-md border border-white/10 bg-white/[0.06] py-0 pl-8 pr-3 text-[13px] text-white placeholder:text-white/35 outline-none transition focus:border-white/20 focus:bg-white/[0.09]"
            readOnly
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-white/35 sm:inline">
            /
          </kbd>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-1">
        <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-[0.04em] text-white/35">
          Platform
        </p>
        <div className="space-y-0.5">
          {primaryNav.map((item) => (
            <NavItem
              key={item.href}
              {...item}
              active={
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              }
            />
          ))}
        </div>

        <p className="mb-1.5 mt-5 px-2 text-[11px] font-medium uppercase tracking-[0.04em] text-white/35">
          Account
        </p>
        <div className="space-y-0.5">
          {secondaryNav.map((item) => (
            <NavItem
              key={item.href}
              {...item}
              active={pathname.startsWith(item.href)}
            />
          ))}
        </div>
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition hover:bg-white/[0.06]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-pink via-orange to-azure text-[10px] font-medium">
            AC
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-white">
              Acme Corp
            </span>
            <span className="block truncate text-[11px] text-white/40">
              Test mode
            </span>
          </span>
          <ChevronUpDown />
        </button>
      </div>
    </aside>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: (props: { active: boolean }) => JSX.Element;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={[
        "group flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] transition-colors",
        active
          ? "bg-white/[0.1] font-medium text-white"
          : "font-normal text-white/60 hover:bg-white/[0.05] hover:text-white/90",
      ].join(" ")}
    >
      <Icon active={active} />
      {label}
    </Link>
  );
}

function PassportMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M3.2 2.2h7.6c.66 0 1.2.54 1.2 1.2v7.2c0 .66-.54 1.2-1.2 1.2H3.2c-.66 0-1.2-.54-1.2-1.2V3.4c0-.66.54-1.2 1.2-1.2Z"
        stroke="white"
        strokeWidth="1.25"
      />
      <circle cx="7" cy="6.1" r="1.55" fill="white" />
      <path
        d="M4.2 10.3c.65-1.05 1.6-1.6 2.8-1.6s2.15.55 2.8 1.6"
        stroke="white"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden
    >
      <circle cx="6.2" cy="6.2" r="3.7" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9 9.2 11.5 11.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function ChevronUpDown() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden className="text-white/35">
      <path d="M3.5 4.25 6 2.5l2.5 1.75M3.5 7.75 6 9.5l2.5-1.75" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function iconClass(active: boolean) {
  return active ? "text-white" : "text-white/50 group-hover:text-white/80";
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={iconClass(active)}>
      <path d="M2.75 6.75 8 2.5l5.25 4.25V13a.75.75 0 0 1-.75.75H3.5A.75.75 0 0 1 2.75 13V6.75Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
      <path d="M6.25 13.75V9.25h3.5v4.5" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

function OrgsIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={iconClass(active)}>
      <path d="M2.75 4.25h4v3.5h-4v-3.5ZM9.25 4.25h4v3.5h-4v-3.5ZM2.75 9.75h4v3.5h-4v-3.5ZM9.25 9.75h4v3.5h-4v-3.5Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

function BillingIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={iconClass(active)}>
      <rect x="2.5" y="3.75" width="11" height="8.5" rx="1.25" stroke="currentColor" strokeWidth="1.25" />
      <path d="M2.5 6.5h11" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

function LogsIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={iconClass(active)}>
      <path d="M3.25 4.25h9.5M3.25 8h9.5M3.25 11.75h6" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

function SettingsIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={iconClass(active)}>
      <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M8 2.5v1.25M8 12.25V13.5M2.5 8h1.25M12.25 8H13.5M4.05 4.05l.88.88M11.07 11.07l.88.88M11.95 4.05l-.88.88M4.93 11.07l-.88.88"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}
