"use client";

import { SwipeableItem } from "@/components/ui/SwipeableItem";
import { formatDate } from "@/lib/format";
import type { GymSession } from "@/lib/schemas";

interface GymSessionListProps {
  sessions: GymSession[];
  localDate: string;
  onEdit: (session: { id: string; date: string; notes: string }) => void;
  onDelete: (id: string) => void;
  onAddClick: () => void;
}

export default function GymSessionList({ sessions, localDate, onEdit, onDelete, onAddClick }: GymSessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-purple-500/10">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7 text-purple-500">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5h-.75a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h.75m10.5-9h.75a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-.75M6.75 7.5v9m10.5-9v9m-10.5-4.5h10.5" />
          </svg>
        </div>
        <h3 className="mb-1 text-base font-semibold">No gym sessions yet</h3>
        <p className="mb-4 text-sm text-muted-foreground">Log your workouts to track progress.</p>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Log Workout
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sessions.map((session) => (
        <SwipeableItem key={session.id} onDelete={() => onDelete(session.id)}>
          <div
            onClick={() => onEdit({ id: session.id, date: session.session_date, notes: session.notes || "" })}
            className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-card-foreground">{formatDate(session.session_date)}</span>
                {session.session_date === localDate && (
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                    Today
                  </span>
                )}
              </div>
              {session.notes && (
                <p className="mt-1 text-sm text-muted-foreground">{session.notes}</p>
              )}
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4 text-purple-600 dark:text-purple-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>
          </div>
        </SwipeableItem>
      ))}
    </div>
  );
}
