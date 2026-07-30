import { StatusPill } from "@/components/ui/StatusPill";
import type { SeatRow } from "@/lib/mock-data";

type SeatTableProps = {
  rows: SeatRow[];
};

export function SeatTable({ rows }: SeatTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse">
        <thead>
          <tr className="border-b border-border">
            <th className="ap-table-head pb-3 pr-4 font-medium">Agent</th>
            <th className="ap-table-head pb-3 pr-4 font-medium">Organization</th>
            <th className="ap-table-head pb-3 pr-4 font-medium">Scope</th>
            <th className="ap-table-head pb-3 pr-4 font-medium">Status</th>
            <th className="ap-table-head pb-3 pr-4 font-medium">Last active</th>
            <th className="ap-table-head pb-3 text-right font-medium">Cost / mo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-border last:border-0 transition-colors hover:bg-surface/80"
            >
              <td className="py-3.5 pr-4">
                <p className="text-[13px] font-medium text-ink">{row.agent}</p>
                <p className="mt-0.5 font-mono text-2xs text-ink-tertiary">
                  {row.id}
                </p>
              </td>
              <td className="ap-table-cell py-3.5 pr-4">{row.org}</td>
              <td className="py-3.5 pr-4">
                <code className="rounded-[4px] bg-surface px-1.5 py-0.5 font-mono text-2xs text-ink-secondary">
                  {row.scope}
                </code>
              </td>
              <td className="py-3.5 pr-4">
                <StatusPill status={row.status} />
              </td>
              <td className="ap-table-cell py-3.5 pr-4">{row.lastActive}</td>
              <td className="py-3.5 text-right text-[13px] font-medium tabular-nums text-ink">
                {row.monthlyCost}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
