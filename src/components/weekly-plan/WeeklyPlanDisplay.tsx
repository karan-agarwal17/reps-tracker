"use client";

import type { DayPlansArray, DayPlan } from "@/lib/schemas";
import { DAY_NAMES, WEEK_DISPLAY_ORDER } from "@/hooks/useLocalDate";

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
