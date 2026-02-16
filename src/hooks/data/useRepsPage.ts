"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import { exerciseService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import type { Exercise, CreateExerciseInput } from "@/lib/schemas";

type RepsFilter = "today" | "week" | "month" | "year";

export function useRepsPage(filter: RepsFilter, selectedYear: number) {
  const { user } = useAuth();
  const localDate = useLocalDate();

  const getDateRange = () => {
    const [year, month] = localDate.split("-").map(Number);
    switch (filter) {
      case "today":
        return { start: localDate, end: localDate };
      case "week":
        return { start: getWeekStartDate(localDate), end: localDate };
      case "month":
        return { start: `${year}-${String(month).padStart(2, "0")}-01`, end: localDate };
      case "year":
        return { start: `${selectedYear}-01-01`, end: `${selectedYear}-12-31` };
      default:
        return { start: localDate, end: localDate };
    }
  };

  const { start, end } = getDateRange();

  const { data, error, isLoading, mutate: mutateReps } = useSWR(
    user ? cacheKeys.repsPage(user.id, filter, selectedYear, localDate) : null,
    async () => {
      const [exercisesResult, totalsResult] = await Promise.all([
        exerciseService.getExercises(user!.id),
        exerciseService.getRepsByExerciseMap(user!.id, { start, end }),
      ]);

      if (exercisesResult.error) throw exercisesResult.error;
      if (totalsResult.error) throw totalsResult.error;

      // Deduplicate exercises
      const exercises = exercisesResult.data.filter(
        (exercise, index, self) =>
          index === self.findIndex((e) => e.id === exercise.id)
      );

      return { exercises, totals: totalsResult.data };
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
      keepPreviousData: true,
    }
  );

  const addExercise = async (name: string) => {
    if (!user || !name.trim()) return { error: new Error("Invalid input") };

    const input: CreateExerciseInput = { name: name.trim() };
    const result = await exerciseService.addExercise(user.id, input);

    if (!result.error) {
      mutateReps((current) => {
        if (!current) return { exercises: [result.data], totals: {} };
        return { ...current, exercises: [...current.exercises, result.data] };
      }, false);
    }

    return result;
  };

  const deleteExercise = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const result = await exerciseService.deleteExercise(id, user.id);

    if (!result.error) {
      mutateReps((current) => {
        if (!current) return { exercises: [], totals: {} };
        const newTotals = { ...current.totals };
        delete newTotals[id];
        return {
          exercises: current.exercises.filter((e) => e.id !== id),
          totals: newTotals,
        };
      }, false);

      mutate(cacheKeys.focusData(user.id, localDate));
    }

    return result;
  };

  return {
    exercises: data?.exercises ?? [],
    totals: data?.totals ?? {},
    isLoading,
    error,
    addExercise,
    deleteExercise,
    refresh: mutateReps,
  };
}
