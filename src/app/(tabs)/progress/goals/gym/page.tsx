"use client";

import { useProgressGoals } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/ui/Skeleton";
import { ScheduleEditor } from "@/components/progress/ScheduleEditor";

export default function GymGoalPage() {
  const { data: goalsData, isLoading } = useProgressGoals();

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const fitnessGoals = goalsData?.fitnessGoals || [];
  const activeGoal = fitnessGoals.find((g) => g.goal_type === "gym") || null;

  return (
    <div className="space-y-4">
      <ScheduleEditor
        type="gym"
        activeGoal={activeGoal}
        weeklyDays={goalsData?.weeklyGymDays || 0}
        monthlyDays={goalsData?.monthlyGymDays || 0}
        yearlyDays={goalsData?.yearlyGymDays || 0}
      />
    </div>
  );
}
