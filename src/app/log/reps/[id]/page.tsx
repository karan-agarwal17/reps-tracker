"use client";

import { useState, useEffect, useCallback, useRef, use } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  useLocalDate,
  getDaysLeftInYear,
  getWeekStartDate,
} from "@/hooks/useLocalDate";
import type { Exercise, Goal } from "@/lib/supabase/types";
import { Skeleton } from "@/components/Skeleton";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function ExerciseDetailPage({ params }: PageProps) {
  const { id: exerciseId } = use(params);
  const searchParams = useSearchParams();
  const fromGoals = searchParams.get("from") === "goals";
  const backUrl = fromGoals ? "/progress" : "/log/reps";
  const { user } = useAuth();
  const localDate = useLocalDate();

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [todayReps, setTodayReps] = useState(0);
  const [weekReps, setWeekReps] = useState(0);
  const [yearReps, setYearReps] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [goalInput, setGoalInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingGoal, setSavingGoal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendingSaveRef = useRef<number | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchExercise = useCallback(async () => {
    if (!user) return;

    const { data, error: fetchError } = await supabase
      .from("exercises")
      .select("*")
      .eq("id", exerciseId)
      .eq("user_id", user.id)
      .single();

    if (fetchError) throw fetchError;
    setExercise(data);
  }, [user, exerciseId]);

  const fetchTodayReps = useCallback(async () => {
    if (!user) return;

    const { data, error: fetchError } = await supabase
      .from("daily_totals")
      .select("reps")
      .eq("user_id", user.id)
      .eq("exercise_id", exerciseId)
      .eq("log_date", localDate)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") throw fetchError;
    setTodayReps(data?.reps || 0);
  }, [user, exerciseId, localDate]);

  const fetchWeekReps = useCallback(async () => {
    if (!user) return;

    if (selectedYear !== currentYear) {
      setWeekReps(0);
      return;
    }

    const weekStart = getWeekStartDate(localDate);

    const { data, error: fetchError } = await supabase
      .from("daily_totals")
      .select("reps")
      .eq("user_id", user.id)
      .eq("exercise_id", exerciseId)
      .gte("log_date", weekStart)
      .lte("log_date", localDate);

    if (fetchError) throw fetchError;

    const total = data?.reduce((sum, row) => sum + row.reps, 0) || 0;
    setWeekReps(total);
  }, [user, exerciseId, localDate, selectedYear, currentYear]);

  const fetchYearReps = useCallback(async () => {
    if (!user) return;

    const yearStart = `${selectedYear}-01-01`;
    const yearEnd = `${selectedYear}-12-31`;

    const { data, error: fetchError } = await supabase
      .from("daily_totals")
      .select("reps")
      .eq("user_id", user.id)
      .eq("exercise_id", exerciseId)
      .gte("log_date", yearStart)
      .lte("log_date", yearEnd);

    if (fetchError) throw fetchError;

    const total = data?.reduce((sum, row) => sum + row.reps, 0) || 0;
    setYearReps(total);
  }, [user, exerciseId, selectedYear]);

  const fetchGoal = useCallback(async () => {
    if (!user) return;

    const { data, error: fetchError } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .eq("exercise_id", exerciseId)
      .eq("year", selectedYear)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") throw fetchError;
    setGoal(data || null);
    setGoalInput(data?.goal_reps?.toString() || "");
  }, [user, exerciseId, selectedYear]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        await fetchExercise();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load exercise");
      }
      setLoading(false);
    };
    init();
  }, [fetchExercise]);

  useEffect(() => {
    if (!exercise) return;

    const fetchData = async () => {
      try {
        await Promise.all([
          fetchTodayReps(),
          fetchWeekReps(),
          fetchYearReps(),
          fetchGoal(),
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      }
    };
    fetchData();
  }, [exercise, selectedYear, fetchTodayReps, fetchWeekReps, fetchYearReps, fetchGoal]);

  const updateTodayReps = useCallback(
    (newReps: number) => {
      if (!user || newReps < 0) return;

      const oldTodayReps = todayReps;
      const diff = newReps - oldTodayReps;
      setTodayReps(newReps);

      if (selectedYear === currentYear) {
        setWeekReps((prev) => Math.max(0, prev + diff));
        setYearReps((prev) => Math.max(0, prev + diff));
      }

      pendingSaveRef.current = newReps;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(async () => {
        const valueToSave = pendingSaveRef.current;
        if (valueToSave === null) return;

        try {
          const { error: upsertError } = await supabase
            .from("daily_totals")
            .upsert(
              {
                user_id: user.id,
                exercise_id: exerciseId,
                log_date: localDate,
                reps: valueToSave,
              },
              { onConflict: "user_id,exercise_id,log_date" }
            );

          if (upsertError) {
            console.error("Failed to save:", upsertError);
            setTodayReps(oldTodayReps);
            if (selectedYear === currentYear) {
              setWeekReps((prev) => Math.max(0, prev - diff));
              setYearReps((prev) => Math.max(0, prev - diff));
            }
          }
        } catch (err) {
          console.error("Failed to save:", err);
        }
        pendingSaveRef.current = null;
      }, 300);
    },
    [user, exerciseId, localDate, todayReps, selectedYear, currentYear]
  );

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const saveGoal = async () => {
    if (!user) return;

    const goalReps = parseInt(goalInput, 10);
    if (isNaN(goalReps) || goalReps < 0) return;

    setSavingGoal(true);

    try {
      const { error: upsertError } = await supabase.from("goals").upsert(
        {
          user_id: user.id,
          exercise_id: exerciseId,
          year: selectedYear,
          goal_reps: goalReps,
        },
        { onConflict: "user_id,exercise_id,year" }
      );

      if (upsertError) throw upsertError;
      await fetchGoal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save goal");
    }

    setSavingGoal(false);
  };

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

  if (loading) {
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

  if (error || !exercise) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error || "Exercise not found"}
        </div>
        <Link href={backUrl} className="text-sm text-primary hover:underline">
          {fromGoals ? "Back to goals" : "Back to exercises"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Link
          href={backUrl}
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={fromGoals ? "Back to goals" : "Back to exercises"}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </Link>
        <h1 className="flex-1 text-xl font-semibold">{exercise.name}</h1>
      </header>

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setSelectedYear((y) => y - 1)}
          disabled={selectedYear <= 2020}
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
          disabled={selectedYear >= 2100}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Next year"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {!fromGoals && goal && selectedYear === currentYear && (
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="text-muted-foreground">Today</p>
              <p className="text-2xl font-bold tabular-nums">{todayReps}</p>
              {dailyGoal > 0 && (
                <p className="text-xs text-muted-foreground">Target: {dailyGoal}/day</p>
              )}
            </div>
            <div>
              <p className="text-muted-foreground">This Week</p>
              <p className="text-2xl font-bold tabular-nums">{weekReps}</p>
              {dailyGoal > 0 && (
                <p className="text-xs text-muted-foreground">Goal: {dailyGoal * 7}</p>
              )}
            </div>
            <div>
              <p className="text-muted-foreground">{currentYear} Total</p>
              <p className="text-2xl font-bold tabular-nums">{yearReps.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Goal: {goal.goal_reps.toLocaleString()}</p>
            </div>
          </div>
          {yearReps < goal.goal_reps && (
            <div className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {remainingReps.toLocaleString()} reps remaining · {dailyGoal} reps/day needed
            </div>
          )}
        </section>
      )}

      {selectedYear === currentYear && (
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-2 text-center text-sm font-medium text-muted-foreground">
            Today ({localDate})
          </h2>
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => updateTodayReps(todayReps - 1)}
              disabled={todayReps <= 0}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-700 transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-950 dark:text-red-300"
              aria-label="Decrease reps"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-8 w-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
              </svg>
            </button>
            <div className="text-center">
              <span className="block text-5xl font-bold tabular-nums text-foreground">{todayReps}</span>
              <span className="text-sm text-muted-foreground">reps</span>
            </div>
            <button
              type="button"
              onClick={() => updateTodayReps(todayReps + 1)}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700 transition-all active:scale-95 dark:bg-green-950 dark:text-green-300"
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

      <div className="grid grid-cols-2 gap-4">
        {selectedYear === currentYear && (
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">This Week</h3>
            <p className="text-2xl font-bold tabular-nums text-foreground">{weekReps.toLocaleString()}</p>
          </div>
        )}
        <div className={`rounded-xl border border-border bg-card p-4 ${selectedYear !== currentYear ? "col-span-2" : ""}`}>
          <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{selectedYear} Total</h3>
          <p className="text-2xl font-bold tabular-nums text-foreground">{yearReps.toLocaleString()}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{selectedYear} Goal</h2>
          {!fromGoals && goal && (
            <Link href={`/log/reps/${exerciseId}?from=goals`} className="text-sm text-primary hover:underline">
              Edit Goal
            </Link>
          )}
        </div>

        {fromGoals && (
          <div className="mb-4 flex gap-2">
            <input
              type="number"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="e.g., 10000"
              min="0"
              inputMode="numeric"
              className="h-12 min-w-0 flex-1 appearance-none rounded-xl border border-border bg-background px-4 text-base tabular-nums text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              aria-label="Goal reps"
            />
            <button
              type="button"
              onClick={saveGoal}
              disabled={savingGoal || !goalInput || goalInput === goal?.goal_reps?.toString()}
              className="flex h-12 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingGoal ? "..." : goal ? "Update" : "Set"}
            </button>
          </div>
        )}

        {goal && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">
                {yearReps.toLocaleString()} / {goal.goal_reps.toLocaleString()} ({progressPercentage}%)
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progressPercentage} aria-valuemin={0} aria-valuemax={100}>
              <div className={`h-full transition-all duration-300 ${progressPercentage >= 100 ? "bg-green-500" : "bg-primary"}`} style={{ width: `${progressPercentage}%` }} />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Remaining</span>
              <span className="font-medium">{remainingReps.toLocaleString()} reps</span>
            </div>
            {selectedYear === currentYear && remainingReps > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Daily average needed</span>
                <span className="font-medium text-primary">{dailyGoal} reps/day</span>
              </div>
            )}
            {progressPercentage >= 100 && (
              <p className="mt-2 text-center text-sm font-medium text-green-600 dark:text-green-400">
                Goal achieved! Keep going!
              </p>
            )}
          </div>
        )}

        {!goal && (
          <p className="text-center text-sm text-muted-foreground">
            {fromGoals ? `Set a goal to track your progress toward ${selectedYear} targets.` : "No goal set for this exercise."}
          </p>
        )}
        {!goal && !fromGoals && (
          <Link href={`/log/reps/${exerciseId}?from=goals`} className="mt-3 block text-center text-sm text-primary hover:underline">
            Set a goal
          </Link>
        )}
      </section>

      {fromGoals && goal && selectedYear === currentYear && (
        <section className="rounded-xl border border-border bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground">
            <strong>Daily goal calculation:</strong> The remaining reps ({remainingReps.toLocaleString()}) divided by days left in the year ({getDaysLeftInYear(localDate)}, including today). Updates automatically at local midnight.
          </p>
        </section>
      )}
    </div>
  );
}
