"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import { useFocusData } from "@/hooks/useData";
import { FocusSkeleton } from "@/components/Skeleton";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Helper to get previous day
function getPreviousDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Helper to get next day
function getNextDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function FocusPage() {
  const router = useRouter();
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [selectedDate, setSelectedDate] = useState(localDate);
  const { data, isLoading, refresh, localDate: todayDate } = useFocusData(selectedDate);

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

  // Reschedule modal state
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleType, setRescheduleType] = useState<"gym" | "run" | null>(null);
  const [reschedulingTo, setReschedulingTo] = useState<number | null>(null);
  const [isSavingReschedule, setIsSavingReschedule] = useState(false);

  // Banner dismiss state (persisted for the day)
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Check if banner was dismissed today
  useEffect(() => {
    const dismissedDate = localStorage.getItem("streak_banner_dismissed");
    if (dismissedDate === localDate) {
      setBannerDismissed(true);
    }
  }, [localDate]);

  const handleDismissBanner = () => {
    localStorage.setItem("streak_banner_dismissed", localDate);
    setBannerDismissed(true);
  };

  // Extract data from hook result
  const exercises = data?.exercises ?? [];
  const fitnessGoals = data?.fitnessGoals ?? [];
  const todayHasGym = data?.todayHasGym ?? false;
  const todayHasRun = data?.todayHasRun ?? false;
  const currentStreak = data?.currentStreak ?? 0;
  const todayGoalComplete = data?.todayGoalComplete ?? false;
  const weeklyReschedules = data?.weeklyReschedules ?? [];

  // Filter exercises that have goals set
  const exercisesWithGoals = exercises.filter((e) => e.goal !== null);

  // Get gym and run goals
  const gymGoal = fitnessGoals.find((g) => g.goal_type === "gym");
  const runGoal = fitnessGoals.find((g) => g.goal_type === "run");

  // Check if gym/run is scheduled for selected date based on scheduled_days + reschedules
  const selectedDayOfWeek = (() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    return new Date(y, m - 1, d).getDay();
  })(); // 0=Sunday, 1=Monday, ..., 6=Saturday

  // Check reschedules: if something was rescheduled FROM today, it's not scheduled today
  // If something was rescheduled TO today, it IS scheduled today
  const gymRescheduledFrom = weeklyReschedules.find(
    (r) => r.goal_type === "gym" && r.original_day === selectedDayOfWeek
  );
  const gymRescheduledTo = weeklyReschedules.find(
    (r) => r.goal_type === "gym" && r.new_day === selectedDayOfWeek
  );
  const runRescheduledFrom = weeklyReschedules.find(
    (r) => r.goal_type === "run" && r.original_day === selectedDayOfWeek
  );
  const runRescheduledTo = weeklyReschedules.find(
    (r) => r.goal_type === "run" && r.new_day === selectedDayOfWeek
  );

  // Determine effective schedule for today
  const gymOriginallyScheduled = gymGoal?.scheduled_days?.includes(selectedDayOfWeek) ?? false;
  const runOriginallyScheduled = runGoal?.scheduled_days?.includes(selectedDayOfWeek) ?? false;

  // Gym is scheduled if: (originally scheduled AND not rescheduled away) OR (rescheduled to today)
  const isGymScheduledToday = (gymOriginallyScheduled && !gymRescheduledFrom) || !!gymRescheduledTo;
  const isRunScheduledToday = (runOriginallyScheduled && !runRescheduledFrom) || !!runRescheduledTo;

  // Get week start for reschedule operations (based on selected date)
  const weekStart = getWeekStartDate(selectedDate);

  // Get available days for rescheduling (days this week that aren't today)
  const getAvailableDaysForReschedule = (scheduledDays: number[] | null) => {
    if (!scheduledDays) return [];
    // Return all days in the week except today
    return [0, 1, 2, 3, 4, 5, 6].filter(d => d !== selectedDayOfWeek);
  };

  // Handle opening reschedule modal
  const handleOpenReschedule = (type: "gym" | "run") => {
    setRescheduleType(type);
    setReschedulingTo(null);
    setShowRescheduleModal(true);
  };

  // Handle saving reschedule
  const handleSaveReschedule = async () => {
    if (!user || !rescheduleType || reschedulingTo === null) return;

    setIsSavingReschedule(true);
    try {
      // Upsert the reschedule record
      const { error } = await supabase
        .from("weekly_reschedules")
        .upsert({
          user_id: user.id,
          goal_type: rescheduleType,
          week_start: weekStart,
          original_day: selectedDayOfWeek,
          new_day: reschedulingTo,
        }, {
          onConflict: "user_id,goal_type,week_start,original_day"
        });

      if (error) throw error;

      // Refresh data
      refresh();
      setShowRescheduleModal(false);
    } catch (err) {
      console.error("Failed to save reschedule:", err);
    }
    setIsSavingReschedule(false);
  };

  // Calculate completion stats
  const completedExercises = exercisesWithGoals.filter(
    (e) => e.dailyGoal > 0 && e.todayReps >= e.dailyGoal
  ).length;

  // Count items: exercises with goals + scheduled gym/run for today
  const totalItems =
    exercisesWithGoals.length + (isGymScheduledToday ? 1 : 0) + (isRunScheduledToday ? 1 : 0);
  const completedItems =
    completedExercises + (isGymScheduledToday && todayHasGym ? 1 : 0) + (isRunScheduledToday && todayHasRun ? 1 : 0);

  const hasAnyGoals = totalItems > 0;

  // Format today's date
  const formatDate = (dateString: string) => {
    const [y, m, d] = dateString.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (isLoading) {
    return <FocusSkeleton />;
  }

  // Get streak message and banner config
  const getStreakConfig = () => {
    // No goals scheduled today? Show nothing
    const hasScheduledGoals = isGymScheduledToday || isRunScheduledToday || exercisesWithGoals.length > 0;
    if (!hasScheduledGoals) {
      return null;
    }

    if (currentStreak === 0 && !todayGoalComplete) {
      // No streak yet, today not complete - show "Start your streak" (dismissable)
      return {
        message: "Complete today's goals to start your streak!",
        showDismiss: true,
        type: "prompt" as const,
      };
    }

    if (currentStreak === 0 && todayGoalComplete) {
      // Just completed today for the first time - streak will be 1 tomorrow
      return {
        message: "Day 1 complete! Keep it going tomorrow to build your streak.",
        showDismiss: false,
        type: "success" as const,
      };
    }

    if (currentStreak > 0 && !todayGoalComplete) {
      // Have a streak, today not complete - urgent
      return {
        message: `${currentStreak} day streak at risk - complete today to keep it alive!`,
        showDismiss: false,
        type: "warning" as const,
      };
    }

    // Have a streak and today is complete
    if (currentStreak < 7) {
      return {
        message: `${currentStreak} day streak! You're building momentum.`,
        showDismiss: false,
        type: "success" as const,
      };
    }
    if (currentStreak < 30) {
      return {
        message: `${currentStreak} day streak! Incredible consistency!`,
        showDismiss: false,
        type: "success" as const,
      };
    }
    return {
      message: `${currentStreak} day streak! You're unstoppable!`,
      showDismiss: false,
      type: "success" as const,
    };
  };

  const streakConfig = getStreakConfig();

  return (
    <div className="space-y-6">
      {/* Header with Day Navigation */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Focus</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goToPreviousDay}
            disabled={!canGoPrev}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              canGoPrev
                ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                : "text-muted-foreground/30 cursor-not-allowed"
            }`}
            aria-label="Previous day"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">{formatDate(selectedDate)}</p>
            {!isToday && (
              <button
                type="button"
                onClick={goToToday}
                className="text-xs text-primary hover:underline"
              >
                Go to today
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={goToNextDay}
            disabled={!canGoNext}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              canGoNext
                ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                : "text-muted-foreground/30 cursor-not-allowed"
            }`}
            aria-label="Next day"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Streak Banner - only show for today */}
      {isToday && streakConfig && !bannerDismissed && (
        <div
          className={`relative overflow-hidden rounded-2xl p-4 ${
            streakConfig.type === "success"
              ? "bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500"
              : streakConfig.type === "warning"
              ? "bg-gradient-to-r from-amber-500 via-orange-500 to-red-500"
              : "bg-gradient-to-r from-primary/90 to-primary"
          }`}
        >
          {/* Animated background sparkles for success */}
          {streakConfig.type === "success" && (
            <div className="absolute inset-0 opacity-30">
              <div className="absolute left-[10%] top-[20%] h-1 w-1 animate-pulse rounded-full bg-white" />
              <div className="absolute left-[30%] top-[60%] h-1.5 w-1.5 animate-pulse rounded-full bg-white delay-100" />
              <div className="absolute left-[50%] top-[30%] h-1 w-1 animate-pulse rounded-full bg-white delay-200" />
              <div className="absolute left-[70%] top-[70%] h-1.5 w-1.5 animate-pulse rounded-full bg-white delay-300" />
              <div className="absolute left-[85%] top-[40%] h-1 w-1 animate-pulse rounded-full bg-white delay-150" />
            </div>
          )}

          <div className="relative flex items-center gap-3">
            {/* Fire/Streak icon */}
            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
              streakConfig.type === "success" ? "bg-white/20" : "bg-white/10"
            }`}>
              {streakConfig.type === "success" ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-7 w-7 text-white"
                >
                  <path
                    fillRule="evenodd"
                    d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.176 7.547 7.547 0 0 1-1.705-1.715.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248ZM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.546 3.75 3.75 0 0 1 3.255 3.718Z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="h-7 w-7 text-white"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z"
                  />
                </svg>
              )}
            </div>

            <div className="flex-1 min-w-0">
              {currentStreak > 0 && (
                <p className="text-xs font-medium text-white/80 uppercase tracking-wide">
                  {todayGoalComplete ? "Current Streak" : "Streak at Risk"}
                </p>
              )}
              <p className="text-white font-semibold truncate">
                {streakConfig.message}
              </p>
            </div>

            {/* Streak number badge or dismiss button */}
            {currentStreak > 0 ? (
              <div className={`flex h-10 min-w-10 items-center justify-center rounded-full px-2 ${
                streakConfig.type === "success" ? "bg-white/25" : "bg-white/15"
              }`}>
                <span className="text-lg font-bold text-white tabular-nums">
                  {currentStreak}
                </span>
              </div>
            ) : streakConfig.showDismiss ? (
              <button
                onClick={handleDismissBanner}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
                aria-label="Dismiss"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
      )}

      {hasAnyGoals ? (
        <>
          {/* Progress Summary */}
          <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {isFutureDate ? "Scheduled Goals" : isToday ? "Today's Progress" : "Day's Activity"}
                </p>
                {isFutureDate ? (
                  <p className="text-2xl font-bold">
                    {totalItems}{" "}
                    <span className="text-base font-normal text-muted-foreground">
                      {totalItems === 1 ? "goal" : "goals"} scheduled
                    </span>
                  </p>
                ) : (
                  <p className="text-2xl font-bold">
                    {completedItems} of {totalItems}{" "}
                    <span className="text-base font-normal text-muted-foreground">
                      complete
                    </span>
                  </p>
                )}
              </div>
              {!isFutureDate && completedItems === totalItems && totalItems > 0 && (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-6 w-6 text-green-500"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                    />
                  </svg>
                </div>
              )}
              {isFutureDate && (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/20">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-6 w-6 text-blue-500"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                    />
                  </svg>
                </div>
              )}
            </div>
            {/* Overall progress bar - hide for future dates */}
            {!isFutureDate && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{
                    width: `${totalItems > 0 ? (completedItems / totalItems) * 100 : 0}%`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Goals List */}
          <div className="space-y-3">
            {/* Rep Exercise Goals */}
            {exercisesWithGoals.map((exercise) => {
              const isComplete =
                !isFutureDate && exercise.dailyGoal > 0 && exercise.todayReps >= exercise.dailyGoal;
              const progress =
                exercise.dailyGoal > 0
                  ? Math.min(100, (exercise.todayReps / exercise.dailyGoal) * 100)
                  : 0;

              return (
                <button
                  key={exercise.id}
                  onClick={() => router.push(`/log/reps/${exercise.id}`)}
                  className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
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
                        <p
                          className={`text-sm tabular-nums ${
                            isFutureDate
                              ? "text-blue-500"
                              : isComplete
                              ? "text-green-600 dark:text-green-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {isFutureDate ? `${exercise.dailyGoal} reps` : `${exercise.todayReps}/${exercise.dailyGoal} reps`}
                        </p>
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
                </button>
              );
            })}

            {/* Gym Goal - only show if scheduled for selected day */}
            {isGymScheduledToday && (
              <div className="relative">
                <button
                  onClick={() => {
                    if (isFutureDate || todayHasGym) {
                      router.push("/log/gym");
                    } else {
                      handleOpenReschedule("gym");
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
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
                                d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3"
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
                          {isFutureDate ? "Scheduled" : todayHasGym ? "Done" : "Tap to log or reschedule"}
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
                </button>
              </div>
            )}

            {/* Run Goal - only show if scheduled for selected day */}
            {isRunScheduledToday && (
              <div className="relative">
                <button
                  onClick={() => {
                    if (isFutureDate || todayHasRun) {
                      router.push("/log/runs");
                    } else {
                      handleOpenReschedule("run");
                    }
                  }}
                  className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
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
                          {isFutureDate ? "Scheduled" : todayHasRun ? "Done" : "Tap to log or reschedule"}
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
                </button>
              </div>
            )}
          </div>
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
            Set up your fitness goals to see your daily targets here and track your progress.
          </p>
          <button
            onClick={() => router.push("/progress")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Set up goals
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

      {/* Reschedule Modal */}
      {showRescheduleModal && rescheduleType && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {rescheduleType === "gym" ? "Gym" : "Running"} Today
              </h3>
              <button
                type="button"
                onClick={() => setShowRescheduleModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              {/* Log Option */}
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  router.push(rescheduleType === "gym" ? "/log/gym" : "/log/runs");
                }}
                className={`flex w-full items-center gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:bg-accent ${
                  rescheduleType === "gym" ? "hover:border-purple-500" : "hover:border-green-500"
                }`}
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  rescheduleType === "gym" ? "bg-purple-500/10" : "bg-green-500/10"
                }`}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className={`h-5 w-5 ${rescheduleType === "gym" ? "text-purple-500" : "text-green-500"}`}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-medium">Log {rescheduleType === "gym" ? "gym session" : "run"}</p>
                  <p className="text-sm text-muted-foreground">Mark as done for today</p>
                </div>
              </button>

              {/* Reschedule Option */}
              <div className="rounded-xl border border-border p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/10">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5 text-amber-500"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">Reschedule this week</p>
                    <p className="text-sm text-muted-foreground">Move to another day</p>
                  </div>
                </div>

                {/* Day selector */}
                <div className="flex justify-between gap-1">
                  {DAY_NAMES.map((name, index) => {
                    const isToday = index === selectedDayOfWeek;
                    const isSelected = reschedulingTo === index;

                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() => !isToday && setReschedulingTo(index)}
                        disabled={isToday}
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium transition-all ${
                          isToday
                            ? "bg-muted text-muted-foreground/50 cursor-not-allowed"
                            : isSelected
                            ? "bg-amber-500 text-white shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-accent"
                        }`}
                      >
                        {name.charAt(0)}
                      </button>
                    );
                  })}
                </div>

                {reschedulingTo !== null && (
                  <button
                    onClick={handleSaveReschedule}
                    disabled={isSavingReschedule}
                    className="mt-3 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-amber-600 disabled:opacity-50"
                  >
                    {isSavingReschedule ? "Saving..." : `Move to ${DAY_NAMES[reschedulingTo]}`}
                  </button>
                )}
              </div>

              {/* Cancel */}
              <button
                onClick={() => setShowRescheduleModal(false)}
                className="w-full rounded-xl border border-border py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
