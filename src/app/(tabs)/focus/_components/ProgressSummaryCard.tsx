"use client";

import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";

interface ProgressSummaryCardProps {
  completedItems: number;
  totalItems: number;
  overallProgress: number;
  allComplete: boolean;
  isFutureDate: boolean;
  isToday: boolean;
}

export default function ProgressSummaryCard({
  completedItems,
  totalItems,
  overallProgress,
  allComplete,
  isFutureDate,
  isToday,
}: ProgressSummaryCardProps) {
  const circumference = 2 * Math.PI * 26;

  return (
    <motion.div
      variants={staggerItem}
      className={`relative overflow-hidden rounded-2xl p-5 transition-colors duration-500 ${
        allComplete
          ? "bg-gradient-to-br from-green-500 to-emerald-600"
          : "bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800"
      }`}
    >
      {/* Subtle decorative circle */}
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/[0.07]" />
      <div className="absolute -right-2 top-8 h-16 w-16 rounded-full bg-white/[0.05]" />

      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">
            {isFutureDate
              ? "Scheduled"
              : allComplete
              ? "All done"
              : isToday
              ? "Today's progress"
              : "Logged"
            }
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-white">
            {completedItems}<span className="text-lg font-medium text-white/50"> / {totalItems}</span>
          </p>
        </div>

        {/* Circular progress ring */}
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
            <circle
              cx="32" cy="32" r="26"
              fill="none"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="6"
            />
            <circle
              cx="32" cy="32" r="26"
              fill="none"
              stroke="white"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - (isFutureDate ? 0 : Math.min(overallProgress, 1)))}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {allComplete ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-6 w-6 text-white">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            ) : (
              <span className="text-sm font-bold text-white">
                {isFutureDate ? "0" : Math.round(overallProgress * 100)}%
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
