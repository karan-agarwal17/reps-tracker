"use client";

import { useState, useCallback } from "react";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useAuth } from "@/hooks/useAuth";
import { useProgressCalendar, useProgressGoals, useAllTimeStats } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/Skeleton";
import HeatmapCalendar from "@/components/HeatmapCalendar";
import { StatsGoalsNav } from "@/components/progress/StatsGoalsNav";
import { CalendarDayView } from "@/components/progress/CalendarDayView";
import { CalendarWeekView } from "@/components/progress/CalendarWeekView";
import { CalendarMonthView } from "@/components/progress/CalendarMonthView";
import { AllTimeStats } from "@/components/progress/AllTimeStats";
import type { CalendarDayData } from "@/lib/services";

type CalendarViewMode = "day" | "week" | "month" | "year";

type SelectedDayData = {
  date: string;
  formattedDate: string;
  activities: CalendarDayData;
};

export default function StatsPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";

  const [calendarViewMode, setCalendarViewMode] = useState<CalendarViewMode>("month");
  const [selectedDate, setSelectedDate] = useState(localDate);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const [y, m] = localDate.split("-").map(Number);
    return { year: y, month: m };
  });
  const [selectedDay, setSelectedDay] = useState<SelectedDayData | null>(null);

  const {
    calendarData: swrCalendarData,
    monthStats: swrMonthStats,
    isLoading: calendarLoading,
  } = useProgressCalendar(currentMonth.year, currentMonth.month);

  const { data: goalsData, isLoading: goalsLoading } = useProgressGoals();
  const { data: allTimeStats } = useAllTimeStats();

  const calendarData = swrCalendarData || {};
  const monthStats = swrMonthStats || { gymSessions: 0, totalMiles: 0, activities: 0, totalReps: 0 };
  const fitnessGoals = goalsData?.fitnessGoals || [];
  const exercises = goalsData?.exercises || [];

  // Navigation helpers
  const updateMonth = useCallback((date: Date) => {
    const m = date.getMonth() + 1;
    const y = date.getFullYear();
    if (m !== currentMonth.month || y !== currentMonth.year) {
      setCurrentMonth({ year: y, month: m });
    }
  }, [currentMonth]);

  const navigateDate = useCallback((offset: number) => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + offset);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    if (offset < 0 && newDate < userStartDate) return;
    setSelectedDate(newDate);
    updateMonth(date);
  }, [selectedDate, userStartDate, updateMonth]);

  const canGoPrevDay = selectedDate > userStartDate;
  const canGoPrevWeek = (() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 7);
    const newDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return newDate >= userStartDate;
  })();
  const canGoPrevMonth = currentMonth.year > 2026 || (currentMonth.year === 2026 && currentMonth.month > 1);

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.year === 2026 && prev.month === 1) return prev;
      if (prev.month === 1) return { year: prev.year - 1, month: 12 };
      return { ...prev, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 12) return { year: prev.year + 1, month: 1 };
      return { ...prev, month: prev.month + 1 };
    });
  };

  const goToToday = () => {
    setSelectedDate(localDate);
    const [y, m] = localDate.split("-").map(Number);
    setCurrentMonth({ year: y, month: m });
  };

  const handleMonthDayClick = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const activities = calendarData[dateStr] || { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
    setSelectedDay({
      date: dateStr,
      formattedDate: date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
      activities,
    });
  };

  const isInitialLoading = calendarLoading && Object.keys(calendarData).length === 0;
  if (isInitialLoading) return <ProgressSkeleton />;

  return (
    <div className="space-y-6">
      <StatsGoalsNav />

      {/* View Mode Selector */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {(["day", "week", "month", "year"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setCalendarViewMode(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                calendarViewMode === mode
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={goToToday}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          Today
        </button>
      </div>

      {calendarViewMode === "day" && (
        <CalendarDayView
          selectedDate={selectedDate}
          localDate={localDate}
          calendarData={calendarData}
          userStartDate={userStartDate}
          onPrevDay={() => navigateDate(-1)}
          onNextDay={() => navigateDate(1)}
          canGoPrev={canGoPrevDay}
        />
      )}

      {calendarViewMode === "week" && (
        <CalendarWeekView
          selectedDate={selectedDate}
          localDate={localDate}
          calendarData={calendarData}
          onSelectDate={setSelectedDate}
          onPrevWeek={() => navigateDate(-7)}
          onNextWeek={() => navigateDate(7)}
          canGoPrev={canGoPrevWeek}
        />
      )}

      {calendarViewMode === "month" && (
        <CalendarMonthView
          currentMonth={currentMonth}
          localDate={localDate}
          calendarData={calendarData}
          monthStats={monthStats}
          fitnessGoals={fitnessGoals}
          exercises={exercises}
          userStartDate={userStartDate}
          onPrevMonth={prevMonth}
          onNextMonth={nextMonth}
          canGoPrevMonth={canGoPrevMonth}
          onDayClick={handleMonthDayClick}
        />
      )}

      {/* All-Time Statistics */}
      {allTimeStats && <AllTimeStats stats={allTimeStats} />}

      {calendarViewMode === "year" && (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">Activity Heatmap</h3>
          <HeatmapCalendar endDate={localDate} />
        </section>
      )}

      {/* Day Details Modal */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{selectedDay.formattedDate}</h3>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-blue-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-blue-500" />
                  <span className="font-medium">Reps</span>
                </div>
                <span className="font-bold text-blue-500">{selectedDay.activities.reps.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-purple-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-purple-500" />
                  <span className="font-medium">Gym</span>
                </div>
                <span className="font-bold text-purple-500">{selectedDay.activities.gym ? "Yes" : "No"}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-green-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                  <span className="font-medium">Running</span>
                </div>
                <span className="font-bold text-green-500">
                  {selectedDay.activities.run.count > 0 ? `${selectedDay.activities.run.miles.toFixed(1)} mi` : "None"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-orange-500/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-orange-500" />
                  <span className="font-medium">Activities</span>
                </div>
                <span className="font-bold text-orange-500">{selectedDay.activities.activity}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="mt-6 w-full rounded-xl bg-primary py-3 font-medium text-primary-foreground"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
