"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import { dashboardService, type DashboardStats } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import type { DashboardPeriod } from "./types";

export function useDashboardStats(period: DashboardPeriod = "day", selectedDate?: string) {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const targetDate = selectedDate || localDate;

  const { data, error, isLoading } = useSWR(
    user ? cacheKeys.dashboardStats(user.id, targetDate, period) : null,
    async () => {
      const [year, month] = targetDate.split("-").map(Number);

      let result;
      switch (period) {
        case "day":
          result = await dashboardService.getDayStats(user!.id, targetDate);
          break;
        case "week":
          const weekStart = getWeekStartDate(targetDate);
          result = await dashboardService.getWeekStats(user!.id, weekStart, targetDate);
          break;
        case "month":
          result = await dashboardService.getMonthStats(user!.id, year, month, targetDate);
          break;
        default:
          result = await dashboardService.getDayStats(user!.id, targetDate);
      }

      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  );

  return {
    stats: data ?? null,
    isLoading,
    error,
  };
}

export type { DashboardStats };
