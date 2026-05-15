"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { springOvershoot } from "@/lib/motion";
import { useReducedMotion } from "@/lib/useReducedMotion";

interface Ring {
  value: number;
  max: number;
  colors: [string, string];
}

interface ActivityRingsProps {
  rings: Ring[];
  size?: number;
  strokeWidth?: number;
  children?: ReactNode;
}

export function ActivityRings({
  rings,
  size = 120,
  strokeWidth = 10,
  children,
}: ActivityRingsProps) {
  const reduced = useReducedMotion();
  const center = size / 2;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <defs>
          {rings.map((ring, i) => (
            <linearGradient
              key={`grad-${i}`}
              id={`ring-grad-${i}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={ring.colors[0]} />
              <stop offset="100%" stopColor={ring.colors[1]} />
            </linearGradient>
          ))}
        </defs>

        {rings.map((ring, i) => {
          const radius =
            center - strokeWidth / 2 - i * (strokeWidth + 4);
          const circumference = 2 * Math.PI * radius;
          const progress = ring.max > 0 ? Math.min(ring.value / ring.max, 1) : 0;
          const offset = circumference * (1 - progress);

          return (
            <g key={i}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth={strokeWidth}
              />
              <motion.circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={`url(#ring-grad-${i})`}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={
                  reduced
                    ? { strokeDashoffset: offset }
                    : { strokeDashoffset: circumference }
                }
                animate={{ strokeDashoffset: offset }}
                transition={reduced ? { duration: 0 } : springOvershoot}
              />
            </g>
          );
        })}
      </svg>

      {children && (
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
