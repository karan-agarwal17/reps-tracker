"use client";

import { Modal } from "@/components/ui/Modal";

interface GymFormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  date: string;
  onDateChange: (date: string) => void;
  maxDate: string;
  notes: string;
  onNotesChange: (notes: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  submitting: boolean;
}

export default function GymFormModal({
  open,
  onClose,
  title,
  date,
  onDateChange,
  maxDate,
  notes,
  onNotesChange,
  onSubmit,
  submitLabel,
  submitting,
}: GymFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          max={maxDate}
          className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="What did you work on?"
          rows={3}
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
          disabled={!date || submitting}
          className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </Modal>
  );
}
