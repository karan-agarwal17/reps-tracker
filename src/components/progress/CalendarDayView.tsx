"use client";

import type { CalendarDayData } from "@/lib/services";

type Props = {
  selectedDate: string;
  localDate: string;
  calendarData: Record<string, CalendarDayData>;
  userStartDate: string;
  onPrevDay: () => void;
  onNextDay: () => void;
  canGoPrev: boolean;
};

function formatDayDate(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function CalendarDayView({
  selectedDate,
  localDate,
  calendarData,
  onPrevDay,
  onNextDay,
  canGoPrev,
}: Props) {
  const activities = calendarData[selectedDate] || {
    reps: 0,
    gym: false,
    run: { count: 0, miles: 0 },
    activity: 0,
  };
  const hasActivity =
    activities.reps > 0 ||
    activities.gym ||
    activities.run.count > 0 ||
    activities.activity > 0;

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevDay}
          disabled={!canGoPrev}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
            canGoPrev
              ? "text-muted-foreground hover:bg-muted hover:text-foreground"
              : "text-muted-foreground/30 cursor-not-allowed"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <div className="text-center">
          <h2 className="text-lg font-semibold">{formatDayDate(selectedDate)}</h2>
          {selectedDate === localDate && (
            <span className="text-xs text-primary">Today</span>
          )}
        </div>
        <button
          type="button"
          onClick={onNextDay}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {hasActivity ? (
        <div className="space-y-3">
          {activities.reps > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-blue-500/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-blue-500" />
                <span className="font-medium">Reps</span>
              </div>
              <span className="font-bold text-blue-500">{activities.reps.toLocaleString()}</span>
            </div>
          )}
          {activities.gym && (
            <div className="flex items-center justify-between rounded-xl bg-purple-500/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-purple-500" />
                <span className="font-medium">Gym</span>
              </div>
              <span className="font-bold text-purple-500">Completed</span>
            </div>
          )}
          {activities.run.count > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-green-500/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-green-500" />
                <span className="font-medium">Running</span>
              </div>
              <span className="font-bold text-green-500">{activities.run.miles.toFixed(1)} mi</span>
            </div>
          )}
          {activities.activity > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-orange-500/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-orange-500" />
                <span className="font-medium">Activities</span>
              </div>
              <span className="font-bold text-orange-500">{activities.activity}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="py-8 text-center text-muted-foreground">
          <p className="text-sm">No activities logged</p>
        </div>
      )}
    </section>
  );
}
