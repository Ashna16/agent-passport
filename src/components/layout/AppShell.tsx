import type { ReactNode } from "react";
import { TopNav } from "./TopNav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="ap-shell">
      <div className="ap-hero-band" aria-hidden />
      <div className="relative z-10 mx-auto w-full max-w-content px-5 pb-16 pt-5 sm:px-8">
        <TopNav />
        <div className="relative mt-2">{children}</div>
      </div>
    </div>
  );
}
