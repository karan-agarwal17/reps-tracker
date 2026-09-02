"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { seasonService, type SeasonInfo } from "@/lib/services/seasonService";

export type { SeasonInfo };
import { goalsService } from "@/lib/services/goalsService";
import { cacheKeys } from "./cacheKeys";

export function useSeason() {
  const { user } = useAuth();

  const { data, isLoading, error } = useSWR(
    user ? cacheKeys.season(user.id) : null,
    async (): Promise<SeasonInfo | null> => {
      if (!user) return null;
      const result = await seasonService.getInfo(user.id, new Date().getFullYear());
      return result.error ? null : result.data;
    },
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  );

  return { season: data ?? null, isLoading, error };
}

export function useSeasonMutations() {
  const { user } = useAuth();
  const localDate = useLocalDate();

  const invalidate = () => {
    if (!user) return;
    mutate(cacheKeys.season(user.id));
    mutate(cacheKeys.progressGoals(user.id, localDate));
    mutate(cacheKeys.allTimeStats(user.id, localDate));
    mutate(
      (key) => typeof key === "string" && key.startsWith("focus-data-"),
      undefined,
      { revalidate: true }
    );
  };

  /**
   * Starts a new season today and applies the given weekly rep targets.
   * weeklyTargets: exercise_id -> weekly reps (0 or null clears the target).
   */
  const startSeason = async (
    name: string,
    weeklyTargets: Record<string, number | null>
  ): Promise<boolean> => {
    if (!user) return false;
    const result = await seasonService.startSeason(user.id, name, localDate);
    if (result.error) return false;

    for (const [exerciseId, reps] of Object.entries(weeklyTargets)) {
      await goalsService.saveWeeklyTarget(user.id, exerciseId, reps ?? null);
    }

    invalidate();
    return true;
  };

  return { startSeason };
}
