"use client";

import { useMemo } from "react";
import type { CalendarDayData, MonthStats } from "@/lib/services";
import type { FitnessGoal } from "@/lib/supabase/types";
import { DAY_NAMES_MON_START } from "@/hooks/useLocalDate";
import type { ExerciseWithProgress } from "@/lib/services/progressService";

type Props = {
  currentMonth: { year: number; month: number };
  localDate: string;
  calendarData: Record<string, CalendarDayData>;
  monthStats: MonthStats;
  fitnessGoals: FitnessGoal[];
  exercises: ExerciseWithProgress[];
  userStartDate: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  canGoPrevMonth: boolean;
  onDayClick: (dateStr: string) => void;
};

export function CalendarMonthView({
  currentMonth,
  localDate,
  calendarData,
  monthStats,
  fitnessGoals,
  exercises,
  userStartDate,
  onPrevMonth,
  onNextMonth,
  canGoPrevMonth,
  onDayClick,
}: Props) {
  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentMonth.year, currentMonth.month - 1, 1);
    const lastDay = new Date(currentMonth.year, currentMonth.month, 0);
    const daysInMonth = lastDay.getDate();
    const jsDay = firstDay.getDay(); // Sun=0..Sat=6
    // Convert to Monday-start: Mon=0, Tue=1, ..., Sun=6
    const startDayOfWeek = jsDay === 0 ? 6 : jsDay - 1;
    const days: (number | null)[] = [];
    for (let i = 0; i < startDayOfWeek; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  }, [currentMonth]);

  const monthName = useMemo(() => {
    return new Date(currentMonth.year, currentMonth.month - 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [currentMonth]);

  const getDateString = (day: number) =>
    `${currentMonth.year}-${String(currentMonth.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const getDayCompletionStatus = (dateStr: string): "complete" | "partial" | "missed" | null => {
    if (dateStr >= localDate) return null;
    if (dateStr < userStartDate) return null;

    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const dayOfWeek = date.getDay();

    const gymGoal = fitnessGoals.find((g) => g.goal_type === "gym");
    const runGoal = fitnessGoals.find((g) => g.goal_type === "run");
    const gymScheduledDays = gymGoal?.scheduled_days || [];
    const runScheduledDays = runGoal?.scheduled_days || [];

    const gymScheduledForDay = gymScheduledDays.includes(dayOfWeek);
    const runScheduledForDay = runScheduledDays.includes(dayOfWeek);

    const exercisesWithRepGoals = exercises.filter((e) => e.goal !== null && e.dailyGoal > 0);
    const hasRepGoals = exercisesWithRepGoals.length > 0;
    const totalDailyRepsRequired = exercisesWithRepGoals.reduce((sum, e) => sum + e.dailyGoal, 0);

    const activities = calendarData[dateStr];
    const gymDone = activities?.gym || false;
    const runDone = (activities?.run?.count || 0) > 0;
    const repsLogged = activities?.reps || 0;

    const gymMet = !gymScheduledForDay || gymDone;
    const runMet = !runScheduledForDay || runDone;
    const repsMet = !hasRepGoals || repsLogged >= totalDailyRepsRequired;
    const allComplete = gymMet && runMet && repsMet;

    const hasAnyActivity = activities && (activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0);
    const hasScheduledGoals = gymScheduledForDay || runScheduledForDay || hasRepGoals;

    if (!hasScheduledGoals) {
      if (hasAnyActivity) return "partial";
      return null;
    }

    if (allComplete) return "complete";
    if (hasAnyActivity) return "partial";
    return "missed";
  };

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onPrevMonth}
            disabled={!canGoPrevMonth}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              canGoPrevMonth
                ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                : "text-muted-foreground/30 cursor-not-allowed"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>
          <h2 className="text-lg font-semibold">{monthName}</h2>
          <button
            type="button"
            onClick={onNextMonth}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
          {DAY_NAMES_MON_START.map((day) => (
            <div key={day} className="py-1">{day}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dateStr = getDateString(day);
            const activities = calendarData[dateStr];
            const isToday = dateStr === localDate;
            const hasActivity = activities && (activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0);
            const completionStatus = getDayCompletionStatus(dateStr);

            const getBgColor = () => {
              if (isToday) return "bg-primary text-primary-foreground font-bold";
              if (completionStatus === "complete") return "bg-green-100 dark:bg-green-950/50 text-green-700 dark:text-green-300";
              if (completionStatus === "partial") return "bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300";
              if (completionStatus === "missed") return "bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300";
              if (hasActivity) return "bg-muted/50";
              return "";
            };

            return (
              <button
                key={day}
                type="button"
                onClick={() => onDayClick(dateStr)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors hover:opacity-80 ${getBgColor()}`}
              >
                <span>{day}</span>
                {hasActivity && (
                  <div className="absolute bottom-1 flex gap-0.5">
                    {activities.reps > 0 && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                    {activities.gym && <div className="h-1 w-1 rounded-full bg-purple-500" />}
                    {activities.run.count > 0 && <div className="h-1 w-1 rounded-full bg-green-600 dark:bg-green-400" />}
                    {activities.activity > 0 && <div className="h-1 w-1 rounded-full bg-orange-500" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legends */}
        <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-green-100 dark:bg-green-950/50" />
            <span className="text-muted-foreground">Goals Met</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-amber-100 dark:bg-amber-950/50" />
            <span className="text-muted-foreground">Partial</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-red-100 dark:bg-red-950/50" />
            <span className="text-muted-foreground">Missed</span>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
          {[
            { color: "bg-blue-500", label: "Reps" },
            { color: "bg-purple-500", label: "Gym" },
            { color: "bg-green-600 dark:bg-green-400", label: "Run" },
            { color: "bg-orange-500", label: "Activity" },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1">
              <div className={`h-2 w-2 rounded-full ${color}`} />
              <span className="text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Month Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-blue-500">{monthStats.totalReps.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Reps</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-purple-500">{monthStats.gymSessions}</p>
          <p className="text-xs text-muted-foreground">Gym Days</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-green-500">{monthStats.totalMiles.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">Miles</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-orange-500">{monthStats.activities}</p>
          <p className="text-xs text-muted-foreground">Activities</p>
        </div>
      </section>
    </>
  );
}
