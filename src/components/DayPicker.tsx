"use client";

import { DAY_NAMES } from "@/hooks/useLocalDate";

interface DayPickerProps {
  selectedDays: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
}

// Monday-first display order: each entry is [label, dayIndex (Sun=0..Sat=6)]
const DAY_ITEMS = [
  { label: "M", index: 1 },
  { label: "T", index: 2 },
  { label: "W", index: 3 },
  { label: "T", index: 4 },
  { label: "F", index: 5 },
  { label: "S", index: 6 },
  { label: "S", index: 0 },
];

export function DayPicker({ selectedDays, onChange, disabled }: DayPickerProps) {
  const toggleDay = (dayIndex: number) => {
    if (selectedDays.includes(dayIndex)) {
      onChange(selectedDays.filter((d) => d !== dayIndex));
    } else {
      onChange([...selectedDays, dayIndex].sort((a, b) => a - b));
    }
  };

  return (
    <div className="flex justify-between gap-2">
      {DAY_ITEMS.map(({ label, index }) => (
        <button
          key={index}
          type="button"
          onClick={() => toggleDay(index)}
          disabled={disabled}
          className={`h-10 w-10 rounded-full text-sm font-medium transition-all ${
            selectedDays.includes(index)
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-accent"
          } disabled:opacity-50`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// Helper function to format selected days as readable string
export function formatScheduledDays(days: number[] | null): string {
  const dayNames = DAY_NAMES;
  if (!days || days.length === 0) return "No days selected";
  if (days.length === 7) return "Every day";
  // Sort in Monday-first order: Mon(1)..Sat(6), Sun(0)
  const sorted = [...days].sort((a, b) => {
    const aKey = a === 0 ? 7 : a;
    const bKey = b === 0 ? 7 : b;
    return aKey - bKey;
  });
  return sorted.map((d) => dayNames[d]).join(" · ");
}
