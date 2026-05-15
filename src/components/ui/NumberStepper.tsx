"use client";

import { motion } from "framer-motion";
import { springBouncy } from "@/lib/motion";
import { hapticLight } from "@/lib/haptics";
import AnimatedNumber from "./AnimatedNumber";

interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  unit?: string;
}

export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  label,
  unit,
}: NumberStepperProps) {
  const decrement = () => {
    const next = Math.max(min, value - step);
    if (next !== value) {
      hapticLight();
      onChange(next);
    }
  };

  const increment = () => {
    const next = Math.min(max, value + step);
    if (next !== value) {
      hapticLight();
      onChange(next);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {label && (
        <span className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
      )}
      <div className="flex items-center gap-4">
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          transition={springBouncy}
          onClick={decrement}
          disabled={value <= min}
          className="flex h-12 w-12 items-center justify-center rounded-[var(--r-md)] bg-[var(--surface-2)] text-foreground transition-all active:bg-[var(--surface-3)] disabled:opacity-30"
          aria-label="Decrease"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
          </svg>
        </motion.button>

        <div className="flex min-w-[80px] items-baseline justify-center gap-1">
          <AnimatedNumber
            value={value}
            className="text-4xl font-bold tracking-tight tabular-nums"
          />
          {unit && (
            <span className="text-sm font-medium text-muted-foreground">
              {unit}
            </span>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          transition={springBouncy}
          onClick={increment}
          disabled={value >= max}
          className="flex h-12 w-12 items-center justify-center rounded-[var(--r-md)] bg-[var(--surface-2)] text-foreground transition-all active:bg-[var(--surface-3)] disabled:opacity-30"
          aria-label="Increase"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </motion.button>
      </div>
    </div>
  );
}
