"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getDaysLeftInYear } from "@/hooks/useLocalDate";
import { focusService, type FocusData } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";

export function useFocusData(selectedDate?: string) {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const targetDate = selectedDate || localDate;
  const daysLeft = getDaysLeftInYear(localDate);
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";

  const { data, error, isLoading, mutate: mutateFocus } = useSWR(
    user ? cacheKeys.focusData(user.id, targetDate) : null,
    async () => {
      const result = await focusService.getFocusData(
        user!.id,
        targetDate,
        localDate,
        daysLeft,
        userStartDate
      );
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  return {
    data: data ?? null,
    isLoading,
    error,
    refresh: mutateFocus,
    localDate,
  };
}

export type { FocusData };
