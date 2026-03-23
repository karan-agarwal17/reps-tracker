"use client";

import StreakFlame from "@/components/focus/StreakFlame";

interface StreakBadgesProps {
  repsStreak: number;
  workoutStreak: number;
  todayRepsComplete: boolean;
  todayWorkoutComplete: boolean;
  hasRepGoals: boolean;
  hasWorkoutSchedule: boolean;
}

export function StreakBadges({
  repsStreak,
  workoutStreak,
  todayRepsComplete,
  todayWorkoutComplete,
  hasRepGoals,
  hasWorkoutSchedule,
}: StreakBadgesProps) {
  // Only show badges if user has the respective goals
  const showReps = hasRepGoals;
  const showWorkout = hasWorkoutSchedule;

  if (!showReps && !showWorkout) {
    return null;
  }

  return (
    <div className="flex items-center gap-3">
      {/* Reps Streak Badge */}
      {showReps && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
            todayRepsComplete
              ? "bg-gradient-to-r from-blue-500/20 to-indigo-500/20 border border-blue-500/30"
              : repsStreak > 0
              ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30"
              : "bg-muted border border-border"
          }`}
        >
          {/* Dumbbell icon for reps */}
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full ${
              todayRepsComplete
                ? "bg-blue-500/20"
                : repsStreak > 0
                ? "bg-amber-500/20"
                : "bg-muted-foreground/10"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className={`h-4 w-4 ${
                todayRepsComplete
                  ? "text-blue-500"
                  : repsStreak > 0
                  ? "text-amber-500"
                  : "text-muted-foreground"
              }`}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3"
              />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Reps
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                todayRepsComplete
                  ? "text-blue-600 dark:text-blue-400"
                  : repsStreak > 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-muted-foreground"
              }`}
            >
              {repsStreak} {repsStreak === 1 ? "day" : "days"}
            </span>
          </div>
        </div>
      )}

      {/* Workout Streak Badge */}
      {showWorkout && (
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
            todayWorkoutComplete
              ? "bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30"
              : workoutStreak > 0
              ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30"
              : "bg-muted border border-border"
          }`}
        >
          {/* Fire icon for workout */}
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full ${
              todayWorkoutComplete
                ? "bg-green-500/20"
                : workoutStreak > 0
                ? "bg-amber-500/20"
                : "bg-muted-foreground/10"
            }`}
          >
            <StreakFlame streak={workoutStreak} active={todayWorkoutComplete} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Workout
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                todayWorkoutComplete
                  ? "text-green-600 dark:text-green-400"
                  : workoutStreak > 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-muted-foreground"
              }`}
            >
              {workoutStreak} {workoutStreak === 1 ? "day" : "days"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
