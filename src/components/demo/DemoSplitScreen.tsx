"use client";

import { LiveBillingPanel } from "./LiveBillingPanel";
import { PipelinePanel } from "./PipelinePanel";

/** Primary demo screen — fixed 50/50 split. */
export function DemoSplitScreen() {
  return (
    <div className="grid min-h-[560px] grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
      <LiveBillingPanel />
      <PipelinePanel />
    </div>
  );
}
