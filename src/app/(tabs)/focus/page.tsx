"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { useLocalDate, getWeekStartDate, getPreviousDay, getNextDay, getDayOfWeek, DAY_NAMES } from "@/hooks/useLocalDate";
import { useFocusData, useWeeklyPlan, cacheKeys } from "@/hooks/data";
import { exerciseService, gymService, runService, activityService } from "@/lib/services";
import { FocusSkeleton } from "@/components/Skeleton";
import DateNavigator from "@/components/DateNavigator";
import { StreakBadges } from "@/components/StreakBadges";
import { WeeklyPlanEditor, WeeklyPlanDisplay } from "@/components/WeeklyPlanEditor";
import { useAuth } from "@/hooks/useAuth";
import { hapticLight, hapticSuccess, hapticHeavy } from "@/lib/haptics";
import Greeting from "@/components/Greeting";
import ActivityRings from "@/components/ActivityRings";
import AnimatedNumber from "@/components/AnimatedNumber";
import TappableNumber from "@/components/TappableNumber";
import Celebration from "@/components/Celebration";
import { motion } from "framer-motion";
import { cardPress, staggerContainer, staggerItem, pageEnter } from "@/lib/motion";
import { checkForPRs } from "@/lib/services/prService";
import { useToast } from "@/components/Toast";
import type { DayPlansArray, DayPlan, PlanItem } from "@/lib/schemas";
import { DEFAULT_WEEK_TEMPLATE, dayHasType } from "@/lib/schemas";
import QuickLogModal, { type WorkoutType, type QuickLogData } from "@/components/QuickLogModal";

// Fallback icons for activity types (when stored icon is invalid like "star")
const ACTIVITY_ICON_FALLBACK: Record<string, string> = {
  Golf: "⛳",
  Badminton: "🏸",
  Swimming: "🏊",
  Hiking: "🥾",
  Soccer: "⚽",
  Cycling: "🚴",
  Yoga: "🧘",
  Tennis: "🎾",
  Squash: "🎾",
  Other: "⚡",
};

// Get display icon for an activity (handles legacy "star" values)
function getActivityIcon(item: PlanItem): string {
  // Check if item has an icon property (legacy data might have this)
  const icon = (item as Record<string, unknown>).icon as string | undefined;
  const name = item.name || "Activity";

  // If icon exists and looks like a word (not an emoji), use fallback
  if (icon && /^[a-z]+$/i.test(icon)) {
    return ACTIVITY_ICON_FALLBACK[name] || "⚡";
  }
  // If icon exists and is an emoji, use it
  if (icon && !/^[a-z]+$/i.test(icon)) {
    return icon;
  }
  // No icon, use fallback based on name
  return ACTIVITY_ICON_FALLBACK[name] || "⚡";
}

export default function FocusPage() {
  const router = useRouter();
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [selectedDate, setSelectedDate] = useState(localDate);
  const { data, isLoading, refresh, localDate: todayDate } = useFocusData(selectedDate);
  const { showToast } = useToast();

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
    return () => {
      Object.values(quickRepsTimers.current).forEach(clearTimeout);
    };
  }, []);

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
          // Revert on error
          refresh();
        } else {
          // Invalidate exercise detail cache
          mutate(
            (key) =>
              typeof key === "string" && key.startsWith(`exercise-detail-${user.id}-${exerciseId}`),
            undefined,
            { revalidate: true }
          );

          // Check for personal records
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
    [user, selectedDate, refresh]
  );

  // Get user's signup date (fallback to 2026-01-01 for safety)
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";

  // Navigation controls - allow scrolling into future for rescheduling
  const canGoPrev = selectedDate > userStartDate;
  const canGoNext = true; // Allow future dates for viewing schedules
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

  // Navigate to a specific day within the current week (0=Sun, 6=Sat)
  // weekStart is Monday. Convert plan index (Sun=0..Sat=6) to date offset from Monday.
  // Mon=+0, Tue=+1, ..., Sat=+5, Sun=+6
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
        await gymService.addSession(user.id, {
          session_date: selectedDate,
          notes,
        });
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
      // Invalidate focus data so completion flags update
      mutate((key: string) => typeof key === "string" && key.startsWith("focus-data-"), undefined, { revalidate: true });
      mutate((key: string) => typeof key === "string" && key.startsWith("dashboard-stats-"), undefined, { revalidate: true });
    } catch {
      showToast("Failed to save", "error");
    }
    setQuickLogType(null);
  }, [user, selectedDate, showToast]);

  // Extract data from hook result
  const exercises = data?.exercises ?? [];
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

  // Filter exercises that have goals set
  const exercisesWithGoals = exercises.filter((e) => e.goal !== null);

  // Day of week for selected date
  const selectedDayOfWeek = getDayOfWeek(selectedDate);

  // Determine what's scheduled based on the day plan (array of items)
  const isGymScheduledToday = dayHasType(todayDayPlan, "gym");
  const isRunScheduledToday = dayHasType(todayDayPlan, "run");
  const isActivityScheduledToday = dayHasType(todayDayPlan, "activity");
  const isRestDay = todayDayPlan.length === 0;

  // Get specific activity items from the day plan
  const scheduledActivities = todayDayPlan.filter((item) => item.type === "activity");

  // Show workout items if scheduled OR if already logged (for unplanned activities)
  const showGymItem = isGymScheduledToday || todayHasGym;
  const showRunItem = isRunScheduledToday || todayHasRun;
  const showActivityItem = isActivityScheduledToday || todayHasActivity;

  // Calculate completion stats
  const completedExercises = exercisesWithGoals.filter(
    (e) => e.dailyGoal > 0 && e.todayReps >= e.dailyGoal
  ).length;

  // Planned items only (for the denominator / activity rings)
  const plannedWorkoutCount =
    (isGymScheduledToday ? 1 : 0) +
    (isRunScheduledToday ? 1 : 0) +
    (isActivityScheduledToday ? 1 : 0);
  const completedPlannedWorkoutCount =
    (isGymScheduledToday && todayHasGym ? 1 : 0) +
    (isRunScheduledToday && todayHasRun ? 1 : 0) +
    (isActivityScheduledToday && todayHasActivity ? 1 : 0);

  // Count shown items for UI (includes unscheduled logged workouts)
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

  // Reps progress for activity rings (fraction of total daily reps goal met)
  const repsProgress = useMemo(() => {
    const totalGoal = exercisesWithGoals.reduce((sum, e) => sum + (e.dailyGoal || 0), 0);
    const totalDone = exercisesWithGoals.reduce((sum, e) => sum + e.todayReps, 0);
    return totalGoal > 0 ? totalDone / totalGoal : 0;
  }, [exercisesWithGoals]);

  const overallProgress = totalItems > 0 ? completedItems / totalItems : 0;

  const allComplete = !isFutureDate && totalItems > 0 && completedItems === totalItems;
  const prevAllCompleteRef = useRef(false);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (allComplete && !prevAllCompleteRef.current && isToday) {
      hapticHeavy();
      setShowCelebration(true);
    }
    prevAllCompleteRef.current = allComplete;
  }, [allComplete, isToday]);

  if (isLoading) {
    return <FocusSkeleton />;
  }

  return (
    <motion.div className="space-y-5" variants={pageEnter} initial="hidden" animate="show">
      <Celebration trigger={showCelebration && isToday} dateStr={selectedDate} />

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <Greeting email={user?.email} />
          <h1 className="text-2xl font-bold tracking-tight">Today</h1>
        </div>
        <DateNavigator
          selectedDate={selectedDate}
          onPrevious={goToPreviousDay}
          onNext={goToNextDay}
          onToday={goToToday}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          isToday={isToday}
        />
      </div>

      {/* ── Streak Badges ── */}
      {isToday && (hasRepGoals || hasWorkoutSchedule) && (
        <StreakBadges
          repsStreak={repsStreak}
          workoutStreak={workoutStreak}
          todayRepsComplete={todayRepsComplete}
          todayWorkoutComplete={todayWorkoutComplete}
          hasRepGoals={hasRepGoals}
          hasWorkoutSchedule={hasWorkoutSchedule}
        />
      )}

      {/* ── Weekly Plan Strip ── */}
      <WeeklyPlanDisplay
        weekStart={weekStart}
        plan={effectiveWeekPlan}
        selectedDayIndex={selectedDayOfWeek}
        isCustomized={isWeekCustomized}
        onEditClick={() => setShowPlanEditor(true)}
        onDayClick={goToWeekDay}
      />

      {hasAnyGoals ? (
        <>
          {/* ── Progress Summary Card ── */}
          <motion.div
            variants={staggerItem}
            className={`relative overflow-hidden rounded-2xl p-5 transition-colors duration-500 ${
              allComplete
                ? "bg-gradient-to-br from-green-500 to-emerald-600"
                : "bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800"
            }`}
          >
            {/* Subtle decorative circle */}
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/[0.07]" />
            <div className="absolute -right-2 top-8 h-16 w-16 rounded-full bg-white/[0.05]" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/70">
                  {isFutureDate
                    ? "Scheduled"
                    : allComplete
                    ? "All done"
                    : isToday
                    ? "Today's progress"
                    : "Logged"
                  }
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-white">
                  {completedItems}<span className="text-lg font-medium text-white/50"> / {totalItems}</span>
                </p>
              </div>

              {/* Circular progress ring */}
              <div className="relative h-16 w-16">
                <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
                  <circle
                    cx="32" cy="32" r="26"
                    fill="none"
                    stroke="rgba(255,255,255,0.15)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="32" cy="32" r="26"
                    fill="none"
                    stroke="white"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 26}
                    strokeDashoffset={2 * Math.PI * 26 * (1 - (isFutureDate ? 0 : Math.min(overallProgress, 1)))}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  {allComplete ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-6 w-6 text-white">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  ) : (
                    <span className="text-sm font-bold text-white">
                      {isFutureDate ? "0" : Math.round(overallProgress * 100)}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── Goals Cards ── */}
          <motion.div className="space-y-3" variants={staggerContainer} initial="hidden" animate="show">

            {/* Section label */}
            {exercisesWithGoals.length > 0 && (
              <motion.p variants={staggerItem} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
                Reps
              </motion.p>
            )}

            {/* ── Rep Exercise Cards ── */}
            {exercisesWithGoals.map((exercise) => {
              const isComplete =
                !isFutureDate && exercise.dailyGoal > 0 && exercise.todayReps >= exercise.dailyGoal;
              const progress =
                exercise.dailyGoal > 0
                  ? Math.min(100, (exercise.todayReps / exercise.dailyGoal) * 100)
                  : 0;

              return (
                <motion.button
                  key={exercise.id}
                  variants={staggerItem}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => router.push(`/log/reps/${exercise.id}`)}
                  className={`relative w-full overflow-hidden rounded-2xl p-4 text-left transition-all ${
                    isComplete
                      ? "bg-gradient-to-br from-green-500/15 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/10"
                      : "bg-gradient-to-br from-blue-500/10 to-indigo-500/8 dark:from-blue-500/15 dark:to-indigo-500/10"
                  }`}
                >
                  {/* Top row: name + controls */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isComplete && (
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-3 w-3 text-white">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                          </svg>
                        </div>
                      )}
                      <p className={`text-base font-semibold truncate ${isComplete ? "text-green-700 dark:text-green-300" : "text-foreground"}`}>
                        {exercise.name}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isFutureDate && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); hapticLight(); handleQuickReps(exercise.id, exercise.todayReps, -1); }}
                          disabled={exercise.todayReps <= 0}
                          className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-500 transition-all active:scale-90 disabled:opacity-25 dark:bg-red-500/15 dark:text-red-400"
                          aria-label={`Decrease ${exercise.name} reps`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                          </svg>
                        </button>
                      )}
                      {!isFutureDate && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); hapticLight(); handleQuickReps(exercise.id, exercise.todayReps, +1); }}
                          className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-500/10 text-green-500 transition-all active:scale-90 dark:bg-green-500/15 dark:text-green-400"
                          aria-label={`Increase ${exercise.name} reps`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom row: large number + progress */}
                  <div className="mt-3 flex items-end justify-between">
                    <div className={`tabular-nums ${
                      isFutureDate
                        ? "text-blue-500 dark:text-blue-400"
                        : isComplete
                        ? "text-green-600 dark:text-green-400"
                        : "text-foreground"
                    }`}>
                      {isFutureDate ? (
                        <span className="text-2xl font-bold">{exercise.dailyGoal}<span className="ml-1 text-sm font-medium opacity-60">reps</span></span>
                      ) : (
                        <span className="inline-flex items-baseline gap-1">
                          <TappableNumber
                            value={exercise.todayReps}
                            onChange={(v) => handleQuickReps(exercise.id, exercise.todayReps, v - exercise.todayReps)}
                            className="text-2xl px-0.5"
                            label={`${exercise.name} reps`}
                          />
                          <span className="text-sm font-medium opacity-50">/ {exercise.dailyGoal}</span>
                        </span>
                      )}
                    </div>

                    {/* Chevron */}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-muted-foreground/50 shrink-0">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>

                  {/* Progress bar */}
                  {!isFutureDate && (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.06]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isComplete ? "bg-green-500" : "bg-blue-500"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </motion.button>
              );
            })}

            {/* Workout section label */}
            {(showGymItem || showRunItem || showActivityItem) && (
              <motion.p variants={staggerItem} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1 pt-1">
                Workouts
              </motion.p>
            )}

            {/* ── Gym Card ── */}
            {showGymItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => isFutureDate ? undefined : setQuickLogType("gym")}
                className={`relative w-full overflow-hidden rounded-2xl p-5 text-left transition-all ${
                  !isFutureDate && todayHasGym
                    ? "bg-gradient-to-br from-green-500/15 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/10"
                    : "bg-gradient-to-br from-purple-500/12 to-violet-500/8 dark:from-purple-500/20 dark:to-violet-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      !isFutureDate && todayHasGym
                        ? "bg-green-500/15 dark:bg-green-500/20"
                        : "bg-purple-500/15 dark:bg-purple-500/20"
                    }`}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className={`h-5 w-5 ${!isFutureDate && todayHasGym ? "text-green-600 dark:text-green-400" : "text-purple-600 dark:text-purple-400"}`}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6.75 7.5h-.75a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h.75m10.5-9h.75a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-.75M6.75 7.5v9m10.5-9v9m-10.5-4.5h10.5"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className={`text-base font-semibold ${!isFutureDate && todayHasGym ? "text-green-700 dark:text-green-300" : "text-foreground"}`}>
                        Gym
                      </p>
                      <p className={`text-sm ${
                        isFutureDate
                          ? "text-purple-500 dark:text-purple-400"
                          : todayHasGym
                          ? "text-green-600/70 dark:text-green-400/70"
                          : "text-muted-foreground"
                      }`}>
                        {isFutureDate ? "Scheduled" : todayHasGym ? "Completed" : "Tap to log session"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isFutureDate && todayHasGym && (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-3.5 w-3.5 text-white">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                      </div>
                    )}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-muted-foreground/50">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </div>
              </motion.button>
            )}

            {/* ── Run Card ── */}
            {showRunItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => isFutureDate ? undefined : setQuickLogType("run")}
                className={`relative w-full overflow-hidden rounded-2xl p-5 text-left transition-all ${
                  !isFutureDate && todayHasRun
                    ? "bg-gradient-to-br from-green-500/15 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/10"
                    : "bg-gradient-to-br from-emerald-500/12 to-teal-500/8 dark:from-emerald-500/20 dark:to-teal-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                      !isFutureDate && todayHasRun
                        ? "bg-green-500/15 dark:bg-green-500/20"
                        : "bg-emerald-500/15 dark:bg-emerald-500/20"
                    }`}>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className={`h-5 w-5 ${!isFutureDate && todayHasRun ? "text-green-600 dark:text-green-400" : "text-emerald-600 dark:text-emerald-400"}`}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className={`text-base font-semibold ${!isFutureDate && todayHasRun ? "text-green-700 dark:text-green-300" : "text-foreground"}`}>
                        Running
                      </p>
                      <p className={`text-sm ${
                        isFutureDate
                          ? "text-emerald-500 dark:text-emerald-400"
                          : todayHasRun
                          ? "text-green-600/70 dark:text-green-400/70"
                          : "text-muted-foreground"
                      }`}>
                        {isFutureDate ? "Scheduled" : todayHasRun ? "Completed" : "Tap to log run"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isFutureDate && todayHasRun && (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-3.5 w-3.5 text-white">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                      </div>
                    )}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-muted-foreground/50">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </div>
              </motion.button>
            )}

            {/* ── Activity Card ── */}
            {showActivityItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => isFutureDate ? undefined : setQuickLogType("activity")}
                className={`relative w-full overflow-hidden rounded-2xl p-5 text-left transition-all ${
                  !isFutureDate && todayHasActivity
                    ? "bg-gradient-to-br from-green-500/15 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/10"
                    : "bg-gradient-to-br from-sky-500/12 to-blue-500/8 dark:from-sky-500/20 dark:to-blue-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${
                      !isFutureDate && todayHasActivity
                        ? "bg-green-500/15 dark:bg-green-500/20"
                        : "bg-sky-500/15 dark:bg-sky-500/20"
                    }`}>
                      {scheduledActivities.length > 0
                        ? getActivityIcon(scheduledActivities[0])
                        : "⚡"}
                    </div>
                    <div>
                      <p className={`text-base font-semibold ${!isFutureDate && todayHasActivity ? "text-green-700 dark:text-green-300" : "text-foreground"}`}>
                        {scheduledActivities.length > 0 && scheduledActivities[0].name
                          ? scheduledActivities[0].name
                          : "Activity"}
                      </p>
                      <p className={`text-sm ${
                        isFutureDate
                          ? "text-sky-500 dark:text-sky-400"
                          : todayHasActivity
                          ? "text-green-600/70 dark:text-green-400/70"
                          : "text-muted-foreground"
                      }`}>
                        {isFutureDate ? "Scheduled" : todayHasActivity ? "Completed" : "Tap to log activity"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isFutureDate && todayHasActivity && (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="h-3.5 w-3.5 text-white">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                      </div>
                    )}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-muted-foreground/50">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </div>
              </motion.button>
            )}

            {/* ── Rest Day ── */}
            {isRestDay && !isFutureDate && workoutItemCount === 0 && (
              <motion.div
                variants={staggerItem}
                className="rounded-2xl bg-gradient-to-br from-slate-500/8 to-gray-500/5 dark:from-slate-500/15 dark:to-gray-500/8 p-5 text-center"
              >
                <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 opacity-60">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                  </svg>
                  <span className="text-sm font-medium">Rest Day</span>
                  <span className="text-xs opacity-60">No workout scheduled</span>
                </div>
              </motion.div>
            )}
          </motion.div>
        </>
      ) : (
        /* ── Empty State ── */
        <div className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/8 to-indigo-500/5 dark:from-blue-500/15 dark:to-indigo-500/8 px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-8 w-8 text-primary"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-bold">No goals set yet</h3>
          <p className="mb-6 max-w-xs text-sm text-muted-foreground">
            Set up your weekly workout plan and rep goals to see your daily targets here.
          </p>
          <button
            onClick={() => setShowPlanEditor(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
          >
            Set up weekly plan
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Quick Log Modal */}
      {quickLogType && (
        <QuickLogModal
          type={quickLogType}
          date={selectedDate}
          activityName={
            quickLogType === "activity" && scheduledActivities.length > 0
              ? scheduledActivities[0].name || undefined
              : undefined
          }
          activityIcon={
            quickLogType === "activity" && scheduledActivities.length > 0
              ? getActivityIcon(scheduledActivities[0])
              : undefined
          }
          onSave={handleQuickLog}
          onClose={() => setQuickLogType(null)}
        />
      )}

      {/* Weekly Plan Editor Modal */}
      {showPlanEditor && (
        <WeeklyPlanEditor
          weekStart={weekStart}
          currentPlan={effectiveWeekPlan}
          isCustomized={isWeekCustomized}
          onSave={savePlan}
          onRevert={revertToTemplate}
          onClose={async () => {
            // Refresh focus data BEFORE closing modal to ensure UI shows updated data
            await refresh();
            setShowPlanEditor(false);
          }}
        />
      )}
    </motion.div>
  );
}
