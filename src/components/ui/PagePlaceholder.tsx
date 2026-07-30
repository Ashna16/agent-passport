import type { ReactNode } from "react";

type PlaceholderProps = {
  title: string;
  body: string;
};

export function PagePlaceholder({ title, body }: PlaceholderProps) {
  return (
    <div className="pt-10">
      <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/70">
        Agent Passport
      </p>
      <h1 className="mt-2 text-[40px] font-bold tracking-tightish text-white sm:text-[48px]">
        {title}
      </h1>
      <p className="mt-3 max-w-lg text-[15px] leading-6 text-white/85">{body}</p>
      <div className="ap-glass mt-8 px-6 py-10 text-[14px] text-ink-secondary">
        This screen is scaffolded in the new visual system. Full UI comes next.
      </div>
    </div>
  );
}

export function SoftCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`ap-card ${className}`.trim()}>{children}</div>;
}
