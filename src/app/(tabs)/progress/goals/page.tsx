"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate, DAY_NAMES, WEEK_DISPLAY_ORDER } from "@/hooks/useLocalDate";
import { useProgressGoals, useDefaultTemplate } from "@/hooks/data";
import { DEFAULT_WEEK_TEMPLATE } from "@/lib/schemas";
import type { DayPlan } from "@/lib/schemas";
import { ProgressSkeleton } from "@/components/Skeleton";
import { WeeklyPlanEditor } from "@/components/WeeklyPlanEditor";
import { StatsGoalsNav } from "@/components/progress/StatsGoalsNav";
import type { FitnessGoal } from "@/lib/supabase/types";

function getDayPlanDisplay(dayPlan: DayPlan): { color: string; label: string } {
  if (dayPlan.length === 0) return { color: "bg-gray-500", label: "R" };
  if (dayPlan.length > 1) return { color: "bg-orange-500", label: String(dayPlan.length) };
  const type = dayPlan[0].type;
  switch (type) {
    case "gym": return { color: "bg-purple-500", label: "G" };
    case "run": return { color: "bg-green-500", label: "Rn" };
    case "activity": return { color: "bg-blue-500", label: "A" };
    default: return { color: "bg-gray-500", label: "R" };
  }
}

function getActiveGoal(fitnessGoals: FitnessGoal[], type: "gym" | "run") {
  const goals = fitnessGoals.filter((g) => g.goal_type === type);
  return (
    goals.find((g) => g.period === "weekly") ||
    goals.find((g) => g.period === "monthly") ||
    goals.find((g) => g.period === "yearly") ||
    null
  );
}

export default function GoalsPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const userStartDate = user?.created_at?.split("T")[0] || "2026-01-01";
  const currentYear = new Date().getFullYear();

  const { data: goalsData, isLoading } = useProgressGoals();
  const { data: defaultTemplate, saveTemplate, refresh: refreshTemplate } = useDefaultTemplate();

  const [showTemplateEditor, setShowTemplateEditor] = useState(false);

  const fitnessGoals = goalsData?.fitnessGoals || [];
  const exercises = goalsData?.exercises || [];
  const weeklyGymDays = goalsData?.weeklyGymDays || 0;
  const weeklyRunDays = goalsData?.weeklyRunDays || 0;
  const yearlyGymDays = goalsData?.yearlyGymDays || 0;
  const yearlyRunDays = goalsData?.yearlyRunDays || 0;

  if (isLoading && exercises.length === 0) return <ProgressSkeleton />;

  const gymGoal = getActiveGoal(fitnessGoals, "gym");
  const runGoal = getActiveGoal(fitnessGoals, "run");
  const gymDaysPerWeek = gymGoal?.days_per_week ?? gymGoal?.scheduled_days?.length ?? 0;
  const runDaysPerWeek = runGoal?.days_per_week ?? runGoal?.scheduled_days?.length ?? 0;

  return (
    <div className="space-y-6">
      <StatsGoalsNav />

      {/* Goals Category List */}
      <section>
        <h2 className="mb-4 text-lg font-semibold">{currentYear} Goals</h2>
        <div className="space-y-3">
          {/* Gym Goals Card */}
          <Link
            href="/progress/goals/gym"
            className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-500/10">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-purple-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
                </svg>
              </div>
              <div>
                <p className="font-medium">Gym Goal</p>
                <p className="text-sm text-muted-foreground">
                  {gymDaysPerWeek > 0 ? `${weeklyGymDays}/${gymDaysPerWeek} days this week` : "Not set"}
                </p>
              </div>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-muted-foreground">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </Link>

          {/* Run Goals Card */}
          <Link
            href="/progress/goals/run"
            className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-green-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
                </svg>
              </div>
              <div>
                <p className="font-medium">Run Goal</p>
                <p className="text-sm text-muted-foreground">
                  {runDaysPerWeek > 0 ? `${weeklyRunDays}/${runDaysPerWeek} days this week` : "Not set"}
                </p>
              </div>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-muted-foreground">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </Link>

          {/* Rep Goals Card */}
          <Link
            href="/progress/goals/reps"
            className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-muted"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-blue-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                </svg>
              </div>
              <div>
                <p className="font-medium">Rep Goals</p>
                <p className="text-sm text-muted-foreground">
                  {exercises.filter((e) => e.goal).length} / {exercises.length} exercises with goals
                </p>
              </div>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5 text-muted-foreground">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
        </div>
      </section>

      {/* Weekly Template Section */}
      <section>
        <h2 className="mb-4 text-lg font-semibold">Default Weekly Template</h2>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="mb-3 text-sm text-muted-foreground">
            Set your default workout schedule. This template applies to all weeks unless you customize a specific week.
          </p>
          <div className="mb-4 grid grid-cols-7 gap-1.5">
            {WEEK_DISPLAY_ORDER.map((dayIndex) => {
              const dayPlan = defaultTemplate?.[dayIndex] ?? [];
              const { color, label } = getDayPlanDisplay(dayPlan);
              return (
                <div key={dayIndex} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{DAY_NAMES[dayIndex]}</span>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white ${color}`}>
                    {label}
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowTemplateEditor(true)}
            className="w-full rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Edit Default Template
          </button>
        </div>
      </section>

      {/* Year Summary */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold tabular-nums text-purple-500">{yearlyGymDays}</p>
            <p className="text-sm text-muted-foreground">Gym Days</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums text-green-500">{yearlyRunDays}</p>
            <p className="text-sm text-muted-foreground">Run Days</p>
          </div>
        </div>
      </section>

      {/* Goals Explanation */}
      <section className="rounded-xl bg-muted/50 p-4">
        <p className="mb-1 text-sm font-medium text-foreground">How goals are calculated</p>
        <p className="text-xs text-muted-foreground">
          Rep goals are prorated based on the remaining days in the year from your signup date ({userStartDate}).
          When you set a weekly or monthly goal, we calculate the yearly target as: goal x periods x (days remaining / total days in year).
        </p>
      </section>

      {/* Weekly Template Editor Modal */}
      {showTemplateEditor && (
        <WeeklyPlanEditor
          weekStart={getWeekStartDate(localDate)}
          currentPlan={defaultTemplate ?? DEFAULT_WEEK_TEMPLATE}
          isCustomized={false}
          onSave={async (plan) => {
            const result = await saveTemplate(plan);
            if (result.success) refreshTemplate();
            return result;
          }}
          onRevert={async () => true}
          onClose={() => setShowTemplateEditor(false)}
        />
      )}
    </div>
  );
}
