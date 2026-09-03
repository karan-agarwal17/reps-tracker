"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useProgressGoals, useRepGoalMutations } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/ui/Skeleton";

type EditingPeriod = "weekly" | "yearly";

export default function RepGoalDetailPage() {
  const router = useRouter();
  const params = useParams();
  const exerciseId = params.id as string;

  const { data: goalsData, isLoading } = useProgressGoals();
  const { saving, saveRepGoal, saveWeeklyTarget, deleteRepGoal } = useRepGoalMutations();

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<EditingPeriod>("weekly");
  const [repGoalValue, setRepGoalValue] = useState("");

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const exercise = goalsData?.exercises.find((e) => e.id === exerciseId);
  if (!exercise) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">Exercise not found</p>
      </div>
    );
  }

  const yearlyGoal = exercise.goal?.goal_reps || 0;
  const weeklyTarget = exercise.goal?.weekly_reps ?? null;

  const openGoalModal = (period: EditingPeriod) => {
    setEditingPeriod(period);
    if (period === "weekly") {
      setRepGoalValue(weeklyTarget != null ? String(weeklyTarget) : "");
    } else {
      setRepGoalValue(yearlyGoal > 0 ? String(yearlyGoal) : "");
    }
    setShowGoalModal(true);
  };

  const handleSave = async () => {
    const value = parseInt(repGoalValue);
    if (isNaN(value) || value < 1) return;
    const success =
      editingPeriod === "weekly"
        ? await saveWeeklyTarget(exerciseId, value)
        : await saveRepGoal(exerciseId, value, "yearly");
    if (success) setShowGoalModal(false);
  };

  const handleRemoveWeekly = async () => {
    const success = await saveWeeklyTarget(exerciseId, null);
    if (success) setShowGoalModal(false);
  };

  const handleDelete = async () => {
    const success = await deleteRepGoal(exerciseId);
    if (success) router.push("/progress/goals/reps");
  };

  const weeklyPct =
    weeklyTarget && weeklyTarget > 0
      ? Math.min(Math.round((exercise.weekReps / weeklyTarget) * 100), 100)
      : 0;
  const yearlyPct =
    yearlyGoal > 0 ? Math.min(Math.round((exercise.yearReps / yearlyGoal) * 100), 100) : 0;

  return (
    <div className="space-y-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/progress/goals/reps")}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold">{exercise.name} Goal</h2>
      </div>

      {/* Current Progress */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">Current Progress</h3>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums text-blue-500">{exercise.weekReps.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">This Week</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-blue-500">{exercise.monthReps.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">This Month</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-blue-500">{exercise.yearReps.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">This Year</p>
          </div>
        </div>
      </div>

      {/* Weekly Target (primary) */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">Weekly Target</h3>
          <span className="rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Primary</span>
        </div>
        <button
          type="button"
          onClick={() => openGoalModal("weekly")}
          className="flex w-full items-center justify-between rounded-xl border border-border px-4 py-3 text-left transition-colors hover:bg-muted"
        >
          <div className="flex-1">
            {weeklyTarget != null && weeklyTarget > 0 ? (
              <>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      weeklyPct >= 100 ? "bg-green-500" : "bg-blue-500"
                    }`}
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {exercise.weekReps.toLocaleString()} / {weeklyTarget.toLocaleString()} reps this week ({weeklyPct}%)
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Tap to set your weekly target</p>
            )}
          </div>
          <span className="ml-3 text-sm font-semibold tabular-nums">
            {weeklyTarget != null && weeklyTarget > 0 ? weeklyTarget.toLocaleString() : "—"}
          </span>
        </button>
      </div>

      {/* Yearly Stretch (optional) */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">Yearly Goal</h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Optional</span>
        </div>
        <button
          type="button"
          onClick={() => openGoalModal("yearly")}
          className="flex w-full items-center justify-between rounded-xl border border-border px-4 py-3 text-left transition-colors hover:bg-muted"
        >
          <div className="flex-1">
            {yearlyGoal > 0 ? (
              <>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      yearlyPct >= 100 ? "bg-green-500" : "bg-blue-500"
                    }`}
                    style={{ width: `${yearlyPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {exercise.yearReps.toLocaleString()} / {yearlyGoal.toLocaleString()} reps this year ({yearlyPct}%)
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Tap to set a long-term stretch goal</p>
            )}
          </div>
          <span className="ml-3 text-sm font-semibold tabular-nums">
            {yearlyGoal > 0 ? yearlyGoal.toLocaleString() : "—"}
          </span>
        </button>
      </div>

      {/* Delete Goal */}
      {exercise.goal && (
        <button
          type="button"
          onClick={handleDelete}
          className="w-full rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900"
        >
          Remove Goal
        </button>
      )}

      {/* Goal Edit Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{exercise.name}</h3>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              {editingPeriod === "weekly"
                ? `Reps per week for ${exercise.name.toLowerCase()}. Rings reset every Monday.`
                : `Long-term yearly goal for ${exercise.name.toLowerCase()}.`}
            </p>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">
                {editingPeriod === "weekly" ? "Weekly" : "Yearly"} Target (reps)
              </label>
              <input
                type="number"
                value={repGoalValue}
                onChange={(e) => setRepGoalValue(e.target.value)}
                placeholder={editingPeriod === "weekly" ? "e.g., 300" : "e.g., 10000"}
                min="1"
                inputMode="numeric"
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-center text-lg font-bold focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!repGoalValue || saving}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>

            {editingPeriod === "weekly" && weeklyTarget != null && weeklyTarget > 0 && (
              <button
                type="button"
                onClick={handleRemoveWeekly}
                disabled={saving}
                className="mt-3 w-full rounded-xl border border-red-200 py-2.5 text-sm font-medium text-red-600 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
              >
                Remove weekly target
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
