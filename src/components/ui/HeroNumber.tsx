"use client";

import AnimatedNumber from "./AnimatedNumber";

interface HeroNumberProps {
  value: number;
  unit?: string;
  className?: string;
}

export function HeroNumber({ value, unit, className = "" }: HeroNumberProps) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <AnimatedNumber
        value={value}
        className="text-5xl font-bold tracking-tighter tabular-nums"
      />
      {unit && (
        <span className="text-lg font-medium text-muted-foreground">
          {unit}
        </span>
      )}
    </span>
  );
}
