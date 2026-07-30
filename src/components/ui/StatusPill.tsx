import { statusStyles, type StatusKey } from "@/lib/design-tokens";

type StatusPillProps = {
  status: StatusKey;
  label?: string;
};

export function StatusPill({ status, label }: StatusPillProps) {
  const style = statusStyles[status];

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-bold leading-none"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: style.dot }}
      />
      {label ?? style.label}
    </span>
  );
}
