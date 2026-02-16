"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { activityService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import { getDateRange, type FilterPeriod } from "./types";
import type { Activity, CreateActivityInput, UpdateActivityInput } from "@/lib/schemas";

interface ActivityInput {
  date: string;
  type: string;
  subtype?: string | null;
  matchType?: string | null;
  durationMinutes?: number | null;
  holes?: number | null;
  distanceMiles?: number | null;
  notes?: string | null;
}

export function useActivities(filter: FilterPeriod = "week") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateActivities } = useSWR(
    user ? cacheKeys.activities(user.id, start, end) : null,
    async () => {
      const result = await activityService.getActivities(user!.id, { start, end });
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addActivity = async (activity: ActivityInput) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: CreateActivityInput = {
      activity_date: activity.date,
      activity_type: activity.type,
      subtype: activity.subtype || null,
      match_type: activity.matchType as "singles" | "doubles" | null | undefined,
      duration_minutes: activity.durationMinutes || null,
      holes: activity.holes || null,
      distance_miles: activity.distanceMiles || null,
      notes: activity.notes?.trim() || null,
    };

    const result = await activityService.addActivity(user.id, input);

    if (!result.error) {
      mutateActivities((current) => {
        if (!current) return [result.data];
        return [result.data, ...current].sort(
          (a, b) =>
            new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime()
        );
      }, false);

      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const updateActivity = async (id: string, activity: ActivityInput) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: UpdateActivityInput = {
      activity_date: activity.date,
      activity_type: activity.type,
      subtype: activity.subtype || null,
      match_type: activity.matchType as "singles" | "doubles" | null | undefined,
      duration_minutes: activity.durationMinutes || null,
      holes: activity.holes || null,
      distance_miles: activity.distanceMiles || null,
      notes: activity.notes?.trim() || null,
    };

    const result = await activityService.updateActivity(id, user.id, input);

    if (!result.error) {
      mutateActivities((current) => {
        if (!current) return [result.data];
        return current
          .map((a) => (a.id === id ? result.data : a))
          .sort(
            (a, b) =>
              new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime()
          );
      }, false);

      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const deleteActivity = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const result = await activityService.deleteActivity(id, user.id);

    if (!result.error) {
      mutateActivities((current) => current?.filter((a) => a.id !== id), false);
      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  return {
    activities: data ?? [],
    isLoading,
    error,
    addActivity,
    updateActivity,
    deleteActivity,
    refresh: mutateActivities,
  };
}

function invalidateRelatedCaches(userId: string, localDate: string) {
  mutate(cacheKeys.dashboardStats(userId, localDate, "day"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "week"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "month"));
}
