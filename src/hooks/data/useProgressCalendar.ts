"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { progressService, type ProgressCalendarData } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";

export function useProgressCalendar(year: number, month: number) {
  const { user } = useAuth();

  const { data, error, isLoading } = useSWR(
    user ? cacheKeys.progressCalendar(user.id, year, month) : null,
    async () => {
      const result = await progressService.getCalendarData(user!.id, year, month);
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
    calendarData: data?.calendarData ?? {},
    monthStats: data?.monthStats ?? {
      gymSessions: 0,
      totalMiles: 0,
      activities: 0,
      totalReps: 0,
    },
    isLoading,
    error,
  };
}

export type { ProgressCalendarData };
