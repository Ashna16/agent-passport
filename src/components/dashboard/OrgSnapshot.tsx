import type { OrgSummary } from "@/lib/mock-data";

type OrgSnapshotProps = {
  orgs: OrgSummary[];
};

export function OrgSnapshot({ orgs }: OrgSnapshotProps) {
  return (
    <div className="divide-y divide-border">
      {orgs.map((org) => {
        const utilization = Math.round((org.activeSeats / org.seats) * 100);

        return (
          <div key={org.id} className="py-4 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink">{org.name}</p>
                <p className="mt-1 truncate font-mono text-2xs text-ink-tertiary">
                  {org.scope}
                </p>
              </div>
              <p className="shrink-0 text-[13px] tabular-nums text-ink">
                <span className="font-medium">{org.activeSeats}</span>
                <span className="text-ink-tertiary"> / {org.seats}</span>
              </p>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#EEF2F7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink via-orange to-azure"
                style={{ width: `${utilization}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-2xs text-ink-tertiary">
              <span>{org.idleSeats} idle seats</span>
              <span>Synced {org.lastSync}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
