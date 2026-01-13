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

    // Invalidate dashboard and focus stats
    invalidateDashboardStats(user.id, localDate);
    mutate(`focus-data-${user.id}-${localDate}`);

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

    // Invalidate dashboard and focus stats
    invalidateDashboardStats(user.id, localDate);
    mutate(`focus-data-${user.id}-${localDate}`);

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

    // Invalidate dashboard and focus stats
    invalidateDashboardStats(user.id, localDate);
    mutate(`focus-data-${user.id}-${localDate}`);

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

    // Invalidate dashboard and focus stats
    invalidateDashboardStats(user.id, localDate);
    mutate(`focus-data-${user.id}-${localDate}`);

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

// Focus Page Data Hook
import type { Exercise, Goal, FitnessGoal } from "@/lib/supabase/types";
import { getDaysLeftInYear } from "@/hooks/useLocalDate";

type ExerciseWithProgress = Exercise & {
  todayReps: number;
  yearReps: number;
  goal: Goal | null;
  dailyGoal: number;
};

type FocusData = {
  exercises: ExerciseWithProgress[];
  fitnessGoals: FitnessGoal[];
  weeklyGymDays: number;
  weeklyRunDays: number;
  todayHasGym: boolean;
  todayHasRun: boolean;
};

export function useFocusData() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const weekStart = getWeekStartDate(localDate);

  const { data, error, isLoading, mutate: mutateFocus } = useSWR(
    user ? `focus-data-${user.id}-${localDate}` : null,
    () =>
      fetcher(async () => {
        // Fetch all data in parallel for maximum speed
        const [
          exercisesRes,
          goalsRes,
          todayRepsRes,
          yearRepsRes,
          fitnessGoalsRes,
          gymRes,
          runRes,
        ] = await Promise.all([
          supabase
            .from("exercises")
            .select("*")
            .eq("user_id", user!.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("goals")
            .select("*")
            .eq("user_id", user!.id)
            .eq("year", currentYear),
          supabase
            .from("daily_totals")
            .select("exercise_id, reps")
            .eq("user_id", user!.id)
            .eq("log_date", localDate),
          supabase
            .from("daily_totals")
            .select("exercise_id, reps")
            .eq("user_id", user!.id)
            .gte("log_date", `${currentYear}-01-01`)
            .lte("log_date", `${currentYear}-12-31`),
          supabase
            .from("fitness_goals")
            .select("*")
            .eq("user_id", user!.id)
            .eq("year", currentYear),
          supabase
            .from("gym_sessions")
            .select("session_date")
            .eq("user_id", user!.id)
            .gte("session_date", weekStart)
            .lte("session_date", localDate),
          supabase
            .from("runs")
            .select("run_date")
            .eq("user_id", user!.id)
            .gte("run_date", weekStart)
            .lte("run_date", localDate),
        ]);

        // Create maps for quick lookup
        const goalMap = new Map<string, Goal>();
        goalsRes.data?.forEach((goal) => goalMap.set(goal.exercise_id, goal));

        const todayRepsMap = new Map<string, number>();
        todayRepsRes.data?.forEach((row) => {
          todayRepsMap.set(
            row.exercise_id,
            (todayRepsMap.get(row.exercise_id) || 0) + row.reps
          );
        });

        const yearRepsMap = new Map<string, number>();
        yearRepsRes.data?.forEach((row) => {
          yearRepsMap.set(
            row.exercise_id,
            (yearRepsMap.get(row.exercise_id) || 0) + row.reps
          );
        });

        // Calculate daily goals
        const daysLeft = getDaysLeftInYear(localDate);
        const exercises: ExerciseWithProgress[] = (exercisesRes.data || []).map(
          (exercise) => {
            const goal = goalMap.get(exercise.id) || null;
            const yearReps = yearRepsMap.get(exercise.id) || 0;
            const todayReps = todayRepsMap.get(exercise.id) || 0;

            let dailyGoal = 0;
            if (goal) {
              const remaining = Math.max(0, goal.goal_reps - yearReps);
              dailyGoal = daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
            }

            return { ...exercise, todayReps, yearReps, goal, dailyGoal };
          }
        );

        // Count unique gym and run days
        const weeklyGymDays = new Set(
          gymRes.data?.map((g) => g.session_date) || []
        ).size;
        const weeklyRunDays = new Set(
          runRes.data?.map((r) => r.run_date) || []
        ).size;

        // Check if today has gym or run session
        const todayHasGym = gymRes.data?.some((g) => g.session_date === localDate) || false;
        const todayHasRun = runRes.data?.some((r) => r.run_date === localDate) || false;

        return {
          exercises,
          fitnessGoals: fitnessGoalsRes.data || [],
          weeklyGymDays,
          weeklyRunDays,
          todayHasGym,
          todayHasRun,
        } as FocusData;
      }),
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
  };
}

// Invalidate focus data when reps are logged
export function invalidateFocusData(userId: string, localDate: string) {
  mutate(`focus-data-${userId}-${localDate}`);
}

// Reps Page Hook - exercises with totals for different time periods
type RepsPageData = {
  exercises: Exercise[];
  totals: Record<string, number>;
};

export function useRepsPage(filter: "today" | "week" | "month" | "year", selectedYear: number) {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();

  // Calculate date range based on filter
  const getDateRange = () => {
    const [year, month] = localDate.split("-").map(Number);
    switch (filter) {
      case "today":
        return { start: localDate, end: localDate };
      case "week":
        return { start: getWeekStartDate(localDate), end: localDate };
      case "month":
        return { start: `${year}-${String(month).padStart(2, "0")}-01`, end: localDate };
      case "year":
        return { start: `${selectedYear}-01-01`, end: `${selectedYear}-12-31` };
      default:
        return { start: localDate, end: localDate };
    }
  };

  const { start, end } = getDateRange();

  const { data, error, isLoading, mutate: mutateReps } = useSWR(
    user ? `reps-page-${user.id}-${filter}-${selectedYear}-${localDate}` : null,
    () =>
      fetcher(async () => {
        const [exercisesRes, totalsRes] = await Promise.all([
          supabase
            .from("exercises")
            .select("*")
            .eq("user_id", user!.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("daily_totals")
            .select("exercise_id, reps")
            .eq("user_id", user!.id)
            .gte("log_date", start)
            .lte("log_date", end),
        ]);

        if (exercisesRes.error) throw exercisesRes.error;
        if (totalsRes.error) throw totalsRes.error;

        const exercises = exercisesRes.data?.filter(
          (exercise, index, self) =>
            index === self.findIndex((e) => e.id === exercise.id)
        ) || [];

        const totals: Record<string, number> = {};
        totalsRes.data?.forEach((row) => {
          totals[row.exercise_id] = (totals[row.exercise_id] || 0) + row.reps;
        });

        return { exercises, totals } as RepsPageData;
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
      keepPreviousData: true,
    }
  );

  const addExercise = async (name: string) => {
    if (!user || !name.trim()) return { error: new Error("Invalid input") };

    const { data: newExercise, error } = await supabase
      .from("exercises")
      .insert({ user_id: user.id, name: name.trim() })
      .select()
      .single();

    if (error) return { error };

    mutateReps((current) => {
      if (!current) return { exercises: [newExercise], totals: {} };
      return { ...current, exercises: [...current.exercises, newExercise] };
    }, false);

    return { data: newExercise, error: null };
  };

  const deleteExercise = async (id: string) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { error } = await supabase
      .from("exercises")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error };

    mutateReps((current) => {
      if (!current) return { exercises: [], totals: {} };
      const newTotals = { ...current.totals };
      delete newTotals[id];
      return {
        exercises: current.exercises.filter((e) => e.id !== id),
        totals: newTotals,
      };
    }, false);

    mutate(`focus-data-${user.id}-${localDate}`);
    return { error: null };
  };

  return {
    exercises: data?.exercises ?? [],
    totals: data?.totals ?? {},
    isLoading,
    error,
    addExercise,
    deleteExercise,
    refresh: mutateReps,
  };
}

// Exercise Detail Page Hook
type ExerciseDetailData = {
  exercise: Exercise;
  todayReps: number;
  weekReps: number;
  yearReps: number;
  goal: Goal | null;
};

export function useExerciseDetail(exerciseId: string, selectedYear: number) {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const weekStart = getWeekStartDate(localDate);

  const { data, error, isLoading, mutate: mutateDetail } = useSWR(
    user && exerciseId ? `exercise-detail-${user.id}-${exerciseId}-${selectedYear}-${localDate}` : null,
    () =>
      fetcher(async () => {
        const yearStart = `${selectedYear}-01-01`;
        const yearEnd = `${selectedYear}-12-31`;

        const [exerciseRes, todayRes, weekRes, yearRes, goalRes] = await Promise.all([
          supabase
            .from("exercises")
            .select("*")
            .eq("id", exerciseId)
            .eq("user_id", user!.id)
            .single(),
          supabase
            .from("daily_totals")
            .select("reps")
            .eq("user_id", user!.id)
            .eq("exercise_id", exerciseId)
            .eq("log_date", localDate)
            .single(),
          selectedYear === currentYear
            ? supabase
                .from("daily_totals")
                .select("reps")
                .eq("user_id", user!.id)
                .eq("exercise_id", exerciseId)
                .gte("log_date", weekStart)
                .lte("log_date", localDate)
            : Promise.resolve({ data: [], error: null }),
          supabase
            .from("daily_totals")
            .select("reps")
            .eq("user_id", user!.id)
            .eq("exercise_id", exerciseId)
            .gte("log_date", yearStart)
            .lte("log_date", yearEnd),
          supabase
            .from("goals")
            .select("*")
            .eq("user_id", user!.id)
            .eq("exercise_id", exerciseId)
            .eq("year", selectedYear)
            .single(),
        ]);

        if (exerciseRes.error) throw exerciseRes.error;

        return {
          exercise: exerciseRes.data,
          todayReps: todayRes.data?.reps || 0,
          weekReps: selectedYear === currentYear
            ? weekRes.data?.reduce((sum: number, r: { reps: number }) => sum + r.reps, 0) || 0
            : 0,
          yearReps: yearRes.data?.reduce((sum: number, r: { reps: number }) => sum + r.reps, 0) || 0,
          goal: goalRes.data || null,
        } as ExerciseDetailData;
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 3000,
      keepPreviousData: true,
    }
  );

  const updateReps = async (newReps: number) => {
    if (!user || newReps < 0 || !data) return { error: new Error("Invalid") };

    const oldTodayReps = data.todayReps;
    const diff = newReps - oldTodayReps;

    // Optimistic update
    mutateDetail((current) => {
      if (!current) return current;
      return {
        ...current,
        todayReps: newReps,
        weekReps: selectedYear === currentYear ? Math.max(0, current.weekReps + diff) : current.weekReps,
        yearReps: Math.max(0, current.yearReps + diff),
      };
    }, false);

    const { error } = await supabase
      .from("daily_totals")
      .upsert(
        {
          user_id: user.id,
          exercise_id: exerciseId,
          log_date: localDate,
          reps: newReps,
        },
        { onConflict: "user_id,exercise_id,log_date" }
      );

    if (error) {
      // Revert on error
      mutateDetail();
      return { error };
    }

    // Invalidate related caches
    mutate(`focus-data-${user.id}-${localDate}`);
    mutate((key) => typeof key === "string" && key.startsWith(`reps-page-${user.id}`), undefined, { revalidate: true });

    return { error: null };
  };

  const saveGoal = async (goalReps: number) => {
    if (!user) return { error: new Error("Not authenticated") };

    const { data: savedGoal, error } = await supabase
      .from("goals")
      .upsert(
        {
          user_id: user.id,
          exercise_id: exerciseId,
          year: selectedYear,
          goal_reps: goalReps,
        },
        { onConflict: "user_id,exercise_id,year" }
      )
      .select()
      .single();

    if (error) return { error };

    mutateDetail((current) => {
      if (!current) return current;
      return { ...current, goal: savedGoal };
    }, false);

    mutate(`focus-data-${user.id}-${localDate}`);
    return { data: savedGoal, error: null };
  };

  return {
    data: data ?? null,
    isLoading,
    error,
    updateReps,
    saveGoal,
    refresh: mutateDetail,
  };
}

// Progress Page Hook - calendar data
type ProgressCalendarData = {
  calendarData: Record<string, { reps: number; gym: boolean; run: { count: number; miles: number }; activity: number }>;
  monthStats: { gymSessions: number; totalMiles: number; activities: number; totalReps: number };
};

export function useProgressCalendar(year: number, month: number) {
  const { user } = useAuth();
  const localDate = useLocalDate();

  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const monthEnd = `${year}-${String(month).padStart(2, "0")}-${lastDay}`;

  const { data, error, isLoading } = useSWR(
    user ? `progress-calendar-${user.id}-${year}-${month}` : null,
    () =>
      fetcher(async () => {
        const [repsRes, gymRes, runsRes, activitiesRes] = await Promise.all([
          supabase
            .from("daily_totals")
            .select("log_date, reps")
            .eq("user_id", user!.id)
            .gte("log_date", monthStart)
            .lte("log_date", monthEnd),
          supabase
            .from("gym_sessions")
            .select("session_date")
            .eq("user_id", user!.id)
            .gte("session_date", monthStart)
            .lte("session_date", monthEnd),
          supabase
            .from("runs")
            .select("run_date, distance_miles")
            .eq("user_id", user!.id)
            .gte("run_date", monthStart)
            .lte("run_date", monthEnd),
          supabase
            .from("activities")
            .select("activity_date")
            .eq("user_id", user!.id)
            .gte("activity_date", monthStart)
            .lte("activity_date", monthEnd),
        ]);

        const calendarData: Record<string, { reps: number; gym: boolean; run: { count: number; miles: number }; activity: number }> = {};

        // Process reps
        repsRes.data?.forEach((row) => {
          if (!calendarData[row.log_date]) {
            calendarData[row.log_date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
          }
          calendarData[row.log_date].reps += row.reps;
        });

        // Process gym
        const gymDates = new Set(gymRes.data?.map((g) => g.session_date) || []);
        gymDates.forEach((date) => {
          if (!calendarData[date]) {
            calendarData[date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
          }
          calendarData[date].gym = true;
        });

        // Process runs
        runsRes.data?.forEach((row) => {
          if (!calendarData[row.run_date]) {
            calendarData[row.run_date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
          }
          calendarData[row.run_date].run.count++;
          calendarData[row.run_date].run.miles += Number(row.distance_miles);
        });

        // Process activities
        activitiesRes.data?.forEach((row) => {
          if (!calendarData[row.activity_date]) {
            calendarData[row.activity_date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
          }
          calendarData[row.activity_date].activity++;
        });

        // Calculate month stats
        const monthStats = {
          gymSessions: gymDates.size,
          totalMiles: runsRes.data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) || 0,
          activities: activitiesRes.data?.length || 0,
          totalReps: repsRes.data?.reduce((sum, r) => sum + r.reps, 0) || 0,
        };

        return { calendarData, monthStats } as ProgressCalendarData;
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
      keepPreviousData: true,
    }
  );

  return {
    calendarData: data?.calendarData ?? {},
    monthStats: data?.monthStats ?? { gymSessions: 0, totalMiles: 0, activities: 0, totalReps: 0 },
    isLoading,
    error,
  };
}

// Progress Goals Hook
type ProgressGoalsData = {
  exercises: Array<Exercise & { weekReps: number; monthReps: number; yearReps: number; goal: Goal | null; dailyGoal: number; weeklyTarget: number }>;
  fitnessGoals: FitnessGoal[];
  weeklyGymDays: number;
  weeklyRunDays: number;
  monthlyGymDays: number;
  monthlyRunDays: number;
  yearlyGymDays: number;
  yearlyRunDays: number;
};

export function useProgressGoals() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const weekStart = getWeekStartDate(localDate);
  const [year, month] = localDate.split("-").map(Number);
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;

  const { data, error, isLoading, mutate: mutateGoals } = useSWR(
    user ? `progress-goals-${user.id}-${localDate}` : null,
    () =>
      fetcher(async () => {
        const [
          exercisesRes,
          goalsRes,
          weekRepsRes,
          monthRepsRes,
          yearRepsRes,
          fitnessGoalsRes,
          weekGymRes,
          monthGymRes,
          yearGymRes,
          weekRunRes,
          monthRunRes,
          yearRunRes,
        ] = await Promise.all([
          supabase.from("exercises").select("*").eq("user_id", user!.id).order("created_at", { ascending: true }),
          supabase.from("goals").select("*").eq("user_id", user!.id).eq("year", currentYear),
          supabase.from("daily_totals").select("exercise_id, reps").eq("user_id", user!.id).gte("log_date", weekStart).lte("log_date", localDate),
          supabase.from("daily_totals").select("exercise_id, reps").eq("user_id", user!.id).gte("log_date", monthStart).lte("log_date", localDate),
          supabase.from("daily_totals").select("exercise_id, reps").eq("user_id", user!.id).gte("log_date", `${currentYear}-01-01`).lte("log_date", `${currentYear}-12-31`),
          supabase.from("fitness_goals").select("*").eq("user_id", user!.id).eq("year", currentYear),
          supabase.from("gym_sessions").select("session_date").eq("user_id", user!.id).gte("session_date", weekStart).lte("session_date", localDate),
          supabase.from("gym_sessions").select("session_date").eq("user_id", user!.id).gte("session_date", monthStart).lte("session_date", localDate),
          supabase.from("gym_sessions").select("session_date").eq("user_id", user!.id).gte("session_date", `${currentYear}-01-01`).lte("session_date", localDate),
          supabase.from("runs").select("run_date").eq("user_id", user!.id).gte("run_date", weekStart).lte("run_date", localDate),
          supabase.from("runs").select("run_date").eq("user_id", user!.id).gte("run_date", monthStart).lte("run_date", localDate),
          supabase.from("runs").select("run_date").eq("user_id", user!.id).gte("run_date", `${currentYear}-01-01`).lte("run_date", localDate),
        ]);

        const goalMap = new Map<string, Goal>();
        goalsRes.data?.forEach((g) => goalMap.set(g.exercise_id, g));

        const weekRepsMap = new Map<string, number>();
        weekRepsRes.data?.forEach((r) => weekRepsMap.set(r.exercise_id, (weekRepsMap.get(r.exercise_id) || 0) + r.reps));

        const monthRepsMap = new Map<string, number>();
        monthRepsRes.data?.forEach((r) => monthRepsMap.set(r.exercise_id, (monthRepsMap.get(r.exercise_id) || 0) + r.reps));

        const yearRepsMap = new Map<string, number>();
        yearRepsRes.data?.forEach((r) => yearRepsMap.set(r.exercise_id, (yearRepsMap.get(r.exercise_id) || 0) + r.reps));

        const daysLeft = getDaysLeftInYear(localDate);
        const exercises = (exercisesRes.data || []).map((exercise) => {
          const goal = goalMap.get(exercise.id) || null;
          const yearReps = yearRepsMap.get(exercise.id) || 0;
          let dailyGoal = 0;
          if (goal) {
            const remaining = Math.max(0, goal.goal_reps - yearReps);
            dailyGoal = daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
          }
          return {
            ...exercise,
            weekReps: weekRepsMap.get(exercise.id) || 0,
            monthReps: monthRepsMap.get(exercise.id) || 0,
            yearReps,
            goal,
            dailyGoal,
            weeklyTarget: dailyGoal * 7,
          };
        });

        return {
          exercises,
          fitnessGoals: fitnessGoalsRes.data || [],
          weeklyGymDays: new Set(weekGymRes.data?.map((g) => g.session_date)).size,
          monthlyGymDays: new Set(monthGymRes.data?.map((g) => g.session_date)).size,
          yearlyGymDays: new Set(yearGymRes.data?.map((g) => g.session_date)).size,
          weeklyRunDays: new Set(weekRunRes.data?.map((r) => r.run_date)).size,
          monthlyRunDays: new Set(monthRunRes.data?.map((r) => r.run_date)).size,
          yearlyRunDays: new Set(yearRunRes.data?.map((r) => r.run_date)).size,
        } as ProgressGoalsData;
      }),
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
      keepPreviousData: true,
    }
  );

  return {
    data: data ?? null,
    isLoading,
    error,
    refresh: mutateGoals,
  };
}
