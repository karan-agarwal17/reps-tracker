"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRepsPage } from "@/hooks/data";
import { ExerciseCardSkeleton } from "@/components/Skeleton";
import { SwipeableItem } from "@/components/SwipeableItem";
import { useToast } from "@/components/Toast";
import { getHumanError } from "@/lib/errors";
import { Modal } from "@/components/Modal";

type FilterPeriod = "today" | "week" | "month" | "year";

export default function RepsPage() {
  const router = useRouter();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [filter, setFilter] = useState<FilterPeriod>("today");
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [addingExercise, setAddingExercise] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const { showToast } = useToast();

  const {
    exercises: rawExercises,
    totals,
    isLoading: loading,
    addExercise: addExerciseMutation,
    deleteExercise: deleteExerciseMutation,
  } = useRepsPage(filter, selectedYear);

  const exercises = rawExercises.filter((e) => !hiddenIds.has(e.id));

  const handleAddExercise = async () => {
    if (!newExerciseName.trim()) return;

    setAddingExercise(true);
    const { error } = await addExerciseMutation(newExerciseName);
    if (error) {
      setError(getHumanError(error));
    } else {
      setNewExerciseName("");
      setShowAddModal(false);
      showToast("Exercise added");
    }
    setAddingExercise(false);
  };

  const handleDeleteExercise = useCallback((id: string) => {
    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      deleteExerciseMutation(prevId);
    }

    setHiddenIds((prev) => new Set(prev).add(id));
    setDeleteId(null);

    const timeout = setTimeout(() => {
      deleteExerciseMutation(id);
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      pendingDeleteRef.current = null;
    }, 5000);

    pendingDeleteRef.current = { id, timeout };

    showToast("Exercise deleted", "undo", {
      duration: 5000,
      onUndo: () => {
        if (pendingDeleteRef.current?.id === id) {
          clearTimeout(pendingDeleteRef.current.timeout);
          pendingDeleteRef.current = null;
        }
        setHiddenIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      },
    });
  }, [deleteExerciseMutation, showToast]);

  const filterLabels: Record<FilterPeriod, string> = {
    today: "Today",
    week: "Week",
    month: "Month",
    year: "Year",
  };

  const totalReps = useMemo(() => {
    return Object.values(totals).reduce((sum, val) => sum + val, 0);
  }, [totals]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9" />
          <div className="h-7 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="flex gap-1 rounded-xl bg-muted p-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 flex-1" />
          ))}
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <ExerciseCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
              d="M15.75 19.5 8.25 12l7.5-7.5"
            />
          </svg>
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">Rep Counter</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="h-4 w-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          Add
        </button>
      </div>

      {/* Year Selector (only shown for year filter) */}
      {filter === "year" && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y - 1)}
            disabled={selectedYear <= 2020}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Previous year"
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
                d="M15.75 19.5 8.25 12l7.5-7.5"
              />
            </svg>
          </button>
          <span className="min-w-[80px] text-center text-xl font-bold">
            {selectedYear}
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y + 1)}
            disabled={selectedYear >= 2100}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Next year"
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
                d="m8.25 4.5 7.5 7.5-7.5 7.5"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        {(Object.keys(filterLabels) as FilterPeriod[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              filter === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {filterLabels[key]}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">
          {filter === "today"
            ? "Today"
            : filter === "week"
            ? "This week"
            : filter === "month"
            ? "This month"
            : filter === "year"
            ? selectedYear
            : ""}
        </span>
        <span className="text-lg font-bold text-primary">
          {totalReps.toLocaleString()} reps
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Exercise list */}
      <section>
        {exercises.length === 0 ? (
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
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Add Exercise
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {exercises.map((exercise) => (
              <SwipeableItem key={exercise.id} onDelete={() => setDeleteId(exercise.id)}>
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
        )}
      </section>

      {/* Add Modal */}
      <Modal open={showAddModal} onClose={() => { setShowAddModal(false); setNewExerciseName(""); }} title="Add Exercise">
        <input
          type="text"
          value={newExerciseName}
          onChange={(e) => setNewExerciseName(e.target.value)}
          placeholder="Exercise name"
          autoFocus
          className="mb-4 h-12 w-full rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          onKeyDown={(e) => {
            if (e.key === "Enter" && newExerciseName.trim()) handleAddExercise();
          }}
        />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => { setShowAddModal(false); setNewExerciseName(""); }}
            className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddExercise}
            disabled={!newExerciseName.trim() || addingExercise}
            className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
          >
            {addingExercise ? "Adding..." : "Add"}
          </button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Exercise?">
        <p className="mb-4 text-sm text-muted-foreground">
          This will permanently delete this exercise and all its data.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setDeleteId(null)}
            className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => deleteId && handleDeleteExercise(deleteId)}
            className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
