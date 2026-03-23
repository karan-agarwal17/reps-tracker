"use client";

import { ACTIVITY_OPTIONS } from "@/lib/constants/onboarding";

interface ActivityStepProps {
  selectedActivities: string[];
  onToggleActivity: (activity: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export function ActivityStep({
  selectedActivities,
  onToggleActivity,
  onNext,
  onBack,
}: ActivityStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Choose Your Activities
        </h1>
        <p className="mt-2 text-muted-foreground">
          Select the activities you want to log (e.g., sports, hobbies).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ACTIVITY_OPTIONS.map((activity) => (
          <button
            key={activity}
            type="button"
            onClick={() => onToggleActivity(activity)}
            className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-colors ${
              selectedActivities.includes(activity)
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/50"
            }`}
          >
            <div
              className={`flex h-5 w-5 items-center justify-center rounded border ${
                selectedActivities.includes(activity)
                  ? "border-primary bg-primary"
                  : "border-muted-foreground"
              }`}
            >
              {selectedActivities.includes(activity) && (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={3}
                  stroke="currentColor"
                  className="h-3 w-3 text-primary-foreground"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4.5 12.75 6 6 9-13.5"
                  />
                </svg>
              )}
            </div>
            <span className="text-sm font-medium">{activity}</span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
        <strong className="text-foreground">Note:</strong> An
        &quot;Other&quot; category will always be available for any
        activities not listed here.
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
