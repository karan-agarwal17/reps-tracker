"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";

type CategoryStats = {
  reps: { today: number; week: number };
  gym: { thisMonth: number; lastWorkout: string | null };
  runs: { thisWeek: number; totalMiles: number };
  activities: { thisWeek: number };
};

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

export default function LogDashboard() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const [stats, setStats] = useState<CategoryStats | null>(null);
  const [loading, setLoading] = useState(true);

  const formattedDate = useMemo(() => {
    const [year, month, day] = localDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }, [localDate]);

  const fetchStats = useCallback(async () => {
    if (!user) return;

    const [year, month] = localDate.split("-").map(Number);
    const weekStart = getWeekStartDate(localDate);
    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;

    try {
      // Fetch reps stats
      const { data: todayReps } = await supabase
        .from("daily_totals")
        .select("reps")
        .eq("user_id", user.id)
        .eq("log_date", localDate);

      const { data: weekReps } = await supabase
        .from("daily_totals")
        .select("reps")
        .eq("user_id", user.id)
        .gte("log_date", weekStart)
        .lte("log_date", localDate);

      // Fetch gym stats
      const { data: monthGym } = await supabase
        .from("gym_sessions")
        .select("session_date")
        .eq("user_id", user.id)
        .gte("session_date", monthStart)
        .lte("session_date", localDate)
        .order("session_date", { ascending: false });

      // Fetch runs stats
      const { data: weekRuns } = await supabase
        .from("runs")
        .select("distance_miles")
        .eq("user_id", user.id)
        .gte("run_date", weekStart)
        .lte("run_date", localDate);

      // Fetch activities stats
      const { data: weekActivities } = await supabase
        .from("activities")
        .select("id")
        .eq("user_id", user.id)
        .gte("activity_date", weekStart)
        .lte("activity_date", localDate);

      setStats({
        reps: {
          today: todayReps?.reduce((sum, r) => sum + r.reps, 0) || 0,
          week: weekReps?.reduce((sum, r) => sum + r.reps, 0) || 0,
        },
        gym: {
          thisMonth: monthGym?.length || 0,
          lastWorkout: monthGym?.[0]?.session_date || null,
        },
        runs: {
          thisWeek: weekRuns?.length || 0,
          totalMiles: weekRuns?.reduce((sum, r) => sum + Number(r.distance_miles), 0) || 0,
        },
        activities: {
          thisWeek: weekActivities?.length || 0,
        },
      });
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    }
  }, [user, localDate]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchStats();
      setLoading(false);
    };
    init();
  }, [fetchStats]);

  const getStatText = (categoryId: string): string => {
    if (!stats) return "";

    switch (categoryId) {
      case "reps":
        return `${stats.reps.today} today · ${stats.reps.week} this week`;
      case "gym":
        return `${stats.gym.thisMonth} sessions this month`;
      case "runs":
        return `${stats.runs.totalMiles.toFixed(1)} mi this week`;
      case "activities":
        return `${stats.activities.thisWeek} this week`;
      default:
        return "";
    }
  };

  return (
    <div className="space-y-5">
      {/* Date Header */}
      <div className="text-center">
        <p className="text-lg font-medium text-foreground">{formattedDate}</p>
      </div>

      {/* Today's Overview - NOW AT TOP */}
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
          <h3 className="mb-4 text-sm font-medium text-muted-foreground">Today&apos;s Overview</h3>
          <div className="grid grid-cols-4 gap-3">
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-blue-500">{stats.reps.today}</p>
              <p className="text-xs text-muted-foreground">Reps</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-purple-500">{stats.gym.thisMonth}</p>
              <p className="text-xs text-muted-foreground">Gym</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-green-500">{stats.runs.totalMiles.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Miles</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-orange-500">{stats.activities.thisWeek}</p>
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
