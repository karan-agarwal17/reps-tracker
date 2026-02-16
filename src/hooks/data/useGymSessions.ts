"use client";

import useSWR, { mutate } from "swr";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { gymService } from "@/lib/services";
import { cacheKeys } from "./cacheKeys";
import { getDateRange, type FilterPeriod } from "./types";
import type { GymSession, CreateGymSessionInput, UpdateGymSessionInput } from "@/lib/schemas";

export function useGymSessions(filter: FilterPeriod = "month") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateSessions } = useSWR(
    user ? cacheKeys.gymSessions(user.id, start, end) : null,
    async () => {
      const result = await gymService.getSessions(user!.id, { start, end });
      if (result.error) throw result.error;
      return result.data;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addSession = async (date: string, notes: string | null) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: CreateGymSessionInput = {
      session_date: date,
      notes: notes?.trim() || null,
    };

    const result = await gymService.addSession(user.id, input);

    if (!result.error) {
      // Optimistically update cache
      mutateSessions((current) => {
        if (!current) return [result.data];
        const filtered = current.filter((s) => s.session_date !== date);
        return [result.data, ...filtered].sort(
          (a, b) =>
            new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
        );
      }, false);

      // Invalidate related caches
      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const updateSession = async (id: string, date: string, notes: string | null) => {
    if (!user) return { error: new Error("Not authenticated") };

    const input: UpdateGymSessionInput = {
      session_date: date,
      notes: notes?.trim() || null,
    };

    const result = await gymService.updateSession(id, user.id, input);

    if (!result.error) {
      mutateSessions((current) => {
        if (!current) return [result.data];
        return current
          .map((s) => (s.id === id ? result.data : s))
          .sort(
            (a, b) =>
              new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
          );
      }, false);

      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  const deleteSession = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const result = await gymService.deleteSession(id, user.id);

    if (!result.error) {
      mutateSessions((current) => current?.filter((s) => s.id !== id), false);
      invalidateRelatedCaches(user.id, localDate);
    }

    return result;
  };

  return {
    sessions: data ?? [],
    isLoading,
    error,
    addSession,
    updateSession,
    deleteSession,
    refresh: mutateSessions,
  };
}

function invalidateRelatedCaches(userId: string, localDate: string) {
  mutate(cacheKeys.dashboardStats(userId, localDate, "day"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "week"));
  mutate(cacheKeys.dashboardStats(userId, localDate, "month"));
  mutate(cacheKeys.focusData(userId, localDate));
}
