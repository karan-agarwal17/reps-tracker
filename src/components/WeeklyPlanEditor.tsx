"use client";

import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/Toast";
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
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { DayPlansArray, DayPlan, PlanItem, PlanItemType, ActivityType } from "@/lib/schemas";
import { createPlanItem } from "@/lib/schemas";
import { useAuth } from "@/hooks/useAuth";
import { activityService } from "@/lib/services";
import { DAY_NAMES, WEEK_DISPLAY_ORDER } from "@/hooks/useLocalDate";

// Color scheme for item types
const TYPE_COLORS: Record<PlanItemType, { bg: string; text: string }> = {
  gym: { bg: "bg-purple-500", text: "text-white" },
  run: { bg: "bg-green-500", text: "text-white" },
  activity: { bg: "bg-blue-500", text: "text-white" },
};

const TYPE_LABELS: Record<PlanItemType, string> = {
  gym: "Gym",
  run: "Run",
  activity: "Activity",
};

interface WeeklyPlanEditorProps {
  weekStart: string;
  currentPlan: DayPlansArray;
  isCustomized: boolean;
  onSave: (plan: DayPlansArray) => Promise<{ success: boolean; error?: string }>;
  onRevert: () => Promise<boolean>;
  onClose: () => Promise<void> | void;
}

// Draggable item card component
function DraggableItem({ item, onDelete }: { item: PlanItem; onDelete: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const colors = TYPE_COLORS[item.type];
  const label = item.type === "activity" && item.name ? item.name : TYPE_LABELS[item.type];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-1 rounded-lg px-2 py-1.5 ${colors.bg} ${colors.text} text-xs font-medium cursor-grab active:cursor-grabbing`}
      {...attributes}
      {...listeners}
    >
      <span className="flex-1 truncate">{label}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="flex h-4 w-4 items-center justify-center rounded-full bg-black/20 hover:bg-black/40 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// Static item for drag overlay
function ItemOverlay({ item }: { item: PlanItem }) {
  const colors = TYPE_COLORS[item.type];
  const label = item.type === "activity" && item.name ? item.name : TYPE_LABELS[item.type];

  return (
    <div className={`flex items-center gap-1 rounded-lg px-2 py-1.5 ${colors.bg} ${colors.text} text-xs font-medium shadow-lg`}>
      <span className="truncate">{label}</span>
    </div>
  );
}

// Day column component
function DayColumn({
  dayIndex,
  dayName,
  date,
  items,
  isToday,
  onAddClick,
  onDeleteItem,
}: {
  dayIndex: number;
  dayName: string;
  date: Date;
  items: PlanItem[];
  isToday: boolean;
  onAddClick: () => void;
  onDeleteItem: (itemId: string) => void;
}) {
  const dateNum = date.getDate();

  return (
    <div className={`flex flex-col rounded-xl border ${isToday ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
      {/* Header */}
      <div className={`p-2 text-center border-b ${isToday ? "border-primary/30" : "border-border"}`}>
        <div className="text-xs font-medium text-muted-foreground">{dayName}</div>
        <div className={`text-lg font-semibold ${isToday ? "text-primary" : "text-foreground"}`}>{dateNum}</div>
      </div>

      {/* Items */}
      <div className="flex-1 p-2 min-h-[100px] space-y-1.5" data-day={dayIndex}>
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {items.map((item) => (
            <DraggableItem
              key={item.id}
              item={item}
              onDelete={() => onDeleteItem(item.id)}
            />
          ))}
        </SortableContext>

        {/* Add button */}
        <button
          type="button"
          onClick={onAddClick}
          className="flex w-full items-center justify-center gap-1 rounded-lg border-2 border-dashed border-muted-foreground/30 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3 w-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add
        </button>
      </div>
    </div>
  );
}

// Fallback icons for activity types (when stored icon is invalid like "star")
const ACTIVITY_ICON_FALLBACK: Record<string, string> = {
  Golf: "⛳",
  Badminton: "🏸",
  Swimming: "🏊",
  Hiking: "🥾",
  Soccer: "⚽",
  Cycling: "🚴",
  Yoga: "🧘",
  Tennis: "🎾",
  Squash: "🎾",
  Other: "⭐",
};

// Get display icon for an activity type (handles legacy "star" values)
function getActivityIcon(icon: string, name: string): string {
  // If icon looks like a word (not an emoji), use fallback
  if (/^[a-z]+$/i.test(icon)) {
    return ACTIVITY_ICON_FALLBACK[name] || "⭐";
  }
  return icon;
}

// Add item picker modal
function AddItemPicker({
  onSelect,
  onClose,
  activityTypes,
}: {
  onSelect: (type: PlanItemType, activityTypeId?: string, activityName?: string) => void;
  onClose: () => void;
  activityTypes: ActivityType[];
}) {
  const [showActivities, setShowActivities] = useState(false);

  if (showActivities) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border p-4">
            <h4 className="font-semibold">Select Activity</h4>
            <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4 grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
            {activityTypes.map((at) => (
              <button
                key={at.id}
                type="button"
                onClick={() => onSelect("activity", at.id, at.name)}
                className="flex flex-col items-center gap-1 rounded-xl border border-border p-3 hover:bg-accent transition-colors"
              >
                <span className="text-2xl">{getActivityIcon(at.icon, at.name)}</span>
                <span className="text-xs font-medium text-center truncate w-full">{at.name}</span>
              </button>
            ))}
            {activityTypes.length === 0 && (
              <p className="col-span-3 text-center text-sm text-muted-foreground py-4">No activity types configured</p>
            )}
          </div>
          <div className="border-t border-border p-4">
            <button
              type="button"
              onClick={() => setShowActivities(false)}
              className="w-full rounded-xl border border-border py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xs rounded-2xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h4 className="font-semibold">Add Item</h4>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 space-y-2">
          <button
            type="button"
            onClick={() => onSelect("gym")}
            className="flex w-full items-center gap-3 rounded-xl bg-purple-500 px-4 py-3 text-white hover:bg-purple-600 transition-colors"
          >
            <span className="text-xl">💪</span>
            <span className="font-medium">Gym</span>
          </button>
          <button
            type="button"
            onClick={() => onSelect("run")}
            className="flex w-full items-center gap-3 rounded-xl bg-green-500 px-4 py-3 text-white hover:bg-green-600 transition-colors"
          >
            <span className="text-xl">🏃</span>
            <span className="font-medium">Run</span>
          </button>
          <button
            type="button"
            onClick={() => setShowActivities(true)}
            className="flex w-full items-center gap-3 rounded-xl bg-blue-500 px-4 py-3 text-white hover:bg-blue-600 transition-colors"
          >
            <span className="text-xl">⚡</span>
            <span className="font-medium">Activity</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="ml-auto h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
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

  // Load activity types
  useEffect(() => {
    if (user) {
      activityService.getActivityTypes(user.id).then((result) => {
        if (result.data) {
          setActivityTypes(result.data);
        }
      });
    }
  }, [user]);

  // Sync with currentPlan when it changes
  useEffect(() => {
    setEditedPlan(currentPlan.map((day) => [...day]) as DayPlansArray);
  }, [currentPlan]);

  // Configure sensors for drag and drop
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

  // Find which day an item belongs to
  const findItemDay = useCallback((itemId: string): number => {
    for (let i = 0; i < editedPlan.length; i++) {
      if (editedPlan[i].some((item) => item.id === itemId)) {
        return i;
      }
    }
    return -1;
  }, [editedPlan]);

  // Handle drag start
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

  // Handle drag end
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const sourceDayIndex = findItemDay(activeId);
    if (sourceDayIndex < 0) return;

    // Check if dropped on a day column
    const dayColumn = document.querySelector(`[data-day="${overId}"]`);
    let targetDayIndex = dayColumn ? parseInt(overId) : findItemDay(overId);

    // If dropped on another item, find that item's day
    if (targetDayIndex < 0) {
      targetDayIndex = findItemDay(overId);
    }

    if (targetDayIndex < 0 || sourceDayIndex === targetDayIndex) {
      // Reorder within same day
      if (sourceDayIndex >= 0) {
        const sourceItems = [...editedPlan[sourceDayIndex]];
        const activeIndex = sourceItems.findIndex((i) => i.id === activeId);
        const overIndex = sourceItems.findIndex((i) => i.id === overId);

        if (activeIndex !== overIndex && overIndex >= 0) {
          const [removed] = sourceItems.splice(activeIndex, 1);
          sourceItems.splice(overIndex, 0, removed);

          const newPlan = [...editedPlan] as DayPlansArray;
          newPlan[sourceDayIndex] = sourceItems;
          setEditedPlan(newPlan);
        }
      }
      return;
    }

    // Move to different day
    const sourceItems = [...editedPlan[sourceDayIndex]];
    const targetItems = [...editedPlan[targetDayIndex]];

    const itemIndex = sourceItems.findIndex((i) => i.id === activeId);
    if (itemIndex < 0) return;

    const [movedItem] = sourceItems.splice(itemIndex, 1);
    targetItems.push(movedItem);

    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[sourceDayIndex] = sourceItems;
    newPlan[targetDayIndex] = targetItems;
    setEditedPlan(newPlan);
  };

  // Handle adding a new item
  const handleAddItem = (type: PlanItemType, activityTypeId?: string, activityName?: string) => {
    if (addingToDay === null) return;

    const newItem = createPlanItem(type, activityTypeId, activityName);
    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[addingToDay] = [...newPlan[addingToDay], newItem];
    setEditedPlan(newPlan);
    setAddingToDay(null);
  };

  // Handle deleting an item
  const handleDeleteItem = (dayIndex: number, itemId: string) => {
    const newPlan = [...editedPlan] as DayPlansArray;
    newPlan[dayIndex] = newPlan[dayIndex].filter((i) => i.id !== itemId);
    setEditedPlan(newPlan);
  };

  // Handle save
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

  // Handle revert
  const handleRevert = async () => {
    setIsSaving(true);
    const success = await onRevert();
    setIsSaving(false);
    if (success) {
      onClose();
    }
  };

  // Check for changes
  const hasChanges = JSON.stringify(editedPlan) !== JSON.stringify(currentPlan);

  // Guarded close — prompts if there are unsaved changes
  const handleClose = () => {
    if (hasChanges) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  // Get week dates starting from Monday (weekStart), producing Mon-Sun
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

  // Format week range for display
  const formatWeekRange = () => {
    const start = weekDates[0];
    const end = weekDates[6];
    const formatDate = (date: Date) =>
      date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${formatDate(start)} - ${formatDate(end)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-2 overflow-y-auto">
      <div className="w-full max-w-4xl my-4 rounded-2xl border border-border bg-card shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-4">
          <div>
            <h3 className="text-lg font-semibold">Edit Week Plan</h3>
            <p className="text-sm text-muted-foreground">{formatWeekRange()}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="p-4">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-7 gap-2">
              {WEEK_DISPLAY_ORDER.map((planIndex, displayPos) => {
                const date = weekDates[displayPos]; // weekDates is Mon-Sun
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

            {/* Drag overlay */}
            <DragOverlay>
              {activeItem && <ItemOverlay item={activeItem} />}
            </DragOverlay>
          </DndContext>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-3 justify-center">
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded bg-purple-500" />
              <span className="text-xs text-muted-foreground">Gym</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded bg-green-500" />
              <span className="text-xs text-muted-foreground">Run</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded bg-blue-500" />
              <span className="text-xs text-muted-foreground">Activity</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border p-4 space-y-2">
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

// Compact inline version for the focus page
interface WeeklyPlanDisplayProps {
  weekStart: string;
  plan: DayPlansArray;
  selectedDayIndex: number;
  isCustomized: boolean;
  onEditClick: () => void;
  onDayClick?: (dayIndex: number) => void;
}

export function WeeklyPlanDisplay({
  weekStart,
  plan,
  selectedDayIndex,
  isCustomized,
  onEditClick,
  onDayClick,
}: WeeklyPlanDisplayProps) {
  // Get color for a day based on its items
  const getDayColor = (dayPlan: DayPlan): string => {
    if (dayPlan.length === 0) return "bg-gray-400 dark:bg-gray-600";
    if (dayPlan.length > 1) return "bg-orange-500"; // Multiple items
    const type = dayPlan[0].type;
    switch (type) {
      case "gym":
        return "bg-purple-500";
      case "run":
        return "bg-green-500";
      case "activity":
        return "bg-blue-500";
      default:
        return "bg-gray-400 dark:bg-gray-600";
    }
  };

  // Get label for a day based on its items
  const getDayLabel = (dayPlan: DayPlan): string => {
    if (dayPlan.length === 0) return "R";
    if (dayPlan.length > 1) return dayPlan.length.toString();
    const type = dayPlan[0].type;
    switch (type) {
      case "gym":
        return "G";
      case "run":
        return "Rn";
      case "activity":
        return "A";
      default:
        return "R";
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">This Week</span>
          {isCustomized && (
            <span className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
              Custom
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onEditClick}
          className="text-xs text-primary hover:underline"
        >
          Edit
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {WEEK_DISPLAY_ORDER.map((planIndex) => {
          const isSelected = planIndex === selectedDayIndex;
          const dayPlan = plan[planIndex];

          return (
            <button
              key={planIndex}
              type="button"
              onClick={() => onDayClick?.(planIndex)}
              className="flex flex-col items-center gap-1"
            >
              <span className="text-[10px] text-muted-foreground">{DAY_NAMES[planIndex]}</span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white transition-all ${getDayColor(dayPlan)} ${
                  isSelected ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""
                }`}
              >
                {getDayLabel(dayPlan)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
