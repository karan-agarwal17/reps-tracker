"use client";

import type { AllTimeStats as AllTimeStatsType } from "@/hooks/data";

type Props = {
  stats: AllTimeStatsType;
};

export function AllTimeStats({ stats }: Props) {
  return (
    <section className="space-y-4">
      <h3 className="text-lg font-semibold">All Time</h3>

      {/* Streaks */}
      <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-4">
        <p className="mb-3 text-xs font-medium text-muted-foreground">Streaks</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-card p-3 text-center shadow-sm">
            <p className="text-2xl font-bold tabular-nums text-primary">{stats.currentStreak}</p>
            <p className="text-xs text-muted-foreground">Current</p>
          </div>
          <div className="rounded-lg bg-card p-3 text-center shadow-sm">
            <p className="text-2xl font-bold tabular-nums text-green-600 dark:text-green-400">{stats.bestStreak}</p>
            <p className="text-xs text-muted-foreground">Best</p>
          </div>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-blue-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </div>
          <p className="text-xl font-bold tabular-nums">{stats.totalReps.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Total Reps</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-purple-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3" />
            </svg>
          </div>
          <p className="text-xl font-bold tabular-nums">{stats.totalGymSessions}</p>
          <p className="text-xs text-muted-foreground">Gym Sessions</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-green-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
            </svg>
          </div>
          <p className="text-xl font-bold tabular-nums">{stats.totalMiles.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">Miles Run</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3">
          <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4 text-orange-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
            </svg>
          </div>
          <p className="text-xl font-bold tabular-nums">{stats.totalActivities}</p>
          <p className="text-xs text-muted-foreground">Activities</p>
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-border bg-card p-3">
        <div className="grid grid-cols-2 gap-3 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums">{stats.activeDays}</p>
            <p className="text-xs text-muted-foreground">Active Days</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{stats.totalRuns}</p>
            <p className="text-xs text-muted-foreground">Total Runs</p>
          </div>
        </div>
      </div>

      {/* Start Date */}
      {stats.startDate && (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-3 text-center">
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
        </div>
      )}
    </section>
  );
}
