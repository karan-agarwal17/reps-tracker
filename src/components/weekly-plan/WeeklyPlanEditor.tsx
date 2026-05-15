"use client";

import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/ui/Toast";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { DayPlansArray, PlanItem, PlanItemType, ActivityType } from "@/lib/schemas";
import { createPlanItem } from "@/lib/schemas";
import { useAuth } from "@/hooks/useAuth";
import { activityService } from "@/lib/services";
import { DAY_NAMES, WEEK_DISPLAY_ORDER } from "@/hooks/useLocalDate";
import { ItemOverlay } from "./DraggableItem";
import { DayColumn } from "./DayColumn";
import { AddItemPicker } from "./AddItemPicker";

interface WeeklyPlanEditorProps {
  weekStart: string;
  currentPlan: DayPlansArray;
  isCustomized: boolean;
  onSave: (plan: DayPlansArray) => Promise<{ success: boolean; error?: string }>;
  onRevert: () => Promise<boolean>;
  onClose: () => Promise<void> | void;
}

export function WeeklyPlanEditor({
  weekStart,
  currentPlan,
  isCustomized,
  onSave,
  onRevert,
  onClose,
}: WeeklyPlanEditorProps) {
  const { user } = useAuth();
  const [editedPlan, setEditedPlan] = useState<DayPlansArray>(() =>
    currentPlan.map((day) => [...day]) as DayPlansArray
  );
  const [addingToDay, setAddingToDay] = useState<number | null>(null);
  const [activeItem, setActiveItem] = useState<PlanItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (user) {
      activityService.getActivityTypes(user.id).then((result) => {
        if (result.data) {
          setActivityTypes(result.data);
        }
      });
    }
  }, [user]);

  useEffect(() => {
    queueMicrotask(() =>
      setEditedPlan(currentPlan.map((day) => [...day]) as DayPlansArray)
    );
  }, [currentPlan]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5,
      },
    })
  );

  const findItemDay = useCallback((itemId: string): number => {
    for (let i = 0; i < editedPlan.length; i++) {
      if (editedPlan[i].some((item) => item.id === itemId)) {
        return i;
      }
    }
    return -1;
  }, [editedPlan]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const dayIndex = findItemDay(active.id as string);
    if (dayIndex >= 0) {
      const item = editedPlan[dayIndex].find((i) => i.id === active.id);
      if (item) {
        setActiveItem(item);
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const sourceDayIndex = findItemDay(activeId);
    if (sourceDayIndex < 0) return;

    let targetDayIndex = -1;
    if (overId.startsWith("day-")) {
      targetDayIndex = parseInt(overId.slice(4), 10);
    } else {
      targetDayIndex = findItemDay(overId);
    }

    if (targetDayIndex < 0) return;

    if (sourceDayIndex === targetDayIndex) {
      const sourceItems = [...editedPlan[sourceDayIndex]];
      const activeIndex = sourceItems.findIndex((i) => i.id === activeId);
      const overIndex = sourceItems.findIndex((i) => i.id === overId);

      if (overIndex >= 0 && activeIndex !== overIndex) {
        const [removed] = sourceItems.splice(activeIndex, 1);
        sourceItems.splice(overIndex, 0, removed);

        const newPlan = [...editedPlan] as DayPlansArray;
        newPlan[sourceDayIndex] = sourceItems;
        setEditedPlan(newPlan);
      }
      return;
    }

    const sourceItems = [...editedPlan[sourceDayIndex]];
    const targetItems = [...editedPlan[targetDayIndex]];

    const itemIndex = sourceItems.findIndex((i) => i.id === activeId);
    if (itemIndex < 0) return;

    const [movedItem] = sourceItems.splice(itemIndex, 1);

    const overIndexInTarget = targetItems.findIndex((i) => i.id === overId);
    if (overIndexInTarget >= 0) {
      targetItems.splice(overIndexInTarget, 0, movedItem);
    } else {
      targetItems.push(movedItem);
    }

    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[sourceDayIndex] = sourceItems;
    newPlan[targetDayIndex] = targetItems;
    setEditedPlan(newPlan);
  };

  const handleAddItem = (type: PlanItemType, activityTypeId?: string, activityName?: string) => {
    if (addingToDay === null) return;

    const newItem = createPlanItem(type, activityTypeId, activityName);
    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[addingToDay] = [...newPlan[addingToDay], newItem];
    setEditedPlan(newPlan);
    setAddingToDay(null);
  };

  const handleDeleteItem = (dayIndex: number, itemId: string) => {
    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[dayIndex] = newPlan[dayIndex].filter((i) => i.id !== itemId);
    setEditedPlan(newPlan);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);

    const result = await onSave(editedPlan);

    if (result.success) {
      showToast("Week plan saved");
      await onClose();
    } else {
      setSaveError(result.error || "Failed to save. Please try again.");
    }
    setIsSaving(false);
  };

  const handleRevert = async () => {
    setIsSaving(true);
    const success = await onRevert();
    setIsSaving(false);
    if (success) {
      onClose();
    }
  };

  const hasChanges = JSON.stringify(editedPlan) !== JSON.stringify(currentPlan);

  const handleClose = () => {
    if (hasChanges) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const getWeekDates = (): Date[] => {
    const [y, m, d] = weekStart.split("-").map(Number);
    const dates: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(y, m - 1, d);
      date.setDate(date.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const weekDates = getWeekDates();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const formatWeekRange = () => {
    const start = weekDates[0];
    const end = weekDates[6];
    const formatDate = (date: Date) =>
      date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${formatDate(start)} – ${formatDate(end)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-border bg-card shadow-xl sm:rounded-3xl">
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-3 pb-3 sm:pt-4">
          <div>
            <h3 className="text-base font-semibold">Edit Week Plan</h3>
            <p className="text-xs text-muted-foreground">{formatWeekRange()}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Day rows (scrollable) */}
        <div className="flex-1 overflow-y-auto px-4 pb-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="space-y-2">
              {WEEK_DISPLAY_ORDER.map((planIndex, displayPos) => {
                const date = weekDates[displayPos];
                const isToday = date.getTime() === today.getTime();
                return (
                  <DayColumn
                    key={planIndex}
                    dayIndex={planIndex}
                    dayName={DAY_NAMES[planIndex]}
                    date={date}
                    items={editedPlan[planIndex]}
                    isToday={isToday}
                    onAddClick={() => setAddingToDay(planIndex)}
                    onDeleteItem={(itemId) => handleDeleteItem(planIndex, itemId)}
                  />
                );
              })}
            </div>

            <DragOverlay>
              {activeItem && <ItemOverlay item={activeItem} />}
            </DragOverlay>
          </DndContext>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pb-1">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-500" />
              <span className="text-[11px] text-muted-foreground">Gym</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-[11px] text-muted-foreground">Run</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
              <span className="text-[11px] text-muted-foreground">Activity</span>
            </div>
            <span className="text-[11px] text-muted-foreground">· Drag chips between days</span>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
          {saveError && (
            <p className="text-sm text-red-500 text-center">{saveError}</p>
          )}
          {isCustomized && (
            <button
              type="button"
              onClick={handleRevert}
              disabled={isSaving}
              className="w-full rounded-xl border border-border py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              {isSaving ? "Reverting..." : "Reset to Default Template"}
            </button>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      {/* Discard changes confirmation */}
      {showDiscardConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h4 className="mb-2 font-semibold">Unsaved changes</h4>
            <p className="mb-4 text-sm text-muted-foreground">You have unsaved changes. Discard them?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium hover:bg-muted"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDiscardConfirm(false);
                  onClose();
                }}
                className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-medium text-white"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add item picker modal */}
      {addingToDay !== null && (
        <AddItemPicker
          onSelect={handleAddItem}
          onClose={() => setAddingToDay(null)}
          activityTypes={activityTypes}
        />
      )}
    </div>
  );
}
