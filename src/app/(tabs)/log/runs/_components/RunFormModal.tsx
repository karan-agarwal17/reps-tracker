"use client";

import { Modal } from "@/components/ui/Modal";
import type { RunType } from "@/lib/schemas";

export interface RunFormValues {
  date: string;
  type: RunType;
  distance: string;
  notes: string;
}

interface RunFormModalProps {
  open: boolean;
  onClose: () => void;
  values: RunFormValues;
  onChange: (values: RunFormValues) => void;
  onSubmit: () => void;
  maxDate: string;
  saving: boolean;
  mode: "add" | "edit";
}

export function RunFormModal({
  open,
  onClose,
  values,
  onChange,
  onSubmit,
  maxDate,
  saving,
  mode,
}: RunFormModalProps) {
  const title = mode === "add" ? "Log Run" : "Edit Run";
  const submitLabel = mode === "add" ? "Log Run" : "Save Changes";

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
        <input
          type="date"
          value={values.date}
          onChange={(e) => onChange({ ...values, date: e.target.value })}
          max={maxDate}
          className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...values, type: "outdoor" })}
            className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
              values.type === "outdoor"
                ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                : "border-border hover:bg-muted"
            }`}
          >
            Outdoor
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...values, type: "indoor" })}
            className={`flex-1 rounded-xl border py-3 font-medium transition-colors ${
              values.type === "indoor"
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
          value={values.distance}
          onChange={(e) => onChange({ ...values, distance: e.target.value })}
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
          value={values.notes}
          onChange={(e) => onChange({ ...values, notes: e.target.value })}
          placeholder="How was your run?"
          rows={2}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!values.date || !values.distance || saving}
          className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
        >
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </Modal>
  );
}
