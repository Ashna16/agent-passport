"use client";

import { Suspense } from "react";
import FigmaPlanClient from "./FigmaPlanClient";

export default function FigmaPlanPage() {
  return (
    <Suspense
      fallback={
        <main className="pb-16 pt-8">
          <p className="text-[14px] text-[#8E88A3]">Loading Figma plan…</p>
        </main>
      }
    >
      <FigmaPlanClient />
    </Suspense>
  );
}
