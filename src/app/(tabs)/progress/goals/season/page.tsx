"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useProgressGoals, useSeason, useSeasonMutations } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/ui/Skeleton";
import { NumberStepper } from "@/components/ui/NumberStepper";
import { suggestSeasonName } from "@/lib/services/seasonService";
import { useToast } from "@/components/ui/Toast";

function suggestWeeklyTarget(yearlyGoal: number, currentWeekly: number | null): number {
  if (currentWeekly != null) return currentWeekly;
  if (yearlyGoal > 0) return Math.max(10, Math.round(yearlyGoal / 52 / 10) * 10);
  return 0;
}

export default function SeasonSetupPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { data: goalsData, isLoading } = useProgressGoals();
  const { season } = useSeason();
  const { startSeason } = useSeasonMutations();

  const [name, setName] = useState(() => suggestSeasonName());
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [starting, setStarting] = useState(false);

  // Weekly targets derive from existing goals; user edits are kept as overrides
  const targets = useMemo(() => {
    const base: Record<string, number> = {};
    for (const exercise of goalsData?.exercises ?? []) {
      base[exercise.id] =
        overrides[exercise.id] ??
        suggestWeeklyTarget(exercise.goal?.goal_reps ?? 0, exercise.goal?.weekly_reps ?? null);
    }
    return base;
  }, [goalsData, overrides]);

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const exercises = goalsData?.exercises ?? [];
  const nextSeasonNumber = season?.explicit ? season.seasonNumber + 1 : 1;

  const handleStart = async () => {
    setStarting(true);
    const ok = await startSeason(name, targets);
    setStarting(false);
    if (ok) {
      showToast(`Season ${nextSeasonNumber} started — Day 1 🎉`, "success");
      router.push("/focus");
    } else {
      showToast("Could not start the season", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/progress/goals")}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold tracking-tight">New Season</h1>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">
          Today is <strong className="text-foreground">Day 1</strong>. Your pace, rings, and badges
          start fresh — all history stays. Set a weekly target per exercise; rings reset every
          Monday.
        </p>
      </div>

      <div>
        <label htmlFor="season-name" className="mb-2 block text-sm font-medium">
          Season name
        </label>
        <input
          type="text"
          id="season-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Fall 2026"
          className="h-12 w-full rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Weekly targets</h2>
        {exercises.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            No exercises yet — add some on the Rep Goals page first.
          </div>
        ) : (
          <div className="space-y-3">
            {exercises.map((exercise) => (
              <div
                key={exercise.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
              >
                <div>
                  <p className="font-medium">{exercise.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {targets[exercise.id] > 0
                      ? `${targets[exercise.id].toLocaleString()} reps / week`
                      : "No weekly target"}
                  </p>
                </div>
                <NumberStepper
                  value={targets[exercise.id] ?? 0}
                  onChange={(value) =>
                    setOverrides((prev) => ({ ...prev, [exercise.id]: value }))
                  }
                  min={0}
                  max={99999}
                  step={10}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={handleStart}
        disabled={starting || !name.trim()}
        className="w-full rounded-xl bg-primary py-3.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {starting ? "Starting..." : `Start Season ${nextSeasonNumber}`}
      </button>
    </div>
  );
}
