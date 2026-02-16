"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import { exerciseService, goalsService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import type { Exercise, Goal, UpsertDailyTotalInput, UpsertGoalInput } from "@/lib/schemas";

interface ExerciseDetailData {
  exercise: Exercise;
  todayReps: number;
  weekReps: number;
  yearReps: number;
  goal: Goal | null;
}

export function useExerciseDetail(exerciseId: string, selectedYear: number) {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const weekStart = getWeekStartDate(localDate);

  const { data, error, isLoading, mutate: mutateDetail } = useSWR(
    user && exerciseId
      ? cacheKeys.exerciseDetail(user.id, exerciseId, selectedYear, localDate)
      : null,
    async () => {
      const yearStart = `${selectedYear}-01-01`;
      const yearEnd = `${selectedYear}-12-31`;

      const [exerciseResult, todayResult, weekResult, yearResult, goalResult] =
        await Promise.all([
          exerciseService.getExerciseById(exerciseId, user!.id),
          exerciseService.getTodayReps(user!.id, exerciseId, localDate),
          selectedYear === currentYear
            ? exerciseService.getTotalRepsByExercise(user!.id, exerciseId, {
                start: weekStart,
                end: localDate,
              })
            : Promise.resolve({ data: 0, error: null }),
          exerciseService.getTotalRepsByExercise(user!.id, exerciseId, {
            start: yearStart,
            end: yearEnd,
          }),
          goalsService.getGoalByExerciseAndYear(user!.id, exerciseId, selectedYear),
        ]);

      if (exerciseResult.error) throw exerciseResult.error;
      if (todayResult.error) throw todayResult.error;
      if (weekResult.error) throw weekResult.error;
      if (yearResult.error) throw yearResult.error;

      return {
        exercise: exerciseResult.data,
        todayReps: todayResult.data,
        weekReps: selectedYear === currentYear ? weekResult.data : 0,
        yearReps: yearResult.data,
        goal: goalResult.data || null,
      } as ExerciseDetailData;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 3000,
      keepPreviousData: true,
    }
  );

  const updateReps = async (newReps: number) => {
    if (!user || newReps < 0 || !data) return { error: new Error("Invalid") };

    const oldTodayReps = data.todayReps;
    const diff = newReps - oldTodayReps;

    // Optimistic update
    mutateDetail(
      (current) => {
        if (!current) return current;
        return {
          ...current,
          todayReps: newReps,
          weekReps:
            selectedYear === currentYear
              ? Math.max(0, current.weekReps + diff)
              : current.weekReps,
          yearReps: Math.max(0, current.yearReps + diff),
        };
      },
      false
    );

    const input: UpsertDailyTotalInput = {
      exercise_id: exerciseId,
      log_date: localDate,
      reps: newReps,
    };

    const result = await exerciseService.updateReps(user.id, input);

    if (result.error) {
      // Revert on error
      mutateDetail();
      return { error: result.error };
    }

    // Invalidate related caches
    mutate(cacheKeys.focusData(user.id, localDate));
    mutate(
      (key) =>
        typeof key === "string" && key.startsWith(`reps-page-${user.id}`),
      undefined,
      { revalidate: true }
    );

    return { error: null };
  };

  const saveGoal = async (goalReps: number) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: UpsertGoalInput = {
      exercise_id: exerciseId,
      year: selectedYear,
      goal_reps: goalReps,
    };

    const result = await goalsService.saveGoal(user.id, input);

    if (!result.error) {
      mutateDetail(
        (current) => {
          if (!current) return current;
          return { ...current, goal: result.data };
        },
        false
      );

      mutate(cacheKeys.focusData(user.id, localDate));
    }

    return result;
  };

  return {
    data: data ?? null,
    isLoading,
    error,
    updateReps,
    saveGoal,
    refresh: mutateDetail,
  };
}
