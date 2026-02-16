"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getDaysLeftInYear } from "@/hooks/useLocalDate";
import { progressService, type ProgressGoalsData } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";

export function useProgressGoals() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const daysLeft = getDaysLeftInYear(localDate);

  const { data, error, isLoading, mutate: mutateGoals } = useSWR(
    user ? cacheKeys.progressGoals(user.id, localDate) : null,
    async () => {
      const result = await progressService.getGoalsProgress(
        user!.id,
        localDate,
        daysLeft
      );
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
      keepPreviousData: true,
    }
  );

  return {
    data: data ?? null,
    isLoading,
    error,
    refresh: mutateGoals,
  };
}

export type { ProgressGoalsData };
