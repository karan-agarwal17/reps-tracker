"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate, getWeekStartDate } from "@/hooks/useLocalDate";
import type { Exercise } from "@/lib/supabase/types";
import { ExerciseCardSkeleton } from "@/components/Skeleton";

type FilterPeriod = "today" | "week" | "month" | "year";

export default function RepsPage() {
  const { user } = useAuth();
  const localDate = useLocalDate();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<FilterPeriod>("today");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [addingExercise, setAddingExercise] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const getDateRange = useCallback(() => {
    const [year, month] = localDate.split("-").map(Number);

    switch (filter) {
      case "today":
        return { start: localDate, end: localDate };
      case "week":
        return { start: getWeekStartDate(localDate), end: localDate };
      case "month":
        const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
        return { start: monthStart, end: localDate };
      case "year":
        return { start: `${selectedYear}-01-01`, end: `${selectedYear}-12-31` };
      default:
        return { start: localDate, end: localDate };
    }
  }, [localDate, filter, selectedYear]);

  const fetchExercises = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error: fetchError } = await supabase
        .from("exercises")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;

      const uniqueExercises =
        data?.filter(
          (exercise, index, self) =>
            index === self.findIndex((e) => e.id === exercise.id)
        ) || [];

      setExercises(uniqueExercises);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch exercises"
      );
    }
  }, [user]);

  const fetchTotals = useCallback(async () => {
    if (!user || exercises.length === 0) {
      setTotals({});
      return;
    }

    try {
      const { start, end } = getDateRange();

      const { data, error: fetchError } = await supabase
        .from("daily_totals")
        .select("exercise_id, reps")
        .eq("user_id", user.id)
        .gte("log_date", start)
        .lte("log_date", end);

      if (fetchError) throw fetchError;

      const newTotals: Record<string, number> = {};
      data?.forEach((row) => {
        newTotals[row.exercise_id] =
          (newTotals[row.exercise_id] || 0) + row.reps;
      });
      setTotals(newTotals);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch totals");
    }
  }, [user, exercises.length, getDateRange]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchExercises();
      setLoading(false);
    };
    init();
  }, [fetchExercises]);

  useEffect(() => {
    if (exercises.length > 0) {
      fetchTotals();
    }
  }, [exercises, fetchTotals, filter]);

  const addExercise = async () => {
    if (!user || !newExerciseName.trim()) return;

    setAddingExercise(true);
    try {
      const { data, error: insertError } = await supabase
        .from("exercises")
        .insert({ user_id: user.id, name: newExerciseName.trim() })
        .select()
        .single();

      if (insertError) throw insertError;

      setExercises((prev) => [...prev, data]);
      setNewExerciseName("");
      setShowAddModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add exercise");
    }
    setAddingExercise(false);
  };

  const deleteExercise = async (id: string) => {
    if (!user) return;

    setDeleting(true);
    try {
      const { error: deleteError } = await supabase
        .from("exercises")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (deleteError) throw deleteError;

      setExercises((prev) => prev.filter((e) => e.id !== id));
      setDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete exercise"
      );
    }
    setDeleting(false);
  };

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
        <Link
          href="/log"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
        </Link>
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
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">No exercises yet.</p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-3 text-sm text-primary hover:underline"
            >
              Add your first exercise
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {exercises.map((exercise) => (
              <div key={exercise.id} className="group relative">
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setDeleteId(exercise.id);
                  }}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18 18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold">Add Exercise</h3>
            <input
              type="text"
              value={newExerciseName}
              onChange={(e) => setNewExerciseName(e.target.value)}
              placeholder="Exercise name"
              autoFocus
              className="mb-4 h-12 w-full rounded-xl border border-border bg-background px-4 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              onKeyDown={(e) => {
                if (e.key === "Enter" && newExerciseName.trim()) addExercise();
              }}
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setNewExerciseName("");
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addExercise}
                disabled={!newExerciseName.trim() || addingExercise}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {addingExercise ? "Adding..." : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold">Delete Exercise?</h3>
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
                onClick={() => deleteExercise(deleteId)}
                disabled={deleting}
                className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
