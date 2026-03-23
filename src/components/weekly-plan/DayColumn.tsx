"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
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
