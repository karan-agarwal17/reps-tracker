"use client";

import { useProgressGoals } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/ui/Skeleton";
import { ScheduleEditor } from "@/components/progress/ScheduleEditor";

export default function RunGoalPage() {
  const { data: goalsData, isLoading } = useProgressGoals();

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const fitnessGoals = goalsData?.fitnessGoals || [];
  const activeGoal = fitnessGoals.find((g) => g.goal_type === "run") || null;

  return (
    <div className="space-y-4">
      <ScheduleEditor
        type="run"
        activeGoal={activeGoal}
        weeklyDays={goalsData?.weeklyRunDays || 0}
        monthlyDays={goalsData?.monthlyRunDays || 0}
        yearlyDays={goalsData?.yearlyRunDays || 0}
      />
    </div>
  );
}
