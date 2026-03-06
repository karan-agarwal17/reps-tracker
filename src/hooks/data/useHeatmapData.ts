"use client";

import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { progressService } from "@/lib/services";

export interface HeatmapDayData {
  reps: number;
  gym: boolean;
  miles: number;
  activities: number;
}

export type HeatmapData = Record<string, HeatmapDayData>;

export function useHeatmapData(endDate: string) {
  const { user } = useAuth();

  const { data, isLoading, error } = useSWR(
    user ? `heatmap-${user.id}-${endDate}` : null,
    async () => {
      const [endYear, endMonth] = endDate.split("-").map(Number);

      // Fetch 12 months of data
      const months: { year: number; month: number }[] = [];
      let y = endYear;
      let m = endMonth;
      for (let i = 0; i < 12; i++) {
        months.push({ year: y, month: m });
        m--;
        if (m < 1) { m = 12; y--; }
      }

      const results = await Promise.all(
        months.map(({ year, month }) =>
          progressService.getCalendarData(user!.id, year, month)
        )
      );

      const heatmap: HeatmapData = {};
      for (const result of results) {
        if (result.error || !result.data) continue;
        for (const [date, day] of Object.entries(result.data.calendarData)) {
          heatmap[date] = {
            reps: day.reps,
            gym: day.gym,
            miles: day.run.miles,
            activities: day.activity,
          };
        }
      }

      return heatmap;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  return { data: data ?? {}, isLoading, error };
}
