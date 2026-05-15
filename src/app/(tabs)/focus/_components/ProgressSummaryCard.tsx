"use client";

import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { ActivityRings } from "@/components/ui/ActivityRings";
import { HeroNumber } from "@/components/ui/HeroNumber";

interface ProgressSummaryCardProps {
  completedItems: number;
  totalItems: number;
  overallProgress: number;
  allComplete: boolean;
  isFutureDate: boolean;
  isToday: boolean;
  repsProgress?: number;
  gymProgress?: number;
  runProgress?: number;
}

export default function ProgressSummaryCard({
  completedItems,
  totalItems,
  overallProgress,
  allComplete,
  isFutureDate,
  isToday,
  repsProgress = 0,
  gymProgress = 0,
  runProgress = 0,
}: ProgressSummaryCardProps) {
  const rings = [
    {
      value: isFutureDate ? 0 : repsProgress,
      max: 1,
      colors: ["#ff8a3c", "#ff4d6d"] as [string, string],
    },
    {
      value: isFutureDate ? 0 : gymProgress,
      max: 1,
      colors: ["#ff4d6d", "#a855f7"] as [string, string],
    },
    {
      value: isFutureDate ? 0 : runProgress,
      max: 1,
      colors: ["#a855f7", "#6366f1"] as [string, string],
    },
  ];

  const hasDetailedProgress = repsProgress > 0 || gymProgress > 0 || runProgress > 0;

  return (
    <motion.div variants={staggerItem}>
      <GlassPanel
        className={`rounded-[var(--r-xl)] p-6 transition-colors duration-500 ${
          allComplete
            ? "ring-1 ring-green-500/30"
            : ""
        }`}
      >
        <div className="relative flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground">
              {isFutureDate
                ? "Scheduled"
                : allComplete
                ? "All done"
                : isToday
                ? "Today's progress"
                : "Logged"}
            </p>
            <div className="mt-2">
              <HeroNumber value={completedItems} />
              <span className="ml-1 text-lg font-medium text-muted-foreground/50">
                / {totalItems}
              </span>
            </div>
            {allComplete && (
              <p className="mt-1 text-sm font-medium text-green-500">
                Crushed it
              </p>
            )}
          </div>

          {hasDetailedProgress ? (
            <ActivityRings rings={rings} size={96} strokeWidth={8}>
              {allComplete ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.5}
                  stroke="currentColor"
                  className="h-6 w-6 text-green-500"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4.5 12.75 6 6 9-13.5"
                  />
                </svg>
              ) : (
                <span className="text-xs font-bold text-muted-foreground">
                  {isFutureDate ? "0" : Math.round(overallProgress * 100)}%
                </span>
              )}
            </ActivityRings>
          ) : (
            <div className="relative h-20 w-20">
              <svg
                viewBox="0 0 64 64"
                className="h-full w-full -rotate-90"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="var(--surface-2)"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke={allComplete ? "#22c55e" : "url(#ring-progress)"}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={
                    2 * Math.PI * 26 * (1 - (isFutureDate ? 0 : Math.min(overallProgress, 1)))
                  }
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="ring-progress" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--brand-warm)" />
                    <stop offset="100%" stopColor="var(--brand-hot)" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                {allComplete ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.5}
                    stroke="currentColor"
                    className="h-6 w-6 text-green-500"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                ) : (
                  <span className="text-sm font-bold text-muted-foreground">
                    {isFutureDate ? "0" : Math.round(overallProgress * 100)}%
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </GlassPanel>
    </motion.div>
  );
}
