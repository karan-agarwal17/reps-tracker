"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { PlanItem } from "@/lib/schemas";
import { TYPE_COLORS, TYPE_LABELS } from "./constants";

export function DraggableItem({ item, onDelete }: { item: PlanItem; onDelete: () => void }) {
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

export function ItemOverlay({ item }: { item: PlanItem }) {
  const colors = TYPE_COLORS[item.type];
  const label = item.type === "activity" && item.name ? item.name : TYPE_LABELS[item.type];

  return (
    <div className={`flex items-center gap-1 rounded-lg px-2 py-1.5 ${colors.bg} ${colors.text} text-xs font-medium shadow-lg`}>
      <span className="truncate">{label}</span>
    </div>
  );
}
