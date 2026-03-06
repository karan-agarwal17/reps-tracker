"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useRuns } from "@/hooks/data";
import { ListPageSkeleton } from "@/components/Skeleton";
import { SwipeableItem } from "@/components/SwipeableItem";
import { useToast } from "@/components/Toast";
import { getHumanError } from "@/lib/errors";
import { Modal } from "@/components/Modal";

type FilterPeriod = "week" | "month" | "year";
type RunType = "indoor" | "outdoor";

export default function RunsPage() {
  const router = useRouter();
  const localDate = useLocalDate();
  const [filter, setFilter] = useState<FilterPeriod>("week");
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newRunDate, setNewRunDate] = useState(localDate);
  const [newRunType, setNewRunType] = useState<RunType>("outdoor");
  const [newRunDistance, setNewRunDistance] = useState("");
  const [newRunNotes, setNewRunNotes] = useState("");
  const [addingRun, setAddingRun] = useState(false);

  // Edit modal state
  const [editingRun, setEditingRun] = useState<{
    id: string;
    date: string;
    type: RunType;
    distance: string;
    notes: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const { showToast } = useToast();

  const {
    runs: rawRuns,
    isLoading: loading,
    addRun: addRunMutation,
    updateRun: updateRunMutation,
    deleteRun: deleteRunMutation,
  } = useRuns(filter);

  const runs = rawRuns.filter((r) => !hiddenIds.has(r.id));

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
      setError(getHumanError(error));
    } else {
      resetForm();
      setShowAddModal(false);
      showToast("Run logged");
    }
    setAddingRun(false);
  };

  const handleDeleteRun = useCallback((id: string) => {
    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      deleteRunMutation(prevId);
    }

    setHiddenIds((prev) => new Set(prev).add(id));
    setDeleteId(null);

    const timeout = setTimeout(() => {
      deleteRunMutation(id);
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      pendingDeleteRef.current = null;
    }, 5000);

    pendingDeleteRef.current = { id, timeout };

    showToast("Run deleted", "undo", {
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
  }, [deleteRunMutation, showToast]);

  const handleUpdateRun = async () => {
    if (!editingRun) return;

    const distance = parseFloat(editingRun.distance);
    if (isNaN(distance) || distance <= 0) {
      setError("Please enter a valid distance");
      return;
    }

    setSaving(true);
    const { error } = await updateRunMutation(editingRun.id, editingRun.date, editingRun.type, distance, editingRun.notes);

    if (error) {
      setError(getHumanError(error));
    } else {
      setEditingRun(null);
    }
    setSaving(false);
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
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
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
              onClick={() => { resetForm(); setShowAddModal(true); }}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Log Run
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {runs.map((run) => (
              <SwipeableItem key={run.id} onDelete={() => setDeleteId(run.id)}>
                <div
                  onClick={() => setEditingRun({
                    id: run.id,
                    date: run.run_date,
                    type: run.run_type as RunType,
                    distance: String(run.distance_miles),
                    notes: run.notes || "",
                  })}
                  className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50">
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
        )}
      </section>

      {/* Add Modal */}
      <Modal open={showAddModal} onClose={() => { setShowAddModal(false); resetForm(); }} title="Log Run">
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
            onClick={() => { setShowAddModal(false); resetForm(); }}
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
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!editingRun} onClose={() => setEditingRun(null)} title="Edit Run">
        {editingRun && (
          <>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
              <input
                type="date"
                value={editingRun.date}
                onChange={(e) => setEditingRun({ ...editingRun, date: e.target.value })}
                max={localDate}
                className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRun({ ...editingRun, type: "outdoor" })}
                  className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
                    editingRun.type === "outdoor"
                      ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  Outdoor
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRun({ ...editingRun, type: "indoor" })}
                  className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
                    editingRun.type === "indoor"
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
                value={editingRun.distance}
                onChange={(e) => setEditingRun({ ...editingRun, distance: e.target.value })}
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
                value={editingRun.notes}
                onChange={(e) => setEditingRun({ ...editingRun, notes: e.target.value })}
                placeholder="How was your run?"
                rows={2}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingRun(null)}
                className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateRun}
                disabled={!editingRun.date || !editingRun.distance || saving}
                className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Run?">
        <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this run.</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
          <button type="button" onClick={() => deleteId && handleDeleteRun(deleteId)} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
