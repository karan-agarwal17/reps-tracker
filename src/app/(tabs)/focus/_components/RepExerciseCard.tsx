"use client";

import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";
import TappableNumber from "@/components/ui/TappableNumber";
import { hapticLight } from "@/lib/haptics";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface RepExerciseCardProps {
  exercise: {
    id: string;
    name: string;
    todayReps: number;
    dailyGoal: number;
  };
  isFutureDate: boolean;
  onNavigate: () => void;
  onQuickReps: (exerciseId: string, currentReps: number, delta: number) => void;
}

export default function RepExerciseCard({
  exercise,
  isFutureDate,
  onNavigate,
  onQuickReps,
}: RepExerciseCardProps) {
  const isComplete =
    !isFutureDate && exercise.dailyGoal > 0 && exercise.todayReps >= exercise.dailyGoal;
  const progress =
    exercise.dailyGoal > 0
      ? Math.min(100, (exercise.todayReps / exercise.dailyGoal) * 100)
      : 0;

  return (
    <motion.div variants={staggerItem}>
      <GlassPanel
        as="button"
        onClick={onNavigate}
        className="w-full rounded-[var(--r-lg)] p-4 text-left"
      >
        <motion.div whileTap={{ scale: 0.97 }}>
          {/* Top row: name + controls */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isComplete && (
                <div
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: "linear-gradient(135deg, var(--brand-warm), var(--brand-hot))",
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-3 w-3 text-white">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                </div>
              )}
              <p className={`text-base font-semibold truncate ${isComplete ? "text-green-600 dark:text-green-400" : "text-foreground"}`}>
                {exercise.name}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isFutureDate && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={(e) => { e.stopPropagation(); hapticLight(); onQuickReps(exercise.id, exercise.todayReps, -1); }}
                  disabled={exercise.todayReps <= 0}
                  className="flex h-10 w-10 items-center justify-center rounded-[var(--r-sm)] bg-red-500/10 text-red-500 transition-all disabled:opacity-25 dark:bg-red-500/15 dark:text-red-400"
                  aria-label={`Decrease ${exercise.name} reps`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                  </svg>
                </motion.button>
              )}
              {!isFutureDate && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={(e) => { e.stopPropagation(); hapticLight(); onQuickReps(exercise.id, exercise.todayReps, +1); }}
                  className="flex h-10 w-10 items-center justify-center rounded-[var(--r-sm)] bg-green-500/10 text-green-500 transition-all dark:bg-green-500/15 dark:text-green-400"
                  aria-label={`Increase ${exercise.name} reps`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </motion.button>
              )}
            </div>
          </div>

          {/* Bottom row: large number + progress */}
          <div className="mt-3 flex items-end justify-between">
            <div className={`tabular-nums ${
              isFutureDate
                ? "text-brand-hot"
                : isComplete
                ? "text-green-600 dark:text-green-400"
                : "text-foreground"
            }`}>
              {isFutureDate ? (
                <span className="text-2xl font-bold">{exercise.dailyGoal}<span className="ml-1 text-sm font-medium opacity-60">reps</span></span>
              ) : (
                <span className="inline-flex items-baseline gap-1">
                  <TappableNumber
                    value={exercise.todayReps}
                    onChange={(v) => onQuickReps(exercise.id, exercise.todayReps, v - exercise.todayReps)}
                    className="text-2xl px-0.5"
                    label={`${exercise.name} reps`}
                  />
                  <span className="text-sm font-medium text-muted-foreground/50">/ {exercise.dailyGoal}</span>
                </span>
              )}
            </div>

            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-muted-foreground/40 shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </div>

          {/* Progress bar */}
          {!isFutureDate && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progress}%`,
                  background: isComplete
                    ? "#22c55e"
                    : "linear-gradient(90deg, var(--brand-warm), var(--brand-hot))",
                }}
              />
            </div>
          )}
        </motion.div>
      </GlassPanel>
    </motion.div>
  );
}
