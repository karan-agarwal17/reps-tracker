"use client";

import { useState, useEffect, useCallback, useRef, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocalDate, getDaysLeftInYear } from "@/hooks/useLocalDate";
import { useExerciseDetail } from "@/hooks/data";
import { Skeleton } from "@/components/ui/Skeleton";
import TappableNumber from "@/components/ui/TappableNumber";
import { getHumanError } from "@/lib/errors";
import { hapticLight } from "@/lib/haptics";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function ExerciseDetailPage({ params }: PageProps) {
  const { id: exerciseId } = use(params);
  const router = useRouter();
  const localDate = useLocalDate();

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [error] = useState<string | null>(null);

  // Local state for instant UI updates
  const [localTodayReps, setLocalTodayReps] = useState<number | null>(null);
  const [localWeekReps, setLocalWeekReps] = useState<number | null>(null);
  const [localYearReps, setLocalYearReps] = useState<number | null>(null);

  const pendingSaveRef = useRef<number | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const {
    data,
    isLoading,
    error: fetchError,
    updateReps,
    refresh,
  } = useExerciseDetail(exerciseId, selectedYear);

  // Sync local state with SWR data when it changes (skip if a save is pending)
  useEffect(() => {
    if (!data) return;
    if (pendingSaveRef.current !== null) return;
    queueMicrotask(() => {
      setLocalTodayReps(data.todayReps);
      setLocalWeekReps(data.weekReps);
      setLocalYearReps(data.yearReps);
    });
  }, [data]);

  // Use local state if set, otherwise fall back to SWR data
  const todayReps = localTodayReps ?? data?.todayReps ?? 0;
  const weekReps = localWeekReps ?? data?.weekReps ?? 0;
  const yearReps = localYearReps ?? data?.yearReps ?? 0;
  const exercise = data?.exercise ?? null;
  const goal = data?.goal ?? null;

  const updateTodayReps = useCallback(
    (newReps: number) => {
      if (newReps < 0) return;

      const oldTodayReps = todayReps;
      const diff = newReps - oldTodayReps;

      // Instant local UI update
      setLocalTodayReps(newReps);
      if (selectedYear === currentYear) {
        setLocalWeekReps((prev) => Math.max(0, (prev ?? 0) + diff));
        setLocalYearReps((prev) => Math.max(0, (prev ?? 0) + diff));
      }

      pendingSaveRef.current = newReps;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Debounced save to server
      saveTimeoutRef.current = setTimeout(async () => {
        const valueToSave = pendingSaveRef.current;
        if (valueToSave === null) return;

        const { error } = await updateReps(valueToSave);
        if (error) {
          // Revert on error
          setLocalTodayReps(oldTodayReps);
          if (selectedYear === currentYear) {
            setLocalWeekReps((prev) => Math.max(0, (prev ?? 0) - diff));
            setLocalYearReps((prev) => Math.max(0, (prev ?? 0) - diff));
          }
        }
        pendingSaveRef.current = null;
      }, 300);
    },
    [todayReps, selectedYear, currentYear, updateReps]
  );

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const calculateDailyGoal = (): number => {
    if (!goal) return 0;

    const remaining = Math.max(0, goal.goal_reps - yearReps);
    if (remaining === 0) return 0;

    if (selectedYear !== currentYear) {
      const totalDaysInYear = 365 + (selectedYear % 4 === 0 ? 1 : 0);
      return Math.ceil(remaining / totalDaysInYear);
    }

    const daysLeft = getDaysLeftInYear(localDate);
    if (daysLeft <= 0) return remaining;

    return Math.ceil(remaining / daysLeft);
  };

  const dailyGoal = calculateDailyGoal();
  const remainingReps = goal ? Math.max(0, goal.goal_reps - yearReps) : 0;
  const progressPercentage = goal
    ? Math.min(100, Math.round((yearReps / goal.goal_reps) * 100))
    : 0;

  if (isLoading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-7 w-40" />
        </div>
        <Skeleton className="h-12 w-40 mx-auto" />
        <Skeleton className="h-48 rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  if ((fetchError || error) && !exercise) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {getHumanError(fetchError || error)}
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => refresh()}
            className="text-sm font-medium text-primary hover:underline"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-sm text-muted-foreground hover:underline"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (!exercise) return null;

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Go back"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h1 className="flex-1 text-xl font-semibold">{exercise.name}</h1>
      </header>

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setSelectedYear((y) => y - 1)}
          disabled={selectedYear <= currentYear - 1}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Previous year"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <span className="min-w-[80px] text-center text-xl font-bold">{selectedYear}</span>
        <button
          type="button"
          onClick={() => setSelectedYear((y) => y + 1)}
          disabled={selectedYear >= currentYear}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Next year"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {selectedYear === currentYear && (
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-2 text-center text-sm font-medium text-muted-foreground">
            Today ({localDate})
          </h2>
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => { hapticLight(); updateTodayReps(todayReps - 1); }}
              disabled={todayReps <= 0}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700 transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-950 dark:text-red-300 sm:h-16 sm:w-16"
              aria-label="Decrease reps"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-8 w-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
              </svg>
            </button>
            <div className="text-center">
              <TappableNumber
                value={todayReps}
                onChange={updateTodayReps}
                className="text-5xl text-foreground px-2 py-1"
                label="reps"
              />
              <span className="block text-sm text-muted-foreground">reps</span>
            </div>
            <button
              type="button"
              onClick={() => { hapticLight(); updateTodayReps(todayReps + 1); }}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700 transition-all active:scale-95 dark:bg-green-950 dark:text-green-300 sm:h-16 sm:w-16"
              aria-label="Increase reps"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-8 w-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </button>
          </div>
          {dailyGoal > 0 && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Daily target:{" "}
              <span className={todayReps >= dailyGoal ? "text-green-600 dark:text-green-400" : "text-primary"}>
                {dailyGoal} reps
              </span>
              {todayReps >= dailyGoal && " (met!)"}
            </p>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{selectedYear} Goal</h2>
        </div>

        {goal ? (
          <div className="space-y-4">
            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">
                  {yearReps.toLocaleString()} / {goal.goal_reps.toLocaleString()} ({progressPercentage}%)
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progressPercentage} aria-valuemin={0} aria-valuemax={100}>
                <div className={`h-full transition-all duration-300 ${progressPercentage >= 100 ? "bg-green-500" : "bg-primary"}`} style={{ width: `${progressPercentage}%` }} />
              </div>
              {progressPercentage >= 100 && (
                <p className="text-center text-sm font-medium text-green-600 dark:text-green-400">
                  Goal achieved! Keep going!
                </p>
              )}
            </div>

            {/* Stats grid */}
            <div className={`grid gap-3 ${selectedYear === currentYear ? "grid-cols-3" : "grid-cols-2"}`}>
              {selectedYear === currentYear && (
                <div className="rounded-lg bg-muted/50 p-3 text-center">
                  <p className="text-xs text-muted-foreground">This Week</p>
                  <p className="text-xl font-bold tabular-nums">{weekReps.toLocaleString()}</p>
                </div>
              )}
              <div className="rounded-lg bg-muted/50 p-3 text-center">
                <p className="text-xs text-muted-foreground">{selectedYear} Total</p>
                <p className="text-xl font-bold tabular-nums">{yearReps.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3 text-center">
                <p className="text-xs text-muted-foreground">Remaining</p>
                <p className="text-xl font-bold tabular-nums">{remainingReps.toLocaleString()}</p>
              </div>
            </div>

            {/* Daily target info */}
            {selectedYear === currentYear && remainingReps > 0 && (
              <div className="rounded-lg bg-muted/50 px-3 py-2 text-center text-sm text-muted-foreground">
                <span className="font-medium text-primary">{dailyGoal} reps/day</span> needed to reach your goal
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            No goal set for this exercise.
          </p>
        )}

        <Link
          href={`/progress/goals/reps/${exerciseId}`}
          className="mt-4 block w-full rounded-xl border border-border py-3 text-center font-medium transition-colors hover:bg-muted"
        >
          {goal ? "Edit Goal" : "Set Goal"}
        </Link>
      </section>
    </div>
  );
}
