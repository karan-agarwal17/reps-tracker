"use client";

import { useState } from "react";
import { EXERCISE_OPTIONS } from "@/lib/constants/onboarding";

interface ExerciseStepProps {
  selectedExercises: string[];
  onToggleExercise: (exercise: string) => void;
  onAddCustomExercise: (exercise: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export function ExerciseStep({
  selectedExercises,
  onToggleExercise,
  onAddCustomExercise,
  onNext,
  onBack,
}: ExerciseStepProps) {
  const [customExercise, setCustomExercise] = useState("");

  const addCustom = () => {
    const trimmed = customExercise.trim();
    if (trimmed && !selectedExercises.includes(trimmed)) {
      onAddCustomExercise(trimmed);
      setCustomExercise("");
    }
  };

  const customExercises = selectedExercises.filter(
    (e) => !EXERCISE_OPTIONS.includes(e)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Choose Your Exercises
        </h1>
        <p className="mt-2 text-muted-foreground">
          Select the exercises you want to track daily reps for.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {EXERCISE_OPTIONS.map((exercise) => (
          <button
            key={exercise}
            type="button"
            onClick={() => onToggleExercise(exercise)}
            className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-colors ${
              selectedExercises.includes(exercise)
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/50"
            }`}
          >
            <div
              className={`flex h-5 w-5 items-center justify-center rounded border ${
                selectedExercises.includes(exercise)
                  ? "border-primary bg-primary"
                  : "border-muted-foreground"
              }`}
            >
              {selectedExercises.includes(exercise) && (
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
            <span className="text-sm font-medium">{exercise}</span>
          </button>
        ))}
      </div>

      {/* Custom exercises added */}
      {customExercises.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            Custom exercises:
          </p>
          <div className="flex flex-wrap gap-2">
            {customExercises.map((exercise) => (
              <span
                key={exercise}
                className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1 text-sm"
              >
                {exercise}
                <button
                  type="button"
                  onClick={() => onToggleExercise(exercise)}
                  className="ml-1 text-muted-foreground hover:text-foreground"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-3 w-3"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18 18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Add custom exercise */}
      <div className="flex gap-2">
        <input
          type="text"
          value={customExercise}
          onChange={(e) => setCustomExercise(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Add custom exercise..."
          className="h-10 flex-1 rounded-xl border border-border bg-card px-4 text-sm text-card-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        />
        <button
          type="button"
          onClick={addCustom}
          disabled={!customExercise.trim()}
          className="flex h-10 items-center justify-center rounded-xl bg-muted px-4 text-sm font-medium transition-colors hover:bg-muted/80 disabled:opacity-50"
        >
          Add
        </button>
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
