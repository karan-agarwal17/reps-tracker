"use client";

import { SwipeableItem } from "@/components/ui/SwipeableItem";
import { formatDate } from "@/lib/format";
import type { Run, RunType } from "@/lib/schemas";

interface RunListProps {
  runs: Run[];
  onEdit: (run: { id: string; date: string; type: RunType; distance: string; notes: string }) => void;
  onRequestDelete: (id: string) => void;
  onAddClick: () => void;
}

export function RunList({ runs, onEdit, onRequestDelete, onAddClick }: RunListProps) {
  if (runs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7 text-green-500">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
          </svg>
        </div>
        <h3 className="mb-1 text-base font-semibold">No runs yet</h3>
        <p className="mb-4 text-sm text-muted-foreground">Start logging your runs to track distance.</p>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Log Run
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {runs.map((run) => (
        <SwipeableItem key={run.id} onDelete={() => onRequestDelete(run.id)}>
          <div
            onClick={() => onEdit({
              id: run.id,
              date: run.run_date,
              type: run.run_type as RunType,
              distance: String(run.distance_miles),
              notes: run.notes || "",
            })}
            className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-card-foreground">{formatDate(run.run_date)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  run.run_type === "outdoor"
                    ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                    : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                }`}>
                  {run.run_type === "outdoor" ? "Outdoor" : "Indoor"}
                </span>
              </div>
              {run.notes && (
                <p className="mt-1 text-sm text-muted-foreground">{run.notes}</p>
              )}
            </div>
            <div className="text-right">
              <span className="text-lg font-semibold tabular-nums text-green-500">
                {Number(run.distance_miles).toFixed(1)}
              </span>
              <span className="ml-1 text-sm text-muted-foreground">mi</span>
            </div>
          </div>
        </SwipeableItem>
      ))}
    </div>
  );
}
