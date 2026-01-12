"use client";

import useSWR, { mutate } from "swr";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import type { GymSession, Run, Activity } from "@/lib/supabase/types";

// SWR fetcher that handles errors
const fetcher = async <T>(fn: () => Promise<T>): Promise<T> => {
  return fn();
};

// Keys for cache invalidation
export const dataKeys = {
  gymSessions: (userId: string, start: string, end: string) =>
    `gym-sessions-${userId}-${start}-${end}`,
  runs: (userId: string, start: string, end: string) =>
    `runs-${userId}-${start}-${end}`,
  activities: (userId: string, start: string, end: string) =>
    `activities-${userId}-${start}-${end}`,
  dashboardStats: (userId: string, date: string) =>
    `dashboard-stats-${userId}-${date}`,
  dailyTotals: (userId: string, start: string, end: string) =>
    `daily-totals-${userId}-${start}-${end}`,
};

type FilterPeriod = "week" | "month" | "year";

function getDateRange(localDate: string, filter: FilterPeriod) {
  const [year, month] = localDate.split("-").map(Number);

  switch (filter) {
    case "week":
      return { start: getWeekStartDate(localDate), end: localDate };
    case "month":
      const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
      return { start: monthStart, end: localDate };
    case "year":
      return { start: `${year}-01-01`, end: `${year}-12-31` };
    default:
      return { start: localDate, end: localDate };
  }
}

// Gym Sessions Hook
export function useGymSessions(filter: FilterPeriod = "month") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateSessions } = useSWR(
    user ? dataKeys.gymSessions(user.id, start, end) : null,
    () =>
      fetcher(async () => {
        const { data, error } = await supabase
          .from("gym_sessions")
          .select("*")
          .eq("user_id", user!.id)
          .gte("session_date", start)
          .lte("session_date", end)
          .order("session_date", { ascending: false });

        if (error) throw error;
        return data as GymSession[];
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addSession = async (date: string, notes: string | null) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { data: newSession, error } = await supabase
      .from("gym_sessions")
      .upsert(
        {
          user_id: user.id,
          session_date: date,
          notes: notes?.trim() || null,
        },
        { onConflict: "user_id,session_date" }
      )
      .select()
      .single();

    if (error) return { error };

    // Optimistically update cache
    mutateSessions((current) => {
      if (!current) return [newSession];
      const filtered = current.filter((s) => s.session_date !== date);
      return [newSession, ...filtered].sort(
        (a, b) =>
          new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
      );
    }, false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { data: newSession, error: null };
  };

  const deleteSession = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { error } = await supabase
      .from("gym_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error };

    // Optimistically update cache
    mutateSessions((current) => current?.filter((s) => s.id !== id), false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { error: null };
  };

  return {
    sessions: data ?? [],
    isLoading,
    error,
    addSession,
    deleteSession,
    refresh: mutateSessions,
  };
}

// Runs Hook
export function useRuns(filter: FilterPeriod = "week") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateRuns } = useSWR(
    user ? dataKeys.runs(user.id, start, end) : null,
    () =>
      fetcher(async () => {
        const { data, error } = await supabase
          .from("runs")
          .select("*")
          .eq("user_id", user!.id)
          .gte("run_date", start)
          .lte("run_date", end)
          .order("run_date", { ascending: false });

        if (error) throw error;
        return data as Run[];
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addRun = async (
    date: string,
    runType: "indoor" | "outdoor",
    distanceMiles: number,
    notes: string | null
  ) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { data: newRun, error } = await supabase
      .from("runs")
      .insert({
        user_id: user.id,
        run_date: date,
        run_type: runType,
        distance_miles: distanceMiles,
        notes: notes?.trim() || null,
      })
      .select()
      .single();

    if (error) return { error };

    // Optimistically update cache
    mutateRuns((current) => {
      if (!current) return [newRun];
      return [newRun, ...current].sort(
        (a, b) => new Date(b.run_date).getTime() - new Date(a.run_date).getTime()
      );
    }, false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { data: newRun, error: null };
  };

  const deleteRun = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { error } = await supabase
      .from("runs")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error };

    // Optimistically update cache
    mutateRuns((current) => current?.filter((r) => r.id !== id), false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { error: null };
  };

  return {
    runs: data ?? [],
    isLoading,
    error,
    addRun,
    deleteRun,
    refresh: mutateRuns,
  };
}

// Activities Hook
export function useActivities(filter: FilterPeriod = "week") {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { start, end } = getDateRange(localDate, filter);

  const { data, error, isLoading, mutate: mutateActivities } = useSWR(
    user ? dataKeys.activities(user.id, start, end) : null,
    () =>
      fetcher(async () => {
        const { data, error } = await supabase
          .from("activities")
          .select("*")
          .eq("user_id", user!.id)
          .gte("activity_date", start)
          .lte("activity_date", end)
          .order("activity_date", { ascending: false });

        if (error) throw error;
        return data as Activity[];
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  );

  const addActivity = async (activity: {
    date: string;
    type: string;
    subtype?: string | null;
    matchType?: string | null;
    durationMinutes?: number | null;
    holes?: number | null;
    distanceMiles?: number | null;
    notes?: string | null;
  }) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { data: newActivity, error } = await supabase
      .from("activities")
      .insert({
        user_id: user.id,
        activity_date: activity.date,
        activity_type: activity.type,
        subtype: activity.subtype || null,
        match_type: activity.matchType || null,
        duration_minutes: activity.durationMinutes || null,
        holes: activity.holes || null,
        distance_miles: activity.distanceMiles || null,
        notes: activity.notes?.trim() || null,
      })
      .select()
      .single();

    if (error) return { error };

    // Optimistically update cache
    mutateActivities((current) => {
      if (!current) return [newActivity];
      return [newActivity, ...current].sort(
        (a, b) =>
          new Date(b.activity_date).getTime() -
          new Date(a.activity_date).getTime()
      );
    }, false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { data: newActivity, error: null };
  };

  const deleteActivity = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { error } = await supabase
      .from("activities")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error };

    // Optimistically update cache
    mutateActivities((current) => current?.filter((a) => a.id !== id), false);

    // Invalidate dashboard stats
    invalidateDashboardStats(user.id, localDate);

    return { error: null };
  };

  return {
    activities: data ?? [],
    isLoading,
    error,
    addActivity,
    deleteActivity,
    refresh: mutateActivities,
  };
}

// Dashboard Stats Hook
type DashboardStats = {
  reps: { today: number; week: number };
  gym: { today: boolean; thisMonth: number; lastWorkout: string | null };
  runs: { thisWeek: number; totalMiles: number };
  activities: { thisWeek: number };
};

export function useDashboardStats() {
  const { user } = useAuth();
  const localDate = useLocalDate();

  const { data, error, isLoading } = useSWR(
    user ? dataKeys.dashboardStats(user.id, localDate) : null,
    () =>
      fetcher(async () => {
        const [year, month] = localDate.split("-").map(Number);
        const weekStart = getWeekStartDate(localDate);
        const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;

        const [todayReps, weekReps, todayGym, monthGym, weekRuns, weekActivities] =
          await Promise.all([
            supabase
              .from("daily_totals")
              .select("reps")
              .eq("user_id", user!.id)
              .eq("log_date", localDate),
            supabase
              .from("daily_totals")
              .select("reps")
              .eq("user_id", user!.id)
              .gte("log_date", weekStart)
              .lte("log_date", localDate),
            supabase
              .from("gym_sessions")
              .select("id")
              .eq("user_id", user!.id)
              .eq("session_date", localDate),
            supabase
              .from("gym_sessions")
              .select("session_date")
              .eq("user_id", user!.id)
              .gte("session_date", monthStart)
              .lte("session_date", localDate)
              .order("session_date", { ascending: false }),
            supabase
              .from("runs")
              .select("distance_miles")
              .eq("user_id", user!.id)
              .gte("run_date", weekStart)
              .lte("run_date", localDate),
            supabase
              .from("activities")
              .select("id")
              .eq("user_id", user!.id)
              .gte("activity_date", weekStart)
              .lte("activity_date", localDate),
          ]);

        return {
          reps: {
            today: todayReps.data?.reduce((sum, r) => sum + r.reps, 0) || 0,
            week: weekReps.data?.reduce((sum, r) => sum + r.reps, 0) || 0,
          },
          gym: {
            today: (todayGym.data?.length || 0) > 0,
            thisMonth: monthGym.data?.length || 0,
            lastWorkout: monthGym.data?.[0]?.session_date || null,
          },
          runs: {
            thisWeek: weekRuns.data?.length || 0,
            totalMiles:
              weekRuns.data?.reduce(
                (sum, r) => sum + Number(r.distance_miles),
                0
              ) || 0,
          },
          activities: {
            thisWeek: weekActivities.data?.length || 0,
          },
        } as DashboardStats;
      }),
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

// Helper to invalidate dashboard stats
function invalidateDashboardStats(userId: string, localDate: string) {
  mutate(dataKeys.dashboardStats(userId, localDate));
}

// Invalidate all data for a user (useful after mutations)
export function invalidateAllData(userId: string, localDate: string) {
  // Invalidate with patterns
  mutate((key) => typeof key === "string" && key.startsWith(`gym-sessions-${userId}`), undefined, { revalidate: true });
  mutate((key) => typeof key === "string" && key.startsWith(`runs-${userId}`), undefined, { revalidate: true });
  mutate((key) => typeof key === "string" && key.startsWith(`activities-${userId}`), undefined, { revalidate: true });
  mutate(dataKeys.dashboardStats(userId, localDate));
}
