"use client";

interface GoalsStepProps {
  gymGoal: number;
  runGoal: number;
  saving: boolean;
  onSetGymGoal: (value: number) => void;
  onSetRunGoal: (value: number) => void;
  onNext: () => void;
  onBack: () => void;
}

export function GoalsStep({
  gymGoal,
  runGoal,
  saving,
  onSetGymGoal,
  onSetRunGoal,
  onNext,
  onBack,
}: GoalsStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Set Your Weekly Goals
        </h1>
        <p className="mt-2 text-muted-foreground">
          How often do you want to work out each week?
        </p>
      </div>

      {/* Gym Goal */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-950">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-5 w-5 text-purple-600 dark:text-purple-400"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-medium">Gym Sessions</h3>
            <p className="text-sm text-muted-foreground">Days per week</p>
          </div>
        </div>
        <GoalCounter
          value={gymGoal}
          onChange={onSetGymGoal}
        />
      </div>

      {/* Run Goal */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-950">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-5 w-5 text-green-600 dark:text-green-400"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-medium">Running Days</h3>
            <p className="text-sm text-muted-foreground">Days per week</p>
          </div>
        </div>
        <GoalCounter
          value={runGoal}
          onChange={onSetRunGoal}
        />
      </div>

      <p className="text-center text-sm text-muted-foreground">
        You can always adjust these goals later in the Progress tab.
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={saving}
          className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted disabled:opacity-50"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={saving}
          className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50"
        >
          {saving ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          ) : (
            "Complete Setup"
          )}
        </button>
      </div>
    </div>
  );
}

function GoalCounter({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 12h14"
          />
        </svg>
      </button>
      <div className="flex-1 text-center">
        {value === 0 ? (
          <span className="text-3xl font-bold text-muted-foreground">None</span>
        ) : (
          <>
            <span className="text-3xl font-bold">{value}</span>
            <span className="ml-2 text-muted-foreground">
              day{value !== 1 ? "s" : ""}
            </span>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(7, value + 1))}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 4.5v15m7.5-7.5h-15"
          />
        </svg>
      </button>
    </div>
  );
}
