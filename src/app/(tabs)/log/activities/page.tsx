"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ListPageSkeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { DEFAULT_ACTIVITY_CONFIGS } from "@/lib/constants/activityConfigs";
import type { Activity } from "@/lib/supabase/types";

import { useActivityCrud } from "./_lib/useActivityCrud";
import { ActivityFilters } from "./_components/ActivityFilters";
import { ActivityList } from "./_components/ActivityList";
import { AddActivityModal } from "./_components/AddActivityModal";
import { EditActivityModal } from "./_components/EditActivityModal";
import { ManageTypesModal } from "./_components/ManageTypesModal";
import type { ActivityFormValues } from "./_components/ActivityFormFields";

export default function ActivitiesPage() {
  const router = useRouter();
  const crud = useActivityCrud();

  // --- Modal state ---
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormValues, setAddFormValues] = useState<ActivityFormValues>({
    date: crud.localDate,
    type: "",
    subtype: "",
    matchType: "",
    duration: "",
    distance: "",
    holes: "",
    notes: "",
  });
  const [addingActivity, setAddingActivity] = useState(false);

  const [editFormValues, setEditFormValues] = useState<(ActivityFormValues & { id: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [showManageTypes, setShowManageTypes] = useState(false);
  const [showAddTypeModal, setShowAddTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [addingType, setAddingType] = useState(false);
  const [deleteTypeId, setDeleteTypeId] = useState<string | null>(null);
  const [deletingType, setDeletingType] = useState(false);

  // --- Modal helpers ---

  const resetAddForm = useCallback(() => {
    setAddFormValues({
      date: crud.localDate,
      type: crud.activityTypes[0]?.name || "",
      subtype: "",
      matchType: "",
      duration: "",
      distance: "",
      holes: "",
      notes: "",
    });
  }, [crud.localDate, crud.activityTypes]);

  const openAddModal = useCallback(() => {
    resetAddForm();
    if (crud.activityTypes.length > 0) {
      setAddFormValues((prev) => ({ ...prev, type: crud.activityTypes[0].name }));
    }
    setShowAddModal(true);
  }, [resetAddForm, crud.activityTypes]);

  const handleAddActivity = async () => {
    setAddingActivity(true);
    try {
      await crud.addActivity(addFormValues);
      resetAddForm();
      setShowAddModal(false);
    } catch (err) {
      crud.setError(err instanceof Error ? err.message : "Failed to add activity");
    }
    setAddingActivity(false);
  };

  const openEditModal = useCallback((activity: Activity) => {
    const config = DEFAULT_ACTIVITY_CONFIGS[activity.activity_type];
    const isMatchType = config?.matchTypes?.some((mt) => mt.value === activity.subtype);
    setEditFormValues({
      id: activity.id,
      date: activity.activity_date,
      type: activity.activity_type,
      subtype: isMatchType ? "" : (activity.subtype || ""),
      matchType: isMatchType ? (activity.subtype || "") : "",
      duration: activity.duration_minutes ? String(activity.duration_minutes) : "",
      distance: activity.distance_miles ? String(activity.distance_miles) : "",
      holes: activity.holes ? String(activity.holes) : "",
      notes: activity.notes || "",
    });
  }, []);

  const handleUpdateActivity = async () => {
    if (!editFormValues) return;
    setSaving(true);
    try {
      await crud.updateActivity(editFormValues);
      setEditFormValues(null);
    } catch (err) {
      crud.setError(err instanceof Error ? err.message : "Failed to update activity");
    }
    setSaving(false);
  };

  const handleAddType = async () => {
    setAddingType(true);
    try {
      await crud.addActivityType(newTypeName);
      setNewTypeName("");
      setShowAddTypeModal(false);
    } catch (err) {
      crud.setError(err instanceof Error ? err.message : "Failed to add type");
    }
    setAddingType(false);
  };

  const handleDeleteType = async (id: string) => {
    setDeletingType(true);
    try {
      await crud.deleteActivityType(id);
      setDeleteTypeId(null);
    } catch (err) {
      crud.setError(err instanceof Error ? err.message : "Failed to delete type");
    }
    setDeletingType(false);
  };

  if (crud.loading) {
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
          <h2 className="text-xl font-semibold">Activities</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowManageTypes(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          title="Manage activity types"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        </button>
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

      <ActivityFilters
        filter={crud.filter}
        onFilterChange={crud.setFilter}
        sortBy={crud.sortBy}
        onSortChange={crud.setSortBy}
        categoryFilter={crud.categoryFilter}
        onCategoryChange={crud.setCategoryFilter}
        availableCategories={crud.availableCategories}
        activityCount={crud.activityCount}
        totalMinutes={crud.totalMinutes}
      />

      {/* Error */}
      {crud.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {crud.error}
          <button onClick={() => crud.setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {/* Activity list */}
      <section>
        <ActivityList
          activities={crud.filteredActivities}
          allActivitiesEmpty={crud.activities.length === 0}
          activityTypes={crud.activityTypes}
          onEdit={openEditModal}
          onRequestDelete={(id) => setDeleteId(id)}
          onAddFirst={openAddModal}
        />
      </section>

      {/* Add Activity Modal */}
      <AddActivityModal
        open={showAddModal}
        onClose={() => { setShowAddModal(false); resetAddForm(); }}
        values={addFormValues}
        onChange={setAddFormValues}
        onSubmit={handleAddActivity}
        submitting={addingActivity}
        activityTypes={crud.activityTypes}
        localDate={crud.localDate}
      />

      {/* Edit Activity Modal */}
      <EditActivityModal
        open={!!editFormValues}
        onClose={() => setEditFormValues(null)}
        values={editFormValues}
        onChange={(v) => setEditFormValues(editFormValues ? { ...v, id: editFormValues.id } : null)}
        onSubmit={handleUpdateActivity}
        submitting={saving}
        activityTypes={crud.activityTypes}
        localDate={crud.localDate}
      />

      {/* Manage Types + Add Type + Delete Type Modals */}
      <ManageTypesModal
        open={showManageTypes}
        onClose={() => setShowManageTypes(false)}
        activityTypes={crud.activityTypes}
        onRequestDeleteType={(id) => setDeleteTypeId(id)}
        onRequestAddType={() => setShowAddTypeModal(true)}
        showAddTypeModal={showAddTypeModal}
        onCloseAddType={() => { setShowAddTypeModal(false); setNewTypeName(""); }}
        newTypeName={newTypeName}
        onNewTypeNameChange={setNewTypeName}
        onAddType={handleAddType}
        addingType={addingType}
        deleteTypeId={deleteTypeId}
        onCancelDeleteType={() => setDeleteTypeId(null)}
        onConfirmDeleteType={handleDeleteType}
        deletingType={deletingType}
      />

      {/* Delete Activity Modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Activity?">
        <p className="mb-4 text-sm text-muted-foreground">This will permanently delete this activity.</p>
        <div className="flex gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl border border-border py-3 font-medium hover:bg-muted">Cancel</button>
          <button type="button" onClick={() => { if (deleteId) { crud.deleteActivity(deleteId); setDeleteId(null); } }} className="flex-1 rounded-xl bg-red-500 py-3 font-medium text-white">
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
