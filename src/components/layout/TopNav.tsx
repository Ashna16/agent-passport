"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Demo" },
  { href: "/details", label: "Details" },
  { href: "/organizations", label: "Orgs" },
  { href: "/billing", label: "Billing" },
  { href: "/logs", label: "Logs" },
] as const;

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 px-1 py-3">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25 shadow-sm backdrop-blur-md ring-1 ring-white/40">
          <PassportMark />
        </span>
        <span className="hidden text-[15px] font-bold tracking-snug text-white sm:inline">
          Agent Passport
        </span>
      </Link>

      <nav className="flex items-center gap-1 sm:gap-2">
        {nav.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-full px-3 py-2 text-[13px] font-medium transition sm:px-4",
                active
                  ? "bg-white/25 text-white"
                  : "text-white/85 hover:bg-white/15 hover:text-white",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

function PassportMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden>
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
