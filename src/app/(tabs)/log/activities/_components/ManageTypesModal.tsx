"use client";

import { Modal } from "@/components/ui/Modal";
import type { ActivityType } from "@/lib/supabase/types";

interface ManageTypesModalProps {
  open: boolean;
  onClose: () => void;
  activityTypes: ActivityType[];
  onRequestDeleteType: (id: string) => void;
  onRequestAddType: () => void;
  // Add type sub-modal
  showAddTypeModal: boolean;
  onCloseAddType: () => void;
  newTypeName: string;
  onNewTypeNameChange: (name: string) => void;
  onAddType: () => void;
  addingType: boolean;
  // Delete type confirmation sub-modal
  deleteTypeId: string | null;
  onCancelDeleteType: () => void;
  onConfirmDeleteType: (id: string) => void;
  deletingType: boolean;
}

export function ManageTypesModal({
  open,
  onClose,
  activityTypes,
  onRequestDeleteType,
  onRequestAddType,
  showAddTypeModal,
  onCloseAddType,
  newTypeName,
  onNewTypeNameChange,
  onAddType,
  addingType,
  deleteTypeId,
  onCancelDeleteType,
  onConfirmDeleteType,
  deletingType,
}: ManageTypesModalProps) {
  return (
    <>
      {/* Manage Types */}
      <Modal open={open} onClose={onClose} title="Manage Activity Types">
        <div className="mb-4 space-y-2">
          {activityTypes.map((type) => (
            <div
              key={type.id}
              className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
            >
              <span className="font-medium">{type.name}</span>
              <button
                type="button"
                onClick={() => onRequestDeleteType(type.id)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                </svg>
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onRequestAddType}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm font-medium text-muted-foreground hover:border-primary hover:text-primary"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Activity Type
        </button>
      </Modal>

      {/* Add Type sub-modal */}
      <Modal open={showAddTypeModal} onClose={onCloseAddType} title="Add Activity Type">
        <input
          type="text"
          value={newTypeName}
          onChange={(e) => onNewTypeNameChange(e.target.value)}
          placeholder="Activity name"
          autoFocus
          className="mb-4 h-12 w-full rounded-xl border border-border bg-background px-4 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          onKeyDown={(e) => {
            if (e.key === "Enter" && newTypeName.trim()) onAddType();
          }}
        />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCloseAddType}
            className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onAddType}
            disabled={!newTypeName.trim() || addingType}
            className="flex-1 rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-50"
          >
            {addingType ? "Adding..." : "Add"}
          </button>
        </div>
      </Modal>

      {/* Delete Type confirmation sub-modal */}
      <Modal open={!!deleteTypeId} onClose={onCancelDeleteType} title="Delete Activity Type?">
        <p className="mb-4 text-sm text-muted-foreground">This will remove this activity type from your list.</p>
        <div className="flex gap-3">
          <button type="button" onClick={onCancelDeleteType} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
          <button type="button" onClick={() => deleteTypeId && onConfirmDeleteType(deleteTypeId)} disabled={deletingType} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white disabled:opacity-50">
            {deletingType ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </>
  );
}
