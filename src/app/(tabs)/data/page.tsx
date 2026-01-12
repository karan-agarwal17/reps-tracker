"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { DataPageSkeleton } from "@/components/Skeleton";

type AllTimeStats = {
  totalReps: number;
  totalGymSessions: number;
  totalMiles: number;
  totalActivities: number;
  totalRuns: number;
  activeDays: number;
  currentStreak: number;
  bestStreak: number;
  startDate: string | null;
};

export default function DataPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();

  const [stats, setStats] = useState<AllTimeStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch all data in parallel
      const [repsRes, gymRes, runsRes, activitiesRes] = await Promise.all([
        supabase
          .from("daily_totals")
          .select("log_date, reps")
          .eq("user_id", user.id),
        supabase
          .from("gym_sessions")
          .select("session_date")
          .eq("user_id", user.id),
        supabase
          .from("runs")
          .select("run_date, distance_miles")
          .eq("user_id", user.id),
        supabase
          .from("activities")
          .select("activity_date")
          .eq("user_id", user.id),
      ]);

      // Calculate totals
      const totalReps = repsRes.data?.reduce((sum, r) => sum + r.reps, 0) || 0;
      const totalGymSessions = gymRes.data?.length || 0;
      const totalMiles = runsRes.data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) || 0;
      const totalActivities = activitiesRes.data?.length || 0;
      const totalRuns = runsRes.data?.length || 0;

      // Calculate active days (days with any activity)
      const activeDaysSet = new Set<string>();
      repsRes.data?.forEach((r) => { if (r.reps > 0) activeDaysSet.add(r.log_date); });
      gymRes.data?.forEach((r) => activeDaysSet.add(r.session_date));
      runsRes.data?.forEach((r) => activeDaysSet.add(r.run_date));
      activitiesRes.data?.forEach((r) => activeDaysSet.add(r.activity_date));
      const activeDays = activeDaysSet.size;

      // Calculate streaks
      const sortedDates = Array.from(activeDaysSet).sort();
      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;

      // Check if today is in the active days
      const today = localDate;
      const yesterday = (() => {
        const [y, m, d] = today.split("-").map(Number);
        const date = new Date(y, m - 1, d);
        date.setDate(date.getDate() - 1);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      })();

      // Calculate best streak
      for (let i = 0; i < sortedDates.length; i++) {
        if (i === 0) {
          tempStreak = 1;
        } else {
          const prevDate = new Date(sortedDates[i - 1]);
          const currDate = new Date(sortedDates[i]);
          const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

          if (diffDays === 1) {
            tempStreak++;
          } else {
            tempStreak = 1;
          }
        }
        bestStreak = Math.max(bestStreak, tempStreak);
      }

      // Calculate current streak (must include today or yesterday)
      if (activeDaysSet.has(today) || activeDaysSet.has(yesterday)) {
        currentStreak = 1;
        let checkDate = activeDaysSet.has(today) ? today : yesterday;

        while (true) {
          const [y, m, d] = checkDate.split("-").map(Number);
          const date = new Date(y, m - 1, d);
          date.setDate(date.getDate() - 1);
          const prevDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

          if (activeDaysSet.has(prevDateStr)) {
            currentStreak++;
            checkDate = prevDateStr;
          } else {
            break;
          }
        }
      }

      setStats({
        totalReps,
        totalGymSessions,
        totalMiles,
        totalActivities,
        totalRuns,
        activeDays,
        currentStreak,
        bestStreak,
        startDate: sortedDates.length > 0 ? sortedDates[0] : null,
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

  if (loading) {
    return <DataPageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">All-Time Statistics</h2>

      {/* Streak Stats */}
      <section className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-5">
        <h3 className="mb-4 text-sm font-medium text-muted-foreground">Streaks</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-card p-4 text-center shadow-sm">
            <p className="text-3xl font-bold tabular-nums text-primary">{stats?.currentStreak || 0}</p>
            <p className="mt-1 text-sm text-muted-foreground">Current Streak</p>
          </div>
          <div className="rounded-xl bg-card p-4 text-center shadow-sm">
            <p className="text-3xl font-bold tabular-nums text-green-600 dark:text-green-400">{stats?.bestStreak || 0}</p>
            <p className="mt-1 text-sm text-muted-foreground">Best Streak</p>
          </div>
        </div>
      </section>

      {/* Activity Totals */}
      <section>
        <h3 className="mb-4 text-lg font-semibold">Totals</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-blue-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.totalReps.toLocaleString() || 0}</p>
            <p className="text-sm text-muted-foreground">Total Reps</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-purple-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3" />
              </svg>
            </div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.totalGymSessions || 0}</p>
            <p className="text-sm text-muted-foreground">Gym Sessions</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-green-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
              </svg>
            </div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.totalMiles.toFixed(1) || 0}</p>
            <p className="text-sm text-muted-foreground">Miles Run</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-orange-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
              </svg>
            </div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.totalActivities || 0}</p>
            <p className="text-sm text-muted-foreground">Activities</p>
          </div>
        </div>
      </section>

      {/* Summary */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.activeDays || 0}</p>
            <p className="text-sm text-muted-foreground">Active Days</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums text-foreground">{stats?.totalRuns || 0}</p>
            <p className="text-sm text-muted-foreground">Total Runs</p>
          </div>
        </div>
      </section>

      {/* Start Date Info */}
      {stats?.startDate && (
        <section className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center">
          <p className="text-sm text-muted-foreground">
            Day 1:{" "}
            {(() => {
              const [y, m, d] = stats.startDate.split("-").map(Number);
              const date = new Date(y, m - 1, d);
              return date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              });
            })()}
          </p>
        </section>
      )}
    </div>
  );
}
