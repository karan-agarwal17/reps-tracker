"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { weeklyPlanService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import type { DayPlansArray, DayPlan } from "@/lib/schemas";

interface WeeklyPlanData {
  plan: DayPlansArray;
  isCustomized: boolean;
}

export function useWeeklyPlan(weekStart: string) {
  const { user } = useAuth();

  const { data, error, isLoading, mutate: mutatePlan } = useSWR(
    user ? cacheKeys.weeklyPlan(user.id, weekStart) : null,
    async () => {
      const result = await weeklyPlanService.getEffectivePlan(user!.id, weekStart);
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const savePlan = async (dayPlans: DayPlansArray): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    // Optimistically update the local cache immediately
    const optimisticData: WeeklyPlanData = { plan: dayPlans, isCustomized: true };

    try {
      // Optimistic update for weekly plan
      await mutatePlan(optimisticData, false);

      // Also optimistically update focus data for all dates in the week
      const dates = getWeekDates(weekStart);

      await Promise.all(
        dates.map(async (date, index) => {
          await mutate(
            cacheKeys.focusData(user.id, date),
            (currentData: unknown) => {
              if (!currentData || typeof currentData !== 'object') return currentData;
              return {
                ...(currentData as Record<string, unknown>),
                effectiveWeekPlan: dayPlans,
                isWeekCustomized: true,
                todayDayPlan: dayPlans[index],
              };
            },
            false
          );
        })
      );

      // Now save to the server
      const result = await weeklyPlanService.saveWeekPlan(user.id, weekStart, dayPlans);

      if (result.error) {
        throw result.error;
      }

      // Revalidate to ensure server state is synced - wait for revalidation
      await mutatePlan();
      await Promise.all(
        dates.map((date) => mutate(cacheKeys.focusData(user.id, date)))
      );

      return { success: true };
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : "Unknown error occurred";

      // Rollback optimistic update on failure
      mutatePlan();
      const dates = getWeekDates(weekStart);
      dates.forEach((date) => {
        mutate(cacheKeys.focusData(user.id, date));
      });
      return { success: false, error: errorMessage };
    }
  };

  const revertToTemplate = async (): Promise<boolean> => {
    if (!user) return false;

    try {
      // Delete the custom plan (revert to template)
      const result = await weeklyPlanService.revertToTemplate(user.id, weekStart);
      if (result.error) throw result.error;

      // Revalidate this week's plan (will now fetch template)
      await mutatePlan();

      // Also revalidate focus data for this week
      const dates = getWeekDates(weekStart);
      await Promise.all(
        dates.map((date) => mutate(cacheKeys.focusData(user.id, date)))
      );

      return true;
    } catch {
      return false;
    }
  };

  return {
    data: data ?? null,
    isLoading,
    error,
    refresh: mutatePlan,
    savePlan,
    revertToTemplate,
  };
}

export function useDefaultTemplate() {
  const { user } = useAuth();

  const { data, error, isLoading, mutate: mutateTemplate } = useSWR(
    user ? cacheKeys.defaultTemplate(user.id) : null,
    async () => {
      const result = await weeklyPlanService.getDefaultTemplate(user!.id);
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const saveTemplate = async (template: DayPlansArray): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: "Not authenticated" };

    try {
      const result = await weeklyPlanService.saveDefaultTemplate(user.id, template);
      if (result.error) {
        throw result.error;
      }

      // Revalidate template
      await mutateTemplate();

      // Invalidate all weekly plan caches for this user
      mutate(
        (key) => typeof key === "string" && key.startsWith(`weekly-plan-${user.id}`),
        undefined,
        { revalidate: true }
      );

      return { success: true };
    } catch (err) {
      const errorMessage = err && typeof err === 'object' && 'message' in err
        ? (err as { message: string }).message
        : "Failed to save template";
      return { success: false, error: errorMessage };
    }
  };

  return {
    data: data ?? null,
    isLoading,
    error,
    refresh: mutateTemplate,
    saveTemplate,
  };
}

// Helper to get all dates in a week
function getWeekDates(weekStart: string): string[] {
  const dates: string[] = [];
  const [y, m, d] = weekStart.split("-").map(Number);
  const startDate = new Date(y, m - 1, d);

  for (let i = 0; i < 7; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    dates.push(
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    );
  }

  return dates;
}

export type { WeeklyPlanData, DayPlansArray, DayPlan };
