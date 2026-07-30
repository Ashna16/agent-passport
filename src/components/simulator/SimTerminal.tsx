"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSimulation } from "@/lib/simulation-store";

export function SimTerminal() {
  const { logs } = useSimulation();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="flex h-full min-h-[260px] flex-col overflow-hidden rounded-[20px] border border-[#1C1333]/[0.08] bg-[#12141C] shadow-inner">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-pink" />
        <span className="h-2.5 w-2.5 rounded-full bg-orange" />
        <span className="h-2.5 w-2.5 rounded-full bg-azure" />
        <span className="ml-2 font-mono text-[11px] text-white/40">
          agent-passport · event stream
        </span>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-5">
        <AnimatePresence initial={false}>
          {logs.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className={toneClass(log.tone)}
            >
              <span className="mr-2 text-white/25">{log.ts}</span>
              <span>{log.line}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={endRef} />
      </div>
    </div>
  );
}

function toneClass(tone?: string) {
  switch (tone) {
    case "ok":
      return "text-emerald-400";
    case "warn":
      return "text-orange";
    case "danger":
      return "text-pink";
    case "info":
      return "text-[#7BA0FF]";
    default:
      return "text-white/70";
  }
}
