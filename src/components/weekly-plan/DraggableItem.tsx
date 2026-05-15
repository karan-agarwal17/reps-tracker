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
    opacity: isDragging ? 0.4 : 1,
  };

  const colors = TYPE_COLORS[item.type];
  const label = item.type === "activity" && item.name ? item.name : TYPE_LABELS[item.type];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`inline-flex items-center gap-1.5 rounded-full pl-3 pr-1 py-1 ${colors.bg} ${colors.text} text-xs font-semibold shadow-sm`}
    >
      <span
        className="cursor-grab active:cursor-grabbing select-none touch-none max-w-[110px] truncate"
        {...attributes}
        {...listeners}
      >
        {label}
      </span>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={`Remove ${label}`}
        className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25 hover:bg-white/40 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-3 w-3">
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
    <div className={`inline-flex items-center rounded-full px-3 py-1 ${colors.bg} ${colors.text} text-xs font-semibold shadow-lg ring-2 ring-white/40`}>
      <span className="truncate max-w-[140px]">{label}</span>
    </div>
  );
}
