import type { Metric } from "@/lib/mock-data";

type MetricStripProps = {
  metrics: Metric[];
};

const toneClass = {
  positive: "text-success",
  negative: "text-danger",
  neutral: "text-ink-tertiary",
} as const;

/** Stripe-style horizontal metric strip inside a single card. */
export function MetricStrip({ metrics }: MetricStripProps) {
  return (
    <div className="ap-card overflow-hidden">
      <div className="flex flex-col xl:flex-row">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={[
              "flex-1 px-6 py-5",
              index > 0 ? "border-t border-border xl:border-t-0 xl:border-l" : "",
            ].join(" ")}
          >
            <p className="text-[13px] font-medium text-ink-tertiary">
              {metric.label}
            </p>
            <p className="mt-2 text-[26px] font-medium leading-none tracking-tightish text-ink tabular-nums">
              {metric.value}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={`text-[12px] font-medium ${toneClass[metric.changeTone]}`}
              >
                {metric.change}
              </span>
              <span className="text-[12px] text-ink-tertiary">{metric.hint}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
