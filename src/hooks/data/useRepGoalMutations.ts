"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getDaysLeftInYear } from "@/hooks/useLocalDate";
import { mutate } from "swr";
import { cacheKeys } from "./cacheKeys";
import { goalsService } from "@/lib/services/goalsService";

export function useRepGoalMutations() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";
  const [saving, setSaving] = useState(false);

  const invalidate = () => {
    if (!user) return;
    mutate(cacheKeys.progressGoals(user.id, localDate));
    mutate(cacheKeys.allTimeStats(user.id, localDate));
    mutate(
      (key) => typeof key === "string" && key.startsWith("focus-data-"),
      undefined,
      { revalidate: true }
    );
  };

  /** Weekly rep target is the primary goal; null clears it. */
  const saveWeeklyTarget = async (exerciseId: string, weeklyReps: number | null) => {
    if (!user) return false;
    setSaving(true);
    try {
      const result = await goalsService.saveWeeklyTarget(user.id, exerciseId, weeklyReps);
      if (result.error) throw result.error;
      invalidate();
      return true;
    } catch (err) {
      console.error("Failed to save weekly target:", err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveRepGoal = async (
    exerciseId: string,
    value: number,
    period: "weekly" | "monthly" | "yearly"
  ) => {
    if (!user || value < 1) return false;
    setSaving(true);
    try {
      const totalDaysInYear = (currentYear % 4 === 0 && (currentYear % 100 !== 0 || currentYear % 400 === 0)) ? 366 : 365;
      const daysLeft = getDaysLeftInYear(userStartDate);
      const proratedFactor = daysLeft / totalDaysInYear;

      let goalReps = value;
      if (period === "weekly") {
        goalReps = Math.ceil(value * 52 * proratedFactor);
      } else if (period === "monthly") {
        goalReps = Math.ceil(value * 12 * proratedFactor);
      }

      const { error } = await supabase.from("goals").upsert(
        {
          user_id: user.id,
          exercise_id: exerciseId,
          year: currentYear,
          goal_reps: goalReps,
        },
        { onConflict: "user_id,exercise_id,year" }
      );
      if (error) throw error;

      invalidate();
      return true;
    } catch (err) {
      console.error("Failed to save rep goal:", err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteRepGoal = async (exerciseId: string) => {
    if (!user) return false;
    try {
      const { error } = await supabase
        .from("goals")
        .delete()
        .eq("user_id", user.id)
        .eq("exercise_id", exerciseId)
        .eq("year", currentYear);
      if (error) throw error;
      invalidate();
      return true;
    } catch (err) {
      console.error("Failed to delete rep goal:", err);
      return false;
    }
  };

  return { saving, saveRepGoal, saveWeeklyTarget, deleteRepGoal };
}
