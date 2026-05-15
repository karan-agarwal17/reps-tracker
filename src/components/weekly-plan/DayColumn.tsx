"use client";

import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import type { PlanItem } from "@/lib/schemas";
import { DraggableItem } from "./DraggableItem";

export function DayColumn({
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
  const month = date.toLocaleDateString("en-US", { month: "short" });

  const { setNodeRef, isOver } = useDroppable({ id: `day-${dayIndex}` });

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
        isToday
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-card"
      } ${isOver ? "ring-2 ring-primary/50" : ""}`}
    >
      {/* Day label */}
      <div className="flex w-14 flex-shrink-0 flex-col items-center">
        <span className={`text-[11px] font-semibold uppercase tracking-wider ${isToday ? "text-primary" : "text-muted-foreground"}`}>
          {dayName}
        </span>
        <span className={`text-lg font-bold leading-tight ${isToday ? "text-primary" : "text-foreground"}`}>
          {dateNum}
        </span>
        <span className="text-[10px] text-muted-foreground">{month}</span>
      </div>

      {/* Items + add */}
      <div
        ref={setNodeRef}
        data-day={dayIndex}
        className="flex min-h-[44px] flex-1 flex-wrap items-center gap-1.5"
      >
        <SortableContext items={items.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
          {items.map((item) => (
            <DraggableItem
              key={item.id}
              item={item}
              onDelete={() => onDeleteItem(item.id)}
            />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <span className="text-xs italic text-muted-foreground">Rest day</span>
        )}

        <button
          type="button"
          onClick={onAddClick}
          aria-label={`Add item to ${dayName}`}
          className="ml-auto flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground/40 text-muted-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
      </div>
    </div>
  );
}
