"use client";

import { motion, useSpring, useMotionValueEvent } from "framer-motion";
import { useEffect, useState } from "react";

/** Odometer-style rolling currency counter (Stripe-dashboard feel). */
export function SavingsOdometer({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const spring = useSpring(value, { stiffness: 90, damping: 20, mass: 0.6 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useMotionValueEvent(spring, "change", (v) => {
    setDisplay(Math.round(v));
  });

  const formatted = display.toLocaleString("en-US");

  return (
    <span className={className}>
      $
      <span className="inline-flex overflow-hidden">
        {formatted.split("").map((ch, i) =>
          ch === "," ? (
            <span key={`c-${i}`} className="px-[1px]">
              ,
            </span>
          ) : (
            <Digit key={`${i}-${ch}-${formatted.length}`} digit={ch} />
          )
        )}
      </span>
      <span className="text-[0.45em] font-semibold opacity-70">/mo</span>
    </span>
  );
}

function Digit({ digit }: { digit: string }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-baseline">
      <motion.span
        key={digit}
        initial={{ y: "60%", opacity: 0.35 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="absolute inset-x-0 top-0 text-center tabular-nums"
      >
        {digit}
      </motion.span>
    </span>
  );
}
