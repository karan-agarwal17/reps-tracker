// Re-export all data hooks
export { useGymSessions } from "./useGymSessions";
export { useRuns } from "./useRuns";
export { useActivities } from "./useActivities";
export { useDashboardStats, type DashboardStats } from "./useDashboardStats";
export { useFocusData, type FocusData } from "./useFocusData";
export { useRepsPage } from "./useRepsPage";
export { useExerciseDetail } from "./useExerciseDetail";
export { useProgressCalendar, type ProgressCalendarData } from "./useProgressCalendar";
export { useProgressGoals, type ProgressGoalsData } from "./useProgressGoals";
export { useWeeklyPlan, useDefaultTemplate, type WeeklyPlanData } from "./useWeeklyPlan";
export { useHeatmapData, type HeatmapData, type HeatmapDayData } from "./useHeatmapData";
export { useAllTimeStats, type AllTimeStats } from "./useAllTimeStats";
export { useFitnessGoalMutations } from "./useFitnessGoalMutations";
export { useRepGoalMutations } from "./useRepGoalMutations";
export { useSeason, useSeasonMutations, type SeasonInfo } from "./useSeason";

// Re-export types and utilities
export { cacheKeys } from "./cacheKeys";
export { getDateRange, type FilterPeriod, type DashboardPeriod, type DateRange } from "./types";

// Legacy compatibility: Export invalidation helpers
import { mutate } from "swr";
import { cacheKeys } from "./cacheKeys";

export function invalidateFocusData(userId: string, localDate: string) {
  mutate(cacheKeys.focusData(userId, localDate));
}

export function invalidateAllData(userId: string, localDate: string) {
  mutate(
    (key) => typeof key === "string" && key.startsWith(`gym-sessions-${userId}`),
    undefined,
    { revalidate: true }
  );
  mutate(
    (key) => typeof key === "string" && key.startsWith(`runs-${userId}`),
    undefined,
    { revalidate: true }
  );
  mutate(
    (key) => typeof key === "string" && key.startsWith(`activities-${userId}`),
    undefined,
    { revalidate: true }
  );
  mutate(cacheKeys.dashboardStats(userId, localDate, "day"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "week"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "month"));
}

// Legacy export: dataKeys for compatibility
export const dataKeys = {
  gymSessions: (userId: string, start: string, end: string) =>
    cacheKeys.gymSessions(userId, start, end),
  runs: (userId: string, start: string, end: string) =>
    cacheKeys.runs(userId, start, end),
  activities: (userId: string, start: string, end: string) =>
    cacheKeys.activities(userId, start, end),
  dashboardStats: (userId: string, date: string) =>
    cacheKeys.dashboardStats(userId, date, "day"),
  dailyTotals: (userId: string, start: string, end: string) =>
    cacheKeys.dailyTotals(userId, start, end),
};
