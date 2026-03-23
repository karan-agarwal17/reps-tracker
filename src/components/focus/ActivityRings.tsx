"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

interface ActivityRingsProps {
  repsProgress: number; // 0-1+ fraction
  gymDone: boolean;
  runDone: boolean;
  totalItems: number;
  completedItems: number;
  isFutureDate?: boolean;
  label?: string;
}

const OUTER_R = 54;
const MIDDLE_R = 42;
const INNER_R = 30;
const STROKE = 10;
const SIZE = 128;

const BLUE = "#3b82f6";
const PURPLE = "#a855f7";
const GREEN = "#22c55e";

function Ring({
  radius,
  progress,
  color,
  delay,
  reducedMotion,
}: {
  radius: number;
  progress: number;
  color: string;
  delay: number;
  reducedMotion: boolean;
}) {
  const circleRef = useRef<SVGCircleElement>(null);
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.min(progress, 1);
  const offset = circumference * (1 - clampedProgress);
  const isComplete = progress >= 1;

  useEffect(() => {
    const el = circleRef.current;
    if (!el) return;

    if (reducedMotion) {
      el.style.transition = "none";
      el.style.strokeDashoffset = String(offset);
      return;
    }

    // Start from full offset (empty), animate to target
    el.style.strokeDashoffset = String(circumference);
    const timer = setTimeout(() => {
      el.style.transition = `stroke-dashoffset 1s cubic-bezier(0.34, 1.56, 0.64, 1)`;
      el.style.strokeDashoffset = String(offset);
    }, delay);
    return () => clearTimeout(timer);
  }, [circumference, offset, delay, reducedMotion]);

  return (
    <>
      {/* Background track */}
      <circle
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        className="text-muted/50"
        opacity={0.15}
      />
      {/* Progress arc */}
      <circle
        ref={circleRef}
        cx={SIZE / 2}
        cy={SIZE / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference}
        transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        style={{
          filter: isComplete ? `drop-shadow(0 0 6px ${color})` : "none",
        }}
      />
    </>
  );
}

export default function ActivityRings({
  repsProgress,
  gymDone,
  runDone,
  totalItems,
  completedItems,
  isFutureDate = false,
  label,
}: ActivityRingsProps) {
  const reducedMotion = useReducedMotion();
  const allComplete = totalItems > 0 && completedItems === totalItems && !isFutureDate;

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
          <Ring radius={OUTER_R} progress={isFutureDate ? 0 : repsProgress} color={BLUE} delay={0} reducedMotion={reducedMotion} />
          <Ring radius={MIDDLE_R} progress={isFutureDate ? 0 : gymDone ? 1 : 0} color={PURPLE} delay={150} reducedMotion={reducedMotion} />
          <Ring radius={INNER_R} progress={isFutureDate ? 0 : runDone ? 1 : 0} color={GREEN} delay={300} reducedMotion={reducedMotion} />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex items-center justify-center">
          {allComplete ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
              className="h-7 w-7 text-green-500"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          ) : (
            <span className="text-lg font-bold tabular-nums">
              {isFutureDate ? totalItems : `${completedItems}/${totalItems}`}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-muted-foreground">
          {isFutureDate
            ? `${totalItems} ${totalItems === 1 ? "goal" : "goals"} scheduled`
            : label || `${completedItems} of ${totalItems} complete`}
        </p>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: BLUE }} />
            Reps
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: PURPLE }} />
            Gym
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: GREEN }} />
            Run
          </span>
        </div>
      </div>
    </div>
  );
}
