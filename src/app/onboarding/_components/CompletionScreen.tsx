"use client";

interface CompletionScreenProps {
  selectedExercises: string[];
  selectedActivities: string[];
  gymGoal: number;
  runGoal: number;
  onStartTracking: () => void;
}

export function CompletionScreen({
  selectedExercises,
  selectedActivities,
  gymGoal,
  runGoal,
  onStartTracking,
}: CompletionScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="h-8 w-8 text-green-600 dark:text-green-400"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m4.5 12.75 6 6 9-13.5"
            />
          </svg>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            You&apos;re All Set!
          </h1>
          <p className="mt-2 text-muted-foreground">
            Your fitness tracker is ready to go.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 text-left">
          <h3 className="mb-3 font-medium">Your Setup</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">
                {selectedExercises.length}
              </span>{" "}
              exercises to track
            </p>
            <p>
              <span className="font-medium text-foreground">
                {selectedActivities.length + 1}
              </span>{" "}
              activity types
            </p>
            <p>
              Gym goal:{" "}
              <span className="font-medium text-foreground">
                {gymGoal > 0 ? `${gymGoal}x per week` : "None"}
              </span>
            </p>
            <p>
              Running goal:{" "}
              <span className="font-medium text-foreground">
                {runGoal > 0 ? `${runGoal}x per week` : "None"}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartTracking}
          className="flex h-12 w-full items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          Start Tracking
        </button>
      </div>
    </div>
  );
}
