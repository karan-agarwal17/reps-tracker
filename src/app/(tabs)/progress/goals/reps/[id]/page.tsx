"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useProgressGoals, useRepGoalMutations } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/ui/Skeleton";

export default function RepGoalDetailPage() {
  const router = useRouter();
  const params = useParams();
  const exerciseId = params.id as string;

  const { data: goalsData, isLoading } = useProgressGoals();
  const { saving, saveRepGoal, deleteRepGoal } = useRepGoalMutations();

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<"weekly" | "monthly" | "yearly">("yearly");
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
  const weeklyProjected = yearlyGoal > 0 ? Math.round(yearlyGoal / 52) : 0;
  const monthlyProjected = yearlyGoal > 0 ? Math.round(yearlyGoal / 12) : 0;

  const getTarget = (period: "weekly" | "monthly" | "yearly") => {
    if (!yearlyGoal) return null;
    switch (period) {
      case "weekly": return weeklyProjected;
      case "monthly": return monthlyProjected;
      case "yearly": return yearlyGoal;
    }
  };

  const getCurrent = (period: "weekly" | "monthly" | "yearly") => {
    switch (period) {
      case "weekly": return exercise.weekReps;
      case "monthly": return exercise.monthReps;
      case "yearly": return exercise.yearReps;
    }
  };

  const openGoalModal = (period: "weekly" | "monthly" | "yearly") => {
    setEditingPeriod(period);
    if (exercise.goal?.goal_reps) {
      const yearlyGoalVal = exercise.goal.goal_reps;
      if (period === "weekly") setRepGoalValue(Math.round(yearlyGoalVal / 52).toString());
      else if (period === "monthly") setRepGoalValue(Math.round(yearlyGoalVal / 12).toString());
      else setRepGoalValue(yearlyGoalVal.toString());
    } else {
      setRepGoalValue("");
    }
    setShowGoalModal(true);
  };

  const handleSave = async () => {
    const value = parseInt(repGoalValue);
    if (isNaN(value) || value < 1) return;
    const success = await saveRepGoal(exerciseId, value, editingPeriod);
    if (success) setShowGoalModal(false);
  };

  const handleDelete = async () => {
    const success = await deleteRepGoal(exerciseId);
    if (success) router.push("/progress/goals/reps");
  };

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

      {/* Goal Selection */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">Set Your Goal</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Choose a period and target. Other periods will be calculated automatically.
        </p>
        <div className="space-y-2">
          {(["weekly", "monthly", "yearly"] as const).map((period) => {
            const isActive = period === "yearly" && yearlyGoal > 0;
            const current = getCurrent(period);
            const target = getTarget(period);
            const percentage = target ? Math.min(Math.round((current / target) * 100), 100) : 0;

            return (
              <button
                key={period}
                type="button"
                onClick={() => openGoalModal(period)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted ${
                  isActive ? "border-blue-500 bg-blue-500/5" : "border-border bg-card"
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium capitalize">{period}</p>
                    {isActive && (
                      <span className="rounded-full bg-blue-500 px-2 py-0.5 text-xs font-medium text-white">Active</span>
                    )}
                  </div>
                  {target ? (
                    <>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            percentage >= 100 ? "bg-green-500" : "bg-blue-500"
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {current.toLocaleString()} / {target.toLocaleString()} reps ({percentage}%){!isActive && " projected"}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">Tap to set goal</p>
                  )}
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4 text-muted-foreground">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            );
          })}
        </div>
      </div>

      {/* Calculation Info */}
      {yearlyGoal > 0 && (
        <div className="rounded-xl border border-border bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground">
            <strong>Auto-calculation:</strong> Based on your yearly goal of{" "}
            {yearlyGoal.toLocaleString()} reps, that&apos;s ~{weeklyProjected.toLocaleString()} reps/week
            and ~{monthlyProjected.toLocaleString()} reps/month.
          </p>
        </div>
      )}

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
              <h3 className="text-lg font-semibold">{exercise.name} Goal</h3>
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
              Set your {editingPeriod} goal for {exercise.name.toLowerCase()}.
            </p>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">
                {editingPeriod === "weekly" ? "Weekly" : editingPeriod === "monthly" ? "Monthly" : "Yearly"} Target (reps)
              </label>
              <input
                type="number"
                value={repGoalValue}
                onChange={(e) => setRepGoalValue(e.target.value)}
                placeholder={editingPeriod === "weekly" ? "e.g., 200" : editingPeriod === "monthly" ? "e.g., 800" : "e.g., 10000"}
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
          </div>
        </div>
      )}
    </div>
  );
}
