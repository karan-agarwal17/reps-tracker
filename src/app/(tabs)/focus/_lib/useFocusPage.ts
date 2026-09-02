"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import useSWR, { mutate } from "swr";
import { useLocalDate, getWeekStartDate, getPreviousDay, getNextDay, getDayOfWeek } from "@/hooks/useLocalDate";
import { useFocusData, useWeeklyPlan } from "@/hooks/data";
import { exerciseService, gymService, runService, activityService } from "@/lib/services";
import { useAuth } from "@/hooks/useAuth";
import { hapticSuccess, hapticHeavy } from "@/lib/haptics";
import { checkForPRs } from "@/lib/services/prService";
import {
  computeEarnedBadges,
  BADGE_META,
  type BadgeKey,
} from "@/lib/services/badgeService";
import { seasonService } from "@/lib/services/seasonService";
import { getSeasonDayNumber } from "@/lib/services/seasonService";
import { cacheKeys } from "@/hooks/data/cacheKeys";
import type { FitnessGoal } from "@/lib/supabase/types";
import { useToast } from "@/components/ui/Toast";
import { DEFAULT_WEEK_TEMPLATE, dayHasType } from "@/lib/schemas";
import { getActivityIcon } from "@/lib/constants/activityIcons";
import { supabase } from "@/lib/supabase/client";
import type { WorkoutType, QuickLogData } from "@/components/focus/QuickLogModal";

export function useFocusPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [selectedDate, setSelectedDate] = useState(localDate);
  const { data, isLoading, refresh, localDate: todayDate } = useFocusData(selectedDate);
  const { showToast } = useToast();

  // Fetch user profile for first name
  const { data: profileFirstName } = useSWR(
    user ? `profile-name-${user.id}` : null,
    async () => {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("first_name")
        .eq("user_id", user!.id)
        .maybeSingle();
      return profile?.first_name ?? null;
    },
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  );

  // Weekly plan hook
  const weekStart = getWeekStartDate(selectedDate);
  const { savePlan, revertToTemplate } = useWeeklyPlan(weekStart);

  // Modal state
  const [showPlanEditor, setShowPlanEditor] = useState(false);
  const [quickLogType, setQuickLogType] = useState<WorkoutType | null>(null);

  // Quick-add reps debounce timers
  const quickRepsTimers = useRef<Record<string, NodeJS.Timeout>>({});

  // Flush pending quick-reps saves on unmount
  useEffect(() => {
    const timers = quickRepsTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // ── Badge evaluation ──────────────────────────────────────────────────
  const season = data?.season ?? null;

  useEffect(() => {
    if (!data || !user) return;
    const weeklyTargeted = data.exercises.filter(
      (e) => e.goal?.weekly_reps != null && e.goal.weekly_reps > 0
    );
    const allWeeklyTargetsMet =
      weeklyTargeted.length > 0
        ? weeklyTargeted.every((e) => e.weekReps >= (e.goal?.weekly_reps ?? 0))
        : null;

    const weeklyWorkoutGoal = (type: "gym" | "run"): FitnessGoal | undefined =>
      data.fitnessGoals.find((g) => g.goal_type === type && g.period === "weekly");
    const gymTarget = weeklyWorkoutGoal("gym")?.days_per_week ?? 0;
    const runTarget = weeklyWorkoutGoal("run")?.days_per_week ?? 0;
    const workoutGoalsMet =
      gymTarget > 0 || runTarget > 0
        ? (gymTarget === 0 || data.weeklyGymDays >= gymTarget) &&
          (runTarget === 0 || data.weeklyRunDays >= runTarget)
        : null;

    const earned = computeEarnedBadges({
      repsStreak: data.repsStreak,
      seasonTotalReps: data.seasonTotalReps,
      gapDays: data.gapDays,
      allWeeklyTargetsMet,
      workoutGoalsMet,
    });
    if (earned.length === 0) return;

    seasonService
      .awardBadges(user.id, data.season.seasonNumber, earned)
      .then((result) => {
        if (result.error || !result.data) return;
        for (const badge of result.data) {
          const meta = BADGE_META[badge.badge_key as BadgeKey];
          if (meta) {
            showToast(`${meta.emoji} Badge earned: ${meta.label}`, "pr");
          }
        }
        if (result.data.length > 0) {
          mutate(cacheKeys.progressGoals(user.id, todayDate));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.seasonTotalReps, data?.repsStreak, data?.gapDays, user?.id]);

  // Extract data from hook result
  const exercises = useMemo(() => data?.exercises ?? [], [data?.exercises]);
  const todayHasGym = data?.todayHasGym ?? false;
  const todayHasRun = data?.todayHasRun ?? false;
  const todayHasActivity = data?.todayHasActivity ?? false;
  const repsStreak = data?.repsStreak ?? 0;
  const workoutStreak = data?.workoutStreak ?? 0;
  const todayRepsComplete = data?.todayRepsComplete ?? true;
  const todayWorkoutComplete = data?.todayWorkoutComplete ?? true;
  const effectiveWeekPlan = data?.effectiveWeekPlan ?? DEFAULT_WEEK_TEMPLATE;
  const isWeekCustomized = data?.isWeekCustomized ?? false;
  const todayDayPlan = data?.todayDayPlan ?? [];

  const handleQuickReps = useCallback(
    (exerciseId: string, currentReps: number, delta: number) => {
      if (!user) return;
      const newReps = Math.max(0, currentReps + delta);

      // Optimistic update via SWR cache
      refresh(
        (current) => {
          if (!current) return current;
          return {
            ...current,
            exercises: current.exercises.map((e) =>
              e.id === exerciseId ? { ...e, todayReps: newReps } : e
            ),
          };
        },
        false
      );

      // Clear existing timer for this exercise
      if (quickRepsTimers.current[exerciseId]) {
        clearTimeout(quickRepsTimers.current[exerciseId]);
      }

      // Debounced server save
      quickRepsTimers.current[exerciseId] = setTimeout(async () => {
        const result = await exerciseService.updateReps(user.id, {
          exercise_id: exerciseId,
          log_date: selectedDate,
          reps: newReps,
        });

        if (result.error) {
          refresh();
        } else {
          mutate(
            (key) =>
              typeof key === "string" && key.startsWith(`exercise-detail-${user.id}-${exerciseId}`),
            undefined,
            { revalidate: true }
          );

          const totalDailyReps = exercises.reduce((sum, e) =>
            sum + (e.id === exerciseId ? newReps : e.todayReps), 0
          );
          const prs = checkForPRs({ dailyReps: totalDailyReps });
          if (prs.length > 0) {
            showToast(`New Personal Record! ${prs[0].label}: ${prs[0].value} ${prs[0].unit}`, "pr");
          }
        }

        delete quickRepsTimers.current[exerciseId];
      }, 300);
    },
    [user, selectedDate, refresh, exercises, showToast]
  );

  // Get user's signup date (fallback to 2026-01-01 for safety)
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";

  // Navigation controls
  const canGoPrev = selectedDate > userStartDate;
  const canGoNext = true;
  const isToday = selectedDate === todayDate;
  const isFutureDate = selectedDate > todayDate;

  const goToPreviousDay = useCallback(() => {
    const prev = getPreviousDay(selectedDate);
    if (prev >= userStartDate) {
      setSelectedDate(prev);
    }
  }, [selectedDate, userStartDate]);

  const goToNextDay = useCallback(() => {
    const next = getNextDay(selectedDate);
    setSelectedDate(next);
  }, [selectedDate]);

  const goToToday = useCallback(() => {
    setSelectedDate(todayDate);
  }, [todayDate]);

  const goToWeekDay = useCallback((dayIndex: number) => {
    const [y, m, d] = weekStart.split("-").map(Number);
    const base = new Date(y, m - 1, d);
    const offset = dayIndex === 0 ? 6 : dayIndex - 1;
    base.setDate(base.getDate() + offset);
    const targetDate = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
    if (targetDate >= userStartDate) {
      setSelectedDate(targetDate);
    }
  }, [weekStart, userStartDate]);

  // Quick-log save handler
  const handleQuickLog = useCallback(async (logData: QuickLogData) => {
    if (!user) return;
    try {
      const notes = logData.notes ?? null;
      if (logData.type === "gym") {
        await gymService.addSession(user.id, { session_date: selectedDate, notes });
      } else if (logData.type === "run") {
        await runService.addRun(user.id, {
          run_date: selectedDate,
          run_type: logData.runType!,
          distance_miles: logData.distanceMiles!,
          notes,
        });
      } else if (logData.type === "activity") {
        await activityService.addActivity(user.id, {
          activity_date: selectedDate,
          activity_type: logData.activityType || "Activity",
          activity_type_id: logData.activityTypeId ?? null,
          duration_minutes: logData.durationMinutes ?? null,
          notes,
        });
      }
      hapticSuccess();
      showToast(`${logData.type === "gym" ? "Gym session" : logData.type === "run" ? "Run" : "Activity"} logged`, "success");
      mutate((key: string) => typeof key === "string" && key.startsWith("focus-data-"), undefined, { revalidate: true });
      mutate((key: string) => typeof key === "string" && key.startsWith("dashboard-stats-"), undefined, { revalidate: true });
    } catch {
      showToast("Failed to save", "error");
    }
    setQuickLogType(null);
  }, [user, selectedDate, showToast]);

  // Filter exercises that have goals set
  const exercisesWithGoals = exercises.filter((e) => e.goal !== null);

  // Day of week for selected date
  const selectedDayOfWeek = getDayOfWeek(selectedDate);

  // Determine what's scheduled based on the day plan
  const isGymScheduledToday = dayHasType(todayDayPlan, "gym");
  const isRunScheduledToday = dayHasType(todayDayPlan, "run");
  const isActivityScheduledToday = dayHasType(todayDayPlan, "activity");
  const isRestDay = todayDayPlan.length === 0;

  // Get specific activity items from the day plan
  const scheduledActivities = todayDayPlan.filter((item) => item.type === "activity");

  // Show workout items if scheduled OR if already logged
  const showGymItem = isGymScheduledToday || todayHasGym;
  const showRunItem = isRunScheduledToday || todayHasRun;
  const showActivityItem = isActivityScheduledToday || todayHasActivity;

  // Calculate completion stats
  const completedExercises = exercisesWithGoals.filter(
    (e) => e.dailyGoal > 0 && e.todayReps >= e.dailyGoal
  ).length;

  const plannedWorkoutCount =
    (isGymScheduledToday ? 1 : 0) +
    (isRunScheduledToday ? 1 : 0) +
    (isActivityScheduledToday ? 1 : 0);
  const completedPlannedWorkoutCount =
    (isGymScheduledToday && todayHasGym ? 1 : 0) +
    (isRunScheduledToday && todayHasRun ? 1 : 0) +
    (isActivityScheduledToday && todayHasActivity ? 1 : 0);

  const workoutItemCount =
    (showGymItem ? 1 : 0) + (showRunItem ? 1 : 0) + (showActivityItem ? 1 : 0);

  const totalItems = exercisesWithGoals.length + plannedWorkoutCount;
  const completedItems = completedExercises + completedPlannedWorkoutCount;

  // Check streak PRs whenever streak data changes
  useEffect(() => {
    if (repsStreak > 0 || workoutStreak > 0) {
      const streakPRs = checkForPRs({ streak: Math.max(repsStreak, workoutStreak) });
      if (streakPRs.length > 0) {
        showToast(`New Personal Record! ${streakPRs[0].label}: ${streakPRs[0].value} ${streakPRs[0].unit}`, "pr");
      }
    }
  }, [repsStreak, workoutStreak, showToast]);

  const hasRepGoals = exercisesWithGoals.some((e) => e.dailyGoal > 0);
  const hasWorkoutSchedule = workoutItemCount > 0;
  const hasAnyGoals = totalItems > 0;

  const repsProgress = (() => {
    const totalGoal = exercisesWithGoals.reduce((sum, e) => sum + (e.dailyGoal || 0), 0);
    const totalDone = exercisesWithGoals.reduce((sum, e) => sum + e.todayReps, 0);
    return totalGoal > 0 ? totalDone / totalGoal : 0;
  })();

  const overallProgress = totalItems > 0 ? completedItems / totalItems : 0;

  const allComplete = !isFutureDate && totalItems > 0 && completedItems === totalItems;
  const prevAllCompleteRef = useRef(false);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (allComplete && !prevAllCompleteRef.current && isToday) {
      hapticHeavy();
      queueMicrotask(() => setShowCelebration(true));
    }
    prevAllCompleteRef.current = allComplete;
  }, [allComplete, isToday]);

  // Resolve activity icon for scheduled activities using the shared helper
  const activityIconResolved =
    scheduledActivities.length > 0
      ? getActivityIcon(
          (scheduledActivities[0] as Record<string, unknown>).icon as string || "",
          scheduledActivities[0].name || "Activity"
        )
      : "⚡";

  return {
    // Auth & date
    user,
    profileFirstName: profileFirstName ?? null,
    selectedDate,
    isToday,
    isFutureDate,
    isLoading,
    todayDate,

    // Navigation
    canGoPrev,
    canGoNext,
    goToPreviousDay,
    goToNextDay,
    goToToday,
    goToWeekDay,

    // Weekly plan
    weekStart,
    effectiveWeekPlan,
    isWeekCustomized,
    selectedDayOfWeek,
    showPlanEditor,
    setShowPlanEditor,
    savePlan,
    revertToTemplate,
    refresh,

    // Exercises & reps
    exercisesWithGoals,
    handleQuickReps,
    repsProgress,

    // Season
    season,
    seasonDay: season ? getSeasonDayNumber(season.seasonStartDate, todayDate) : null,

    // Streaks
    repsStreak,
    workoutStreak,
    todayRepsComplete,
    todayWorkoutComplete,
    hasRepGoals,
    hasWorkoutSchedule,

    // Workout items
    todayHasGym,
    todayHasRun,
    todayHasActivity,
    showGymItem,
    showRunItem,
    showActivityItem,
    isRestDay,
    workoutItemCount,
    scheduledActivities,
    activityIconResolved,

    // Progress
    completedItems,
    totalItems,
    overallProgress,
    allComplete,
    hasAnyGoals,

    // Celebration
    showCelebration,

    // Quick log
    quickLogType,
    setQuickLogType,
    handleQuickLog,
  };
}
