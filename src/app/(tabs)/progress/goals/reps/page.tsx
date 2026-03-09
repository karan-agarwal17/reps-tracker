"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProgressGoals } from "@/hooks/data";
import { ProgressSkeleton } from "@/components/Skeleton";

export default function RepGoalsPage() {
  const router = useRouter();
  const { data: goalsData, isLoading } = useProgressGoals();

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const exercises = goalsData?.exercises || [];

  return (
    <div className="space-y-4">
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
        <h2 className="text-lg font-semibold">Rep Goals</h2>
      </div>

      <section>
        {exercises.length > 0 ? (
          <div className="space-y-2">
            {exercises.map((exercise) => {
              const yearlyPercentage = exercise.goal
                ? Math.min(Math.round((exercise.yearReps / exercise.goal.goal_reps) * 100), 100)
                : 0;
              const isYearlyComplete = exercise.goal && exercise.yearReps >= exercise.goal.goal_reps;

              return (
                <Link
                  key={exercise.id}
                  href={`/progress/goals/reps/${exercise.id}`}
                  className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium">{exercise.name}</p>
                    {exercise.goal ? (
                      <>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isYearlyComplete ? "bg-green-500" : "bg-blue-500"
                            }`}
                            style={{ width: `${yearlyPercentage}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {exercise.yearReps.toLocaleString()} / {exercise.goal.goal_reps.toLocaleString()} reps ({yearlyPercentage}%)
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">No goal set - tap to add</p>
                    )}
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4 text-muted-foreground">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No exercises yet. Add exercises from the Log tab to set rep goals.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
