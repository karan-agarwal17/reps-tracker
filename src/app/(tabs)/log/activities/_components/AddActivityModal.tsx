"use client";

import { Modal } from "@/components/ui/Modal";
import { ActivityFormFields, type ActivityFormValues } from "./ActivityFormFields";
import type { ActivityType } from "@/lib/supabase/types";

interface AddActivityModalProps {
  open: boolean;
  onClose: () => void;
  values: ActivityFormValues;
  onChange: (values: ActivityFormValues) => void;
  onSubmit: () => void;
  submitting: boolean;
  activityTypes: ActivityType[];
  localDate: string;
}

export function AddActivityModal({
  open,
  onClose,
  values,
  onChange,
  onSubmit,
  submitting,
  activityTypes,
  localDate,
}: AddActivityModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Log Activity">
      <ActivityFormFields
        values={values}
        onChange={onChange}
        activityTypes={activityTypes}
        localDate={localDate}
      />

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
          disabled={!values.date || !values.type || submitting}
          className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Log Activity"}
        </button>
      </div>
    </Modal>
  );
}
