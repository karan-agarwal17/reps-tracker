"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useDashboardStats } from "@/hooks/useData";

type Period = "day" | "week" | "month";

// Helper to format date string
function formatDateString(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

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

const categories = [
  {
    id: "reps",
    name: "Rep Counter",
    description: "Track push-ups, pull-ups, and more",
    href: "/log/reps",
    color: "from-blue-500 to-blue-600",
    bgColor: "bg-blue-500/10",
    textColor: "text-blue-500",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>
    ),
  },
  {
    id: "gym",
    name: "Gym Sessions",
    description: "Log your workout days",
    href: "/log/gym",
    color: "from-purple-500 to-purple-600",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-500",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3" />
      </svg>
    ),
  },
  {
    id: "runs",
    name: "Running",
    description: "Track your runs and miles",
    href: "/log/runs",
    color: "from-green-500 to-green-600",
    bgColor: "bg-green-500/10",
    textColor: "text-green-500",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
      </svg>
    ),
  },
  {
    id: "activities",
    name: "Activities",
    description: "Sports, hikes, and more",
    href: "/log/activities",
    color: "from-orange-500 to-orange-600",
    bgColor: "bg-orange-500/10",
    textColor: "text-orange-500",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
      </svg>
    ),
  },
];

const periodLabels: Record<Period, string> = {
  day: "Today",
  week: "This Week",
  month: "This Month",
};

export default function LogDashboard() {
  const localDate = useLocalDate();
  const [period, setPeriod] = useState<Period>("day");
  const [selectedDate, setSelectedDate] = useState(localDate);
  const { stats, isLoading: loading } = useDashboardStats(period, period === "day" ? selectedDate : undefined);

  // Check if selected date is today
  const isToday = selectedDate === localDate;

  // Navigate to previous day
  const goToPreviousDay = useCallback(() => {
    setSelectedDate(getPreviousDay(selectedDate));
  }, [selectedDate]);

  // Navigate to next day (only if not in the future)
  const goToNextDay = useCallback(() => {
    const nextDay = getNextDay(selectedDate);
    if (nextDay <= localDate) {
      setSelectedDate(nextDay);
    }
  }, [selectedDate, localDate]);

  // Reset to today when switching periods
  const handlePeriodChange = useCallback((newPeriod: Period) => {
    setPeriod(newPeriod);
    setSelectedDate(localDate);
  }, [localDate]);

  // Check if can go forward
  const canGoForward = getNextDay(selectedDate) <= localDate;

  const getStatText = (categoryId: string): string => {
    if (!stats) return "";
    const periodLabel = period === "day"
      ? (isToday ? "today" : "this day")
      : period === "week" ? "this week" : "this month";

    switch (categoryId) {
      case "reps":
        return `${stats.reps} reps ${periodLabel}`;
      case "gym":
        return `${stats.gym} session${stats.gym !== 1 ? "s" : ""} ${periodLabel}`;
      case "runs":
        return `${stats.runs.totalMiles.toFixed(1)} mi ${periodLabel}`;
      case "activities":
        return `${stats.activities} ${periodLabel}`;
      default:
        return "";
    }
  };

  return (
    <div className="space-y-5">
      {/* Date Header with Navigation */}
      <div className="flex items-center justify-center gap-3">
        {period === "day" && (
          <button
            type="button"
            onClick={goToPreviousDay}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Previous day"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>
        )}
        <div className="text-center">
          <p className="text-lg font-medium text-foreground">
            {period === "day" ? formatDateString(selectedDate) : formatDateString(localDate)}
          </p>
          {period === "day" && !isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(localDate)}
              className="text-xs text-primary hover:underline"
            >
              Jump to today
            </button>
          )}
        </div>
        {period === "day" && (
          <button
            type="button"
            onClick={goToNextDay}
            disabled={!canGoForward}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              canGoForward
                ? "text-muted-foreground hover:bg-muted hover:text-foreground"
                : "text-muted-foreground/30 cursor-not-allowed"
            }`}
            aria-label="Next day"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        )}
      </div>

      {/* Period Selector */}
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        {(Object.keys(periodLabels) as Period[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handlePeriodChange(key)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              period === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {periodLabels[key]}
          </button>
        ))}
      </div>

      {/* Overview Stats */}
      {loading ? (
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 h-5 w-32 animate-pulse rounded bg-muted" />
          <div className="grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="text-center">
                <div className="mx-auto mb-2 h-8 w-12 animate-pulse rounded bg-muted" />
                <div className="mx-auto h-3 w-10 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </section>
      ) : stats ? (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 text-sm font-medium text-muted-foreground">
            {period === "day"
              ? (isToday ? "Today's" : formatDateString(selectedDate).split(",")[0] + "'s")
              : periodLabels[period]} Overview
          </h3>
          <div className="grid grid-cols-4 gap-3">
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-blue-500">{stats.reps}</p>
              <p className="text-xs text-muted-foreground">Reps</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-purple-500">{stats.gym}</p>
              <p className="text-xs text-muted-foreground">Gym</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-green-500">{stats.runs.totalMiles.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Miles</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-orange-500">{stats.activities}</p>
              <p className="text-xs text-muted-foreground">Activities</p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Section Header */}
      <h2 className="text-lg font-semibold">What are you tracking?</h2>

      {/* Category Cards */}
      <div className="grid grid-cols-2 gap-3">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={category.href}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-lg active:scale-[0.98]"
          >
            {/* Background gradient on hover */}
            <div className={`absolute inset-0 bg-gradient-to-br ${category.color} opacity-0 transition-opacity group-hover:opacity-5`} />

            {/* Icon */}
            <div className={`mb-2 inline-flex rounded-xl ${category.bgColor} p-2.5 ${category.textColor}`}>
              {category.icon}
            </div>

            {/* Content */}
            <h3 className="font-semibold text-card-foreground">{category.name}</h3>

            {/* Stats */}
            {!loading && stats && (
              <p className="mt-1 text-xs text-muted-foreground">
                {getStatText(category.id)}
              </p>
            )}
            {loading && (
              <div className="mt-1 h-3 w-16 animate-pulse rounded bg-muted" />
            )}

            {/* Arrow */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="absolute bottom-4 right-4 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}
