"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { DayPicker, formatScheduledDays } from "@/components/ui/DayPicker";
import type { FitnessGoal } from "@/lib/supabase/types";
import { useFitnessGoalMutations } from "@/hooks/data";

type Props = {
  type: "gym" | "run";
  activeGoal: FitnessGoal | null;
  weeklyDays: number;
  monthlyDays: number;
  yearlyDays: number;
};

export function ScheduleEditor({
  type,
  activeGoal,
  weeklyDays,
  monthlyDays,
  yearlyDays,
}: Props) {
  const router = useRouter();
  const isGym = type === "gym";
  const { saving, error: saveError, setError, saveSchedule, deleteGoal } = useFitnessGoalMutations();

  const currentSchedule = useMemo(() => activeGoal?.scheduled_days || [], [activeGoal?.scheduled_days]);
  const currentDaysPerWeek = activeGoal?.days_per_week ?? activeGoal?.scheduled_days?.length ?? 0;

  const [editingScheduledDays, setEditingScheduledDays] = useState<number[]>(currentSchedule);
  const [editingDaysPerWeek, setEditingDaysPerWeek] = useState<string>(
    currentDaysPerWeek > 0 ? String(currentDaysPerWeek) : ""
  );
  const [isEditing, setIsEditing] = useState(false);

  // Reset when goal changes (only if not actively editing)
  useEffect(() => {
    if (!isEditing) {
      queueMicrotask(() => {
        setEditingScheduledDays(currentSchedule);
        setEditingDaysPerWeek(currentDaysPerWeek > 0 ? String(currentDaysPerWeek) : "");
      });
    }
  }, [activeGoal?.id, currentSchedule, currentDaysPerWeek, isEditing]);

  const daysPerWeekNum = editingDaysPerWeek ? parseInt(editingDaysPerWeek) : 0;
  const scheduleMismatch = daysPerWeekNum > 0 && editingScheduledDays.length !== daysPerWeekNum;

  const weeklyProgress = daysPerWeekNum > 0 ? Math.min(100, Math.round((weeklyDays / daysPerWeekNum) * 100)) : 0;
  const weeklyGoalMet = weeklyDays >= daysPerWeekNum && daysPerWeekNum > 0;

  const hasScheduleChanges = JSON.stringify([...editingScheduledDays].sort()) !== JSON.stringify([...currentSchedule].sort());
  const hasDaysPerWeekChanges = daysPerWeekNum !== currentDaysPerWeek;
  const hasUnsavedChanges = hasScheduleChanges || hasDaysPerWeekChanges;

  if (hasUnsavedChanges && !isEditing) {
    setIsEditing(true);
  }

  const handleSave = async () => {
    if (!hasUnsavedChanges) return;
    if (scheduleMismatch) {
      setError(`Please select exactly ${daysPerWeekNum} days`);
      return;
    }
    setError(null);
    const success = await saveSchedule(type, activeGoal?.id || null, daysPerWeekNum, editingScheduledDays);
    if (success) {
      setIsEditing(false);
      router.push("/progress/goals");
    }
  };

  const handleDelete = async () => {
    const success = await deleteGoal(type);
    if (success) {
      setEditingScheduledDays([]);
      setEditingDaysPerWeek("");
      setIsEditing(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/progress/goals")}
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold">
          {isGym ? "Gym Schedule" : "Run Schedule"}
        </h2>
      </div>

      <section className="space-y-4">
        {/* Days Per Week */}
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">Days Per Week</h3>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setEditingDaysPerWeek(String(num));
                  if (num < editingScheduledDays.length) {
                    setEditingScheduledDays(editingScheduledDays.slice(0, num));
                  }
                }}
                disabled={saving}
                className={`h-10 flex-1 min-w-0 rounded-full text-sm font-semibold transition-all ${
                  daysPerWeekNum === num
                    ? isGym
                      ? "bg-purple-500 text-white shadow-sm"
                      : "bg-green-500 text-white shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                } disabled:opacity-50`}
              >
                {num}
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            {daysPerWeekNum === 0
              ? "Select how many days per week"
              : daysPerWeekNum === 7
              ? "Every day"
              : `${daysPerWeekNum} ${isGym ? "gym" : "run"} day${daysPerWeekNum !== 1 ? "s" : ""} per week`}
          </p>
        </div>

        {/* Which Days */}
        {daysPerWeekNum > 0 && (
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-1 text-sm font-medium text-muted-foreground">Which Days?</h3>
            <p className="mb-3 text-xs text-muted-foreground">
              Select exactly {daysPerWeekNum} day{daysPerWeekNum !== 1 ? "s" : ""} for your {isGym ? "gym" : "run"} schedule.
            </p>
            <DayPicker
              selectedDays={editingScheduledDays}
              onChange={(days) => {
                if (days.length <= daysPerWeekNum) setEditingScheduledDays(days);
              }}
              disabled={saving}
            />
            <p className={`mt-3 text-center text-sm ${scheduleMismatch ? "text-amber-500" : "text-muted-foreground"}`}>
              {editingScheduledDays.length === 0
                ? `Select ${daysPerWeekNum} day${daysPerWeekNum !== 1 ? "s" : ""}`
                : scheduleMismatch
                ? `Select ${daysPerWeekNum - editingScheduledDays.length} more day${daysPerWeekNum - editingScheduledDays.length !== 1 ? "s" : ""}`
                : formatScheduledDays(editingScheduledDays)}
            </p>
          </div>
        )}

        {/* Weekly Progress */}
        {daysPerWeekNum > 0 && (
          <div className="rounded-xl border border-border bg-gradient-to-br from-primary/5 to-primary/10 p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-muted-foreground">This Week</h3>
              {weeklyGoalMet && <span className="text-xs font-medium text-green-500">Goal Met!</span>}
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  weeklyGoalMet ? "bg-green-500" : isGym ? "bg-purple-500" : "bg-green-500"
                }`}
                style={{ width: `${weeklyProgress}%` }}
              />
            </div>
            <p className="mt-2 text-center">
              <span className={`text-2xl font-bold ${isGym ? "text-purple-500" : "text-green-500"}`}>
                {weeklyDays}
              </span>
              <span className="text-muted-foreground"> / {daysPerWeekNum} days</span>
            </p>
          </div>
        )}

        {/* Quick Stats */}
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                {weeklyDays}
              </p>
              <p className="text-xs text-muted-foreground">This Week</p>
            </div>
            <div>
              <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                {monthlyDays}
              </p>
              <p className="text-xs text-muted-foreground">This Month</p>
            </div>
            <div>
              <p className={`text-xl font-bold tabular-nums ${isGym ? "text-purple-500" : "text-green-500"}`}>
                {yearlyDays}
              </p>
              <p className="text-xs text-muted-foreground">This Year</p>
            </div>
          </div>
        </div>

        {/* Save */}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !hasUnsavedChanges || scheduleMismatch}
          className={`w-full rounded-xl p-3 text-sm font-medium text-white transition-colors disabled:opacity-50 ${
            isGym ? "bg-purple-500 hover:bg-purple-600" : "bg-green-500 hover:bg-green-600"
          }`}
        >
          {saving
            ? "Saving..."
            : scheduleMismatch
            ? `Select ${daysPerWeekNum - editingScheduledDays.length} more day${daysPerWeekNum - editingScheduledDays.length !== 1 ? "s" : ""}`
            : hasUnsavedChanges
            ? "Save"
            : "No Changes"}
        </button>

        {saveError && <p className="text-center text-sm text-red-500">{saveError}</p>}

        {/* Clear Goal */}
        {activeGoal && (
          <button
            type="button"
            onClick={handleDelete}
            className="mx-auto block text-sm text-muted-foreground underline-offset-2 hover:text-red-500 hover:underline"
          >
            Clear Goal
          </button>
        )}
      </section>
    </>
  );
}
