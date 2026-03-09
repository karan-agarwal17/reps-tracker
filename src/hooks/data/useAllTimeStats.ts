"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { progressService } from "@/lib/services";
import { useProgressGoals } from "./useProgressGoals";
import { cacheKeys } from "./cacheKeys";

export type AllTimeStats = {
  totalReps: number;
  totalGymSessions: number;
  totalMiles: number;
  totalActivities: number;
  totalRuns: number;
  activeDays: number;
  currentStreak: number;
  bestStreak: number;
  startDate: string | null;
};

export function useAllTimeStats() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";
  const { data: goalsData } = useProgressGoals();

  const { data, error, isLoading } = useSWR(
    user && goalsData ? cacheKeys.allTimeStats(user.id, localDate) : null,
    async () => {
      const result = await progressService.getAllTimeStats(
        user!.id,
        localDate,
        goalsData!.fitnessGoals,
        goalsData!.exercises,
        userStartDate
      );
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
      keepPreviousData: true,
    }
  );

  return {
    data: data ?? null,
    isLoading,
    error,
  };
}
