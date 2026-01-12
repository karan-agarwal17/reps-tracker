"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useRuns } from "@/hooks/useData";
import { ListPageSkeleton } from "@/components/Skeleton";

type FilterPeriod = "week" | "month" | "year";
type RunType = "indoor" | "outdoor";

export default function RunsPage() {
  const localDate = useLocalDate();
  const [filter, setFilter] = useState<FilterPeriod>("week");
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newRunDate, setNewRunDate] = useState(localDate);
  const [newRunType, setNewRunType] = useState<RunType>("outdoor");
  const [newRunDistance, setNewRunDistance] = useState("");
  const [newRunNotes, setNewRunNotes] = useState("");
  const [addingRun, setAddingRun] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    runs,
    isLoading: loading,
    addRun: addRunMutation,
    deleteRun: deleteRunMutation,
  } = useRuns(filter);

  const resetForm = () => {
    setNewRunDate(localDate);
    setNewRunType("outdoor");
    setNewRunDistance("");
    setNewRunNotes("");
  };

  const handleAddRun = async () => {
    if (!newRunDate || !newRunDistance) return;

    const distance = parseFloat(newRunDistance);
    if (isNaN(distance) || distance <= 0) {
      setError("Please enter a valid distance");
      return;
    }

    setAddingRun(true);
    const { error } = await addRunMutation(newRunDate, newRunType, distance, newRunNotes);

    if (error) {
      setError(error.message);
    } else {
      resetForm();
      setShowAddModal(false);
    }
    setAddingRun(false);
  };

  const handleDeleteRun = async (id: string) => {
    setDeleting(true);
    const { error } = await deleteRunMutation(id);

    if (error) {
      setError(error.message);
    } else {
      setDeleteId(null);
    }
    setDeleting(false);
  };

  const filterLabels: Record<FilterPeriod, string> = {
    week: "Week",
    month: "Month",
    year: "Year",
  };

  const totalMiles = useMemo(() => {
    return runs.reduce((sum, run) => sum + Number(run.distance_miles), 0);
  }, [runs]);

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return <ListPageSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/log"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </Link>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">Running</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Log
        </button>
      </div>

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
          {filter === "week" ? "This week" : filter === "month" ? "This month" : "This year"}
        </span>
        <div className="text-right">
          <span className="text-lg font-bold text-green-500">{totalMiles.toFixed(1)} mi</span>
          <span className="ml-2 text-sm text-muted-foreground">({runs.length} run{runs.length !== 1 ? "s" : ""})</span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {/* Run list */}
      <section>
        {runs.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground">No runs logged yet.</p>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowAddModal(true);
              }}
              className="mt-3 text-sm text-primary hover:underline"
            >
              Log your first run
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {runs.map((run) => (
              <div key={run.id} className="group relative">
                <div className="flex items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted">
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
                <button
                  type="button"
                  onClick={() => setDeleteId(run.id)}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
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
            <h3 className="mb-4 text-lg font-semibold">Log Run</h3>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={newRunDate}
                onChange={(e) => setNewRunDate(e.target.value)}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNewRunType("outdoor")}
                  className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
                    newRunType === "outdoor"
                      ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  Outdoor
                </button>
                <button
                  type="button"
                  onClick={() => setNewRunType("indoor")}
                  className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
                    newRunType === "indoor"
                      ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  Indoor
                </button>
              </div>
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Distance (miles)</label>
              <input
                type="number"
                value={newRunDistance}
                onChange={(e) => setNewRunDistance(e.target.value)}
                placeholder="0.0"
                step="0.1"
                min="0"
                inputMode="decimal"
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
              <textarea
                value={newRunNotes}
                onChange={(e) => setNewRunNotes(e.target.value)}
                placeholder="How was your run?"
                rows={2}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddRun}
                disabled={!newRunDate || !newRunDistance || addingRun}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {addingRun ? "Saving..." : "Log Run"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold">Delete Run?</h3>
            <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this run.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
              <button type="button" onClick={() => handleDeleteRun(deleteId)} disabled={deleting} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white disabled:opacity-50">
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
