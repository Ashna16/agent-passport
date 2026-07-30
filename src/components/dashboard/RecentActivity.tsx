import type { ActivityItem } from "@/lib/mock-data";

type RecentActivityProps = {
  items: ActivityItem[];
};

const sourceStyles = {
  auth0: {
    label: "Auth0",
    className: "text-orange bg-orange-soft",
  },
  passport: {
    label: "Passport",
    className: "text-pink bg-pink-soft",
  },
  stripe: {
    label: "Stripe",
    className: "text-azure bg-azure-soft",
  },
} as const;

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <ul>
      {items.map((item, index) => {
        const source = sourceStyles[item.source];

        return (
          <li
            key={item.id}
            className={[
              "flex gap-3 py-3.5",
              index < items.length - 1 ? "border-b border-border" : "",
            ].join(" ")}
          >
            <div className="pt-0.5">
              <span
                className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium tracking-[0.02em] ${source.className}`}
              >
                {source.label}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate font-mono text-[12.5px] font-medium text-ink">
                  {item.title}
                </p>
                <time className="shrink-0 font-mono text-2xs tabular-nums text-ink-tertiary">
                  {item.time}
                </time>
              </div>
              <p className="mt-1 text-[13px] leading-5 text-ink-secondary">
                {item.detail}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
