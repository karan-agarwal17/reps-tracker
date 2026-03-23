"use client";

import Link from "next/link";
import { SwipeableItem } from "@/components/ui/SwipeableItem";
import type { Exercise } from "@/lib/schemas";

interface ExerciseGridProps {
  exercises: Exercise[];
  totals: Record<string, number>;
  onDelete: (id: string) => void;
  onAddClick: () => void;
}

export default function ExerciseGrid({ exercises, totals, onDelete, onAddClick }: ExerciseGridProps) {
  if (exercises.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7 text-blue-500">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182M2.985 19.644l3.181-3.183" />
          </svg>
        </div>
        <h3 className="mb-1 text-base font-semibold">No exercises yet</h3>
        <p className="mb-4 text-sm text-muted-foreground">Add exercises to start tracking your reps.</p>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Add Exercise
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {exercises.map((exercise) => (
        <SwipeableItem key={exercise.id} onDelete={() => onDelete(exercise.id)}>
          <Link
            href={`/log/reps/${exercise.id}`}
            className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted"
          >
            <span className="font-medium text-card-foreground">
              {exercise.name}
            </span>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-lg font-semibold tabular-nums text-primary">
                  {(totals[exercise.id] || 0).toLocaleString()}
                </span>
              </div>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="h-4 w-4 text-muted-foreground"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                />
              </svg>
            </div>
          </Link>
        </SwipeableItem>
      ))}
    </div>
  );
}
