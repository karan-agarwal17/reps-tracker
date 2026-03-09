"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { mutate } from "swr";
import { cacheKeys } from "./cacheKeys";

export function useFitnessGoalMutations() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => {
    if (!user) return;
    mutate(cacheKeys.progressGoals(user.id, localDate));
    mutate(cacheKeys.allTimeStats(user.id, localDate));
  };

  const saveSchedule = async (
    type: "gym" | "run",
    existingGoalId: string | null,
    daysPerWeek: number,
    scheduledDays: number[]
  ) => {
    if (!user) return false;
    setSaving(true);
    setError(null);
    try {
      if (existingGoalId) {
        const { error: err } = await supabase
          .from("fitness_goals")
          .update({
            scheduled_days: scheduledDays.length > 0 ? scheduledDays : null,
            days_per_week: daysPerWeek > 0 ? daysPerWeek : null,
            target_days: daysPerWeek || 0,
          })
          .eq("id", existingGoalId)
          .eq("user_id", user.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase
          .from("fitness_goals")
          .insert({
            user_id: user.id,
            goal_type: type,
            period: "weekly",
            target_days: daysPerWeek || 0,
            scheduled_days: scheduledDays.length > 0 ? scheduledDays : null,
            days_per_week: daysPerWeek > 0 ? daysPerWeek : null,
            year: currentYear,
          });
        if (err) throw err;
      }
      invalidate();
      return true;
    } catch (err) {
      console.error("Failed to save schedule:", err);
      setError("Failed to save. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteGoal = async (type: "gym" | "run") => {
    if (!user) return false;
    try {
      const { error: err } = await supabase
        .from("fitness_goals")
        .delete()
        .eq("user_id", user.id)
        .eq("goal_type", type)
        .eq("year", currentYear);
      if (err) throw err;
      invalidate();
      return true;
    } catch (err) {
      console.error("Failed to delete goal:", err);
      return false;
    }
  };

  return { saving, error, setError, saveSchedule, deleteGoal };
}
