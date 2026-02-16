"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { runService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import { getDateRange, type FilterPeriod } from "./types";
import type { Run, CreateRunInput, UpdateRunInput, RunType } from "@/lib/schemas";

export function useRuns(filter: FilterPeriod = "week") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateRuns } = useSWR(
    user ? cacheKeys.runs(user.id, start, end) : null,
    async () => {
      const result = await runService.getRuns(user!.id, { start, end });
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addRun = async (
    date: string,
    runType: RunType,
    distanceMiles: number,
    notes: string | null
  ) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: CreateRunInput = {
      run_date: date,
      run_type: runType,
      distance_miles: distanceMiles,
      notes: notes?.trim() || null,
    };

    const result = await runService.addRun(user.id, input);

    if (!result.error) {
      mutateRuns((current) => {
        if (!current) return [result.data];
        return [result.data, ...current].sort(
          (a, b) => new Date(b.run_date).getTime() - new Date(a.run_date).getTime()
        );
      }, false);

      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const updateRun = async (
    id: string,
    date: string,
    runType: RunType,
    distanceMiles: number,
    notes: string | null
  ) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: UpdateRunInput = {
      run_date: date,
      run_type: runType,
      distance_miles: distanceMiles,
      notes: notes?.trim() || null,
    };

    const result = await runService.updateRun(id, user.id, input);

    if (!result.error) {
      mutateRuns((current) => {
        if (!current) return [result.data];
        return current
          .map((r) => (r.id === id ? result.data : r))
          .sort(
            (a, b) => new Date(b.run_date).getTime() - new Date(a.run_date).getTime()
          );
      }, false);

      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const deleteRun = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const result = await runService.deleteRun(id, user.id);

    if (!result.error) {
      mutateRuns((current) => current?.filter((r) => r.id !== id), false);
      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  return {
    runs: data ?? [],
    isLoading,
    error,
    addRun,
    updateRun,
    deleteRun,
    refresh: mutateRuns,
  };
}

function invalidateRelatedCaches(userId: string, localDate: string) {
  mutate(cacheKeys.dashboardStats(userId, localDate, "day"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "week"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "month"));
  mutate(cacheKeys.focusData(userId, localDate));
}
