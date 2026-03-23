"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalDate } from "@/hooks/useLocalDate";
import { useRuns } from "@/hooks/data";
import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { getHumanError } from "@/lib/errors";
import { Modal } from "@/components/ui/Modal";
import type { RunType } from "@/lib/schemas";

import { RunFormModal, type RunFormValues } from "./_components/RunFormModal";
import { RunList } from "./_components/RunList";

type FilterPeriod = "week" | "month" | "year";

const FILTER_LABELS: Record<FilterPeriod, string> = {
  week: "Week",
  month: "Month",
  year: "Year",
};

const SUMMARY_LABELS: Record<FilterPeriod, string> = {
  week: "This week",
  month: "This month",
  year: "This year",
};

const DEFAULT_FORM = (date: string): RunFormValues => ({
  date,
  type: "outdoor",
  distance: "",
  notes: "",
});

export default function RunsPage() {
  const router = useRouter();
  const localDate = useLocalDate();
  const [filter, setFilter] = useState<FilterPeriod>("week");
  const [error, setError] = useState<string | null>(null);

  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<RunFormValues>(DEFAULT_FORM(localDate));
  const [addingRun, setAddingRun] = useState(false);

  // Edit modal state
  const [editingRunId, setEditingRunId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<RunFormValues>(DEFAULT_FORM(localDate));
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);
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

  const totalMiles = useMemo(
    () => runs.reduce((sum, run) => sum + Number(run.distance_miles), 0),
    [runs],
  );

  // --- Handlers ---

  const openAddModal = () => {
    setAddForm(DEFAULT_FORM(localDate));
    setShowAddModal(true);
  };

  const handleAddRun = async () => {
    const distance = parseFloat(addForm.distance);
    if (!addForm.date || isNaN(distance) || distance <= 0) {
      setError("Please enter a valid distance");
      return;
    }

    setAddingRun(true);
    const { error } = await addRunMutation(addForm.date, addForm.type, distance, addForm.notes);
    if (error) {
      setError(getHumanError(error));
    } else {
      setShowAddModal(false);
      showToast("Run logged");
    }
    setAddingRun(false);
  };

  const openEditModal = (run: { id: string; date: string; type: RunType; distance: string; notes: string }) => {
    setEditingRunId(run.id);
    setEditForm({ date: run.date, type: run.type, distance: run.distance, notes: run.notes });
  };

  const handleUpdateRun = async () => {
    if (!editingRunId) return;
    const distance = parseFloat(editForm.distance);
    if (!editForm.date || isNaN(distance) || distance <= 0) {
      setError("Please enter a valid distance");
      return;
    }

    setSaving(true);
    const { error } = await updateRunMutation(editingRunId, editForm.date, editForm.type, distance, editForm.notes);
    if (error) {
      setError(getHumanError(error));
    } else {
      setEditingRunId(null);
    }
    setSaving(false);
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

  // --- Render ---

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
          onClick={openAddModal}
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
        {(Object.keys(FILTER_LABELS) as FilterPeriod[]).map((key) => (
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
            {FILTER_LABELS[key]}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">{SUMMARY_LABELS[filter]}</span>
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
        <RunList
          runs={runs}
          onEdit={openEditModal}
          onRequestDelete={(id) => setDeleteId(id)}
          onAddClick={openAddModal}
        />
      </section>

      {/* Add Modal */}
      <RunFormModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        values={addForm}
        onChange={setAddForm}
        onSubmit={handleAddRun}
        maxDate={localDate}
        saving={addingRun}
        mode="add"
      />

      {/* Edit Modal */}
      <RunFormModal
        open={!!editingRunId}
        onClose={() => setEditingRunId(null)}
        values={editForm}
        onChange={setEditForm}
        onSubmit={handleUpdateRun}
        maxDate={localDate}
        saving={saving}
        mode="edit"
      />

      {/* Delete Confirmation Modal */}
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
