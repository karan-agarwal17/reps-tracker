"use client";

interface DayPickerProps {
  selectedDays: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
}

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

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
      {DAY_LABELS.map((label, index) => (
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
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  if (!days || days.length === 0) return "No days selected";
  if (days.length === 7) return "Every day";
  return days.map((d) => dayNames[d]).join(" · ");
}
