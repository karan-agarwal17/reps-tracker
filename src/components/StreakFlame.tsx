"use client";

import { useReducedMotion } from "@/lib/useReducedMotion";

interface StreakFlameProps {
  streak: number;
  active: boolean;
}

function getTier(streak: number) {
  if (streak >= 30) return { size: "h-7 w-6", speed: "0.6s", colors: "from-blue-400 to-cyan-300", glow: "shadow-blue-500/50", ember: true };
  if (streak >= 14) return { size: "h-6 w-5", speed: "0.8s", colors: "from-red-500 to-orange-400", glow: "shadow-red-500/40", ember: false };
  if (streak >= 7) return { size: "h-5 w-4", speed: "1.2s", colors: "from-orange-500 to-amber-400", glow: "shadow-orange-500/30", ember: false };
  return { size: "h-4 w-3", speed: "1.5s", colors: "from-amber-500 to-yellow-400", glow: "", ember: false };
}

export default function StreakFlame({ streak, active }: StreakFlameProps) {
  const reducedMotion = useReducedMotion();

  if (streak <= 0) return null;

  const tier = getTier(streak);

  return (
    <span
      className={`relative inline-block ${tier.size} ${!active ? "opacity-40" : ""}`}
      style={{ animationDuration: tier.speed }}
    >
      <span
        className={`absolute inset-0 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-t ${tier.colors} ${reducedMotion ? "" : "flame-flicker"} ${tier.glow ? `shadow-lg ${tier.glow}` : ""}`}
        style={{ animationDuration: tier.speed }}
      />
      {tier.ember && active && !reducedMotion && (
        <span
          className="absolute -top-1 left-1/2 h-1 w-1 rounded-full bg-cyan-300 ember-rise"
        />
      )}
    </span>
  );
}
