"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { useLocalDate, getWeekStartDate, getPreviousDay, getNextDay } from "@/hooks/useLocalDate";
import { useFocusData, useWeeklyPlan, cacheKeys } from "@/hooks/data";
import { exerciseService } from "@/lib/services";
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

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

// Helper to get day of week
function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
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

  // Count items based on day plan (includes both scheduled AND logged unscheduled)
  const getWorkoutItemCount = () => {
    let count = 0;
    if (showGymItem) count++;
    if (showRunItem) count++;
    if (showActivityItem) count++;
    return count;
  };

  const getCompletedWorkoutCount = () => {
    let count = 0;
    if (showGymItem && todayHasGym) count++;
    if (showRunItem && todayHasRun) count++;
    if (showActivityItem && todayHasActivity) count++;
    return count;
  };

  const workoutItemCount = getWorkoutItemCount();
  const completedWorkoutCount = getCompletedWorkoutCount();

  const totalItems = exercisesWithGoals.length + workoutItemCount;
  const completedItems = completedExercises + completedWorkoutCount;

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
    <motion.div className="space-y-6" variants={pageEnter} initial="hidden" animate="show">
      <Celebration trigger={showCelebration && isToday} dateStr={selectedDate} />
      {/* Header with Day Navigation */}
      <div className="flex items-center justify-between">
        <div>
          <Greeting email={user?.email} />
          <h1 className="text-2xl font-bold">Focus</h1>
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

      {/* Streak Badges - only show for today */}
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

      {/* Weekly Plan Display */}
      <WeeklyPlanDisplay
        weekStart={weekStart}
        plan={effectiveWeekPlan}
        selectedDayIndex={selectedDayOfWeek}
        isCustomized={isWeekCustomized}
        onEditClick={() => setShowPlanEditor(true)}
      />

      {hasAnyGoals ? (
        <>
          {/* Activity Rings Progress */}
          <div className={`rounded-xl border p-4 transition-colors duration-500 ${
            allComplete
              ? "border-green-500/20 bg-gradient-to-br from-green-500/15 to-green-500/5"
              : "border-border bg-gradient-to-br from-primary/15 to-primary/5"
          }`}>
            <ActivityRings
              repsProgress={repsProgress}
              gymDone={todayHasGym}
              runDone={todayHasRun}
              totalItems={totalItems}
              completedItems={completedItems}
              isFutureDate={isFutureDate}
              label={
                isFutureDate
                  ? undefined
                  : isToday
                  ? `${completedItems} of ${totalItems} complete`
                  : `${completedItems} of ${totalItems} logged`
              }
            />
          </div>

          {/* Goals List */}
          <motion.div className="space-y-3" variants={staggerContainer} initial="hidden" animate="show">
            {/* Rep Exercise Goals */}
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
                  className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50"
                >
                  <div className="flex items-center gap-3">
                    {/* Checkbox / Calendar icon */}
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        isFutureDate
                          ? "border-blue-500/50 bg-blue-500/10"
                          : isComplete
                          ? "border-green-500 bg-green-500"
                          : "border-muted-foreground/30"
                      }`}
                    >
                      {isFutureDate ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3 text-blue-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                        </svg>
                      ) : isComplete ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={3}
                          stroke="currentColor"
                          className="h-3.5 w-3.5 text-white"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m4.5 12.75 6 6 9-13.5"
                          />
                        </svg>
                      ) : null}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p
                          className={`font-medium ${isComplete ? "text-muted-foreground line-through" : ""}`}
                        >
                          {exercise.name}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isFutureDate && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); hapticLight(); handleQuickReps(exercise.id, exercise.todayReps, -1); }}
                              disabled={exercise.todayReps <= 0}
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 transition-all active:scale-95 disabled:opacity-30 dark:bg-red-950 dark:text-red-400"
                              aria-label={`Decrease ${exercise.name} reps`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                              </svg>
                            </button>
                          )}
                          <div
                            className={`text-sm tabular-nums min-w-[4rem] text-center ${
                              isFutureDate
                                ? "text-blue-500"
                                : isComplete
                                ? "text-green-600 dark:text-green-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {isFutureDate ? `${exercise.dailyGoal} reps` : (
                              <span className="inline-flex items-baseline gap-0.5">
                                <TappableNumber
                                  value={exercise.todayReps}
                                  onChange={(v) => handleQuickReps(exercise.id, exercise.todayReps, v - exercise.todayReps)}
                                  className="text-sm px-1"
                                  label={`${exercise.name} reps`}
                                />
                                <span>/{exercise.dailyGoal}</span>
                              </span>
                            )}
                          </div>
                          {!isFutureDate && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); hapticLight(); handleQuickReps(exercise.id, exercise.todayReps, +1); }}
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600 transition-all active:scale-95 dark:bg-green-950 dark:text-green-400"
                              aria-label={`Increase ${exercise.name} reps`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                      {/* Progress bar - hide for future dates */}
                      {!isFutureDate && (
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isComplete ? "bg-green-500" : "bg-blue-500"
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}

            {/* Gym Goal - show if scheduled OR logged */}
            {showGymItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/log/gym")}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox / Calendar icon */}
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isFutureDate
                        ? "border-purple-500/50 bg-purple-500/10"
                        : todayHasGym
                        ? "border-green-500 bg-green-500"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isFutureDate ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3 text-purple-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                      </svg>
                    ) : todayHasGym ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3.5 w-3.5 text-white"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    ) : null}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-500/10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-4 w-4 text-purple-500"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.75 7.5h-.75a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h.75m10.5-9h.75a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-.75M6.75 7.5v9m10.5-9v9m-10.5-4.5h10.5"
                            />
                          </svg>
                        </div>
                        <p
                          className={`font-medium ${!isFutureDate && todayHasGym ? "text-muted-foreground line-through" : ""}`}
                        >
                          Gym
                        </p>
                      </div>
                      <p
                        className={`text-sm tabular-nums ${
                          isFutureDate
                            ? "text-purple-500"
                            : todayHasGym
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isFutureDate ? "Scheduled" : todayHasGym ? "Done" : "Tap to log"}
                      </p>
                    </div>
                    {/* Progress bar - hide for future dates */}
                    {!isFutureDate && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            todayHasGym ? "bg-green-500" : "bg-purple-500"
                          }`}
                          style={{
                            width: todayHasGym ? "100%" : "0%",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Arrow */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </div>
              </motion.button>
            )}

            {/* Run Goal - show if scheduled OR logged */}
            {showRunItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/log/runs")}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox / Calendar icon */}
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isFutureDate
                        ? "border-green-500/50 bg-green-500/10"
                        : todayHasRun
                        ? "border-green-500 bg-green-500"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isFutureDate ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3 text-green-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                      </svg>
                    ) : todayHasRun ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3.5 w-3.5 text-white"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    ) : null}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-green-500/10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-4 w-4 text-green-500"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                            />
                          </svg>
                        </div>
                        <p
                          className={`font-medium ${!isFutureDate && todayHasRun ? "text-muted-foreground line-through" : ""}`}
                        >
                          Running
                        </p>
                      </div>
                      <p
                        className={`text-sm tabular-nums ${
                          isFutureDate
                            ? "text-green-500"
                            : todayHasRun
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isFutureDate ? "Scheduled" : todayHasRun ? "Done" : "Tap to log"}
                      </p>
                    </div>
                    {/* Progress bar - hide for future dates */}
                    {!isFutureDate && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 bg-green-500`}
                          style={{
                            width: todayHasRun ? "100%" : "0%",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Arrow */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </div>
              </motion.button>
            )}

            {/* Activity Goal - show if scheduled OR logged */}
            {showActivityItem && (
              <motion.button
                variants={staggerItem}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/log/activities")}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50"
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox / Calendar icon */}
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isFutureDate
                        ? "border-blue-500/50 bg-blue-500/10"
                        : todayHasActivity
                        ? "border-green-500 bg-green-500"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isFutureDate ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3 text-blue-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                      </svg>
                    ) : todayHasActivity ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3.5 w-3.5 text-white"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    ) : null}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10 text-sm">
                          {scheduledActivities.length > 0
                            ? getActivityIcon(scheduledActivities[0])
                            : "⚡"}
                        </div>
                        <p
                          className={`font-medium ${!isFutureDate && todayHasActivity ? "text-muted-foreground line-through" : ""}`}
                        >
                          {scheduledActivities.length > 0 && scheduledActivities[0].name
                            ? scheduledActivities[0].name
                            : "Activity"}
                        </p>
                      </div>
                      <p
                        className={`text-sm tabular-nums ${
                          isFutureDate
                            ? "text-blue-500"
                            : todayHasActivity
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isFutureDate ? "Scheduled" : todayHasActivity ? "Done" : "Tap to log"}
                      </p>
                    </div>
                    {/* Progress bar - hide for future dates */}
                    {!isFutureDate && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 bg-blue-500`}
                          style={{
                            width: todayHasActivity ? "100%" : "0%",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Arrow */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </div>
              </motion.button>
            )}

            {/* Rest Day Message - only show if no workouts scheduled AND no logged activities */}
            {isRestDay && !isFutureDate && workoutItemCount === 0 && (
              <div className="rounded-xl border border-border bg-card p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                  </svg>
                  <span className="text-sm font-medium">Rest Day - No workout scheduled</span>
                </div>
              </div>
            )}
          </motion.div>
        </>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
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
          <h3 className="mb-2 text-lg font-semibold">No goals set yet</h3>
          <p className="mb-6 max-w-xs text-sm text-muted-foreground">
            Set up your weekly workout plan and rep goals to see your daily targets here.
          </p>
          <button
            onClick={() => setShowPlanEditor(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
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
