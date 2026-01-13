"use client";

import { useRouter } from "next/navigation";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useFocusData } from "@/hooks/useData";
import { FocusSkeleton } from "@/components/Skeleton";

export default function FocusPage() {
  const router = useRouter();
  const localDate = useLocalDate();
  const { data, isLoading } = useFocusData();

  // Extract data from hook result
  const exercises = data?.exercises ?? [];
  const fitnessGoals = data?.fitnessGoals ?? [];
  const todayHasGym = data?.todayHasGym ?? false;
  const todayHasRun = data?.todayHasRun ?? false;

  // Filter exercises that have goals set
  const exercisesWithGoals = exercises.filter((e) => e.goal !== null);

  // Get gym and run goals
  const gymGoal = fitnessGoals.find((g) => g.goal_type === "gym");
  const runGoal = fitnessGoals.find((g) => g.goal_type === "run");

  // Check if gym/run is scheduled for today based on scheduled_days
  const todayDayOfWeek = new Date().getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
  const isGymScheduledToday = gymGoal?.scheduled_days?.includes(todayDayOfWeek) ?? false;
  const isRunScheduledToday = runGoal?.scheduled_days?.includes(todayDayOfWeek) ?? false;

  // Calculate completion stats
  const completedExercises = exercisesWithGoals.filter(
    (e) => e.dailyGoal > 0 && e.todayReps >= e.dailyGoal
  ).length;

  // Count items: exercises with goals + scheduled gym/run for today
  const totalItems =
    exercisesWithGoals.length + (isGymScheduledToday ? 1 : 0) + (isRunScheduledToday ? 1 : 0);
  const completedItems =
    completedExercises + (isGymScheduledToday && todayHasGym ? 1 : 0) + (isRunScheduledToday && todayHasRun ? 1 : 0);

  const hasAnyGoals = totalItems > 0;

  // Format today's date
  const formatDate = (dateString: string) => {
    const [y, m, d] = dateString.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (isLoading) {
    return <FocusSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Focus</h1>
        <p className="text-sm text-muted-foreground">{formatDate(localDate)}</p>
      </div>

      {hasAnyGoals ? (
        <>
          {/* Progress Summary */}
          <div className="rounded-xl border border-border bg-gradient-to-br from-primary/10 to-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today&apos;s Progress</p>
                <p className="text-2xl font-bold">
                  {completedItems} of {totalItems}{" "}
                  <span className="text-base font-normal text-muted-foreground">
                    complete
                  </span>
                </p>
              </div>
              {completedItems === totalItems && totalItems > 0 && (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/20">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-6 w-6 text-green-500"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                    />
                  </svg>
                </div>
              )}
            </div>
            {/* Overall progress bar */}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{
                  width: `${totalItems > 0 ? (completedItems / totalItems) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Goals List */}
          <div className="space-y-3">
            {/* Rep Exercise Goals */}
            {exercisesWithGoals.map((exercise) => {
              const isComplete =
                exercise.dailyGoal > 0 && exercise.todayReps >= exercise.dailyGoal;
              const progress =
                exercise.dailyGoal > 0
                  ? Math.min(100, (exercise.todayReps / exercise.dailyGoal) * 100)
                  : 0;

              return (
                <button
                  key={exercise.id}
                  onClick={() => router.push(`/log/reps/${exercise.id}`)}
                  className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
                >
                  <div className="flex items-center gap-3">
                    {/* Checkbox */}
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        isComplete
                          ? "border-green-500 bg-green-500"
                          : "border-muted-foreground/30"
                      }`}
                    >
                      {isComplete && (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={3}
                          stroke="currentColor"
                          className="h-3.5 w-3.5 text-white"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m4.5 12.75 6 6 9-13.5"
                          />
                        </svg>
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p
                          className={`font-medium ${isComplete ? "text-muted-foreground line-through" : ""}`}
                        >
                          {exercise.name}
                        </p>
                        <p
                          className={`text-sm tabular-nums ${
                            isComplete
                              ? "text-green-600 dark:text-green-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {exercise.todayReps}/{exercise.dailyGoal} reps
                        </p>
                      </div>
                      {/* Progress bar */}
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isComplete ? "bg-green-500" : "bg-blue-500"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Arrow */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5 shrink-0 text-muted-foreground"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m8.25 4.5 7.5 7.5-7.5 7.5"
                      />
                    </svg>
                  </div>
                </button>
              );
            })}

            {/* Gym Goal - only show if scheduled for today */}
            {isGymScheduledToday && (
              <button
                onClick={() => router.push("/log/gym")}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox */}
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      todayHasGym
                        ? "border-green-500 bg-green-500"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {todayHasGym && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3.5 w-3.5 text-white"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-500/10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-4 w-4 text-purple-500"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6.429 9.75 2.25 12l4.179 2.25m0-4.5 5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0 4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0-5.571 3-5.571-3"
                            />
                          </svg>
                        </div>
                        <p
                          className={`font-medium ${todayHasGym ? "text-muted-foreground line-through" : ""}`}
                        >
                          Gym Today
                        </p>
                      </div>
                      <p
                        className={`text-sm tabular-nums ${
                          todayHasGym
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {todayHasGym ? "Done" : "Scheduled"}
                      </p>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          todayHasGym ? "bg-green-500" : "bg-purple-500"
                        }`}
                        style={{
                          width: todayHasGym ? "100%" : "0%",
                        }}
                      />
                    </div>
                  </div>

                  {/* Arrow */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </div>
              </button>
            )}

            {/* Run Goal - only show if scheduled for today */}
            {isRunScheduledToday && (
              <button
                onClick={() => router.push("/log/runs")}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/50 active:bg-accent"
              >
                <div className="flex items-center gap-3">
                  {/* Checkbox */}
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      todayHasRun
                        ? "border-green-500 bg-green-500"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {todayHasRun && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3.5 w-3.5 text-white"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-green-500/10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className="h-4 w-4 text-green-500"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                            />
                          </svg>
                        </div>
                        <p
                          className={`font-medium ${todayHasRun ? "text-muted-foreground line-through" : ""}`}
                        >
                          Running Today
                        </p>
                      </div>
                      <p
                        className={`text-sm tabular-nums ${
                          todayHasRun
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {todayHasRun ? "Done" : "Scheduled"}
                      </p>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 bg-green-500`}
                        style={{
                          width: todayHasRun ? "100%" : "0%",
                        }}
                      />
                    </div>
                  </div>

                  {/* Arrow */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0 text-muted-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </div>
              </button>
            )}
          </div>
        </>
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-8 w-8 text-primary"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5"
              />
            </svg>
          </div>
          <h3 className="mb-2 text-lg font-semibold">No goals set yet</h3>
          <p className="mb-6 max-w-xs text-sm text-muted-foreground">
            Set up your fitness goals to see your daily targets here and track your progress.
          </p>
          <button
            onClick={() => router.push("/progress")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Set up goals
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
