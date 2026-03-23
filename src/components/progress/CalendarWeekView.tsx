"use client";

import type { CalendarDayData } from "@/lib/services";
import { DAY_NAMES_MON_START } from "@/hooks/useLocalDate";

type Props = {
  selectedDate: string;
  localDate: string;
  calendarData: Record<string, CalendarDayData>;
  onSelectDate: (date: string) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  canGoPrev: boolean;
};

function getWeekDates(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const dayOfWeek = date.getDay();
  // Start week on Monday: Sunday (0) is 6 days after Monday
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const weekStart = new Date(date);
  weekStart.setDate(date.getDate() - daysFromMonday);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + i);
    dates.push(
      `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`
    );
  }
  return dates;
}

function formatWeekRange(dateStr: string) {
  const weekDates = getWeekDates(dateStr);
  const [sy, sm, sd] = weekDates[0].split("-").map(Number);
  const [ey, em, ed] = weekDates[6].split("-").map(Number);
  const startDate = new Date(sy, sm - 1, sd);
  const endDate = new Date(ey, em - 1, ed);
  if (startDate.getMonth() === endDate.getMonth()) {
    return `${startDate.toLocaleDateString("en-US", { month: "short" })} ${sd} - ${ed}, ${startDate.getFullYear()}`;
  }
  return `${startDate.toLocaleDateString("en-US", { month: "short" })} ${sd} - ${endDate.toLocaleDateString("en-US", { month: "short" })} ${ed}, ${endDate.getFullYear()}`;
}

function formatSelectedDate(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export function CalendarWeekView({
  selectedDate,
  localDate,
  calendarData,
  onSelectDate,
  onPrevWeek,
  onNextWeek,
  canGoPrev,
}: Props) {
  const weekDates = getWeekDates(selectedDate);
  const weekStats = weekDates.reduce(
    (acc, dateStr) => {
      const activities = calendarData[dateStr];
      if (activities) {
        acc.reps += activities.reps;
        if (activities.gym) acc.gymDays++;
        acc.miles += activities.run.miles;
        acc.activities += activities.activity;
      }
      return acc;
    },
    { reps: 0, gymDays: 0, miles: 0, activities: 0 }
  );

  const selectedActivities = calendarData[selectedDate] || {
    reps: 0,
    gym: false,
    run: { count: 0, miles: 0 },
    activity: 0,
  };
  const hasSelectedActivity =
    selectedActivities.reps > 0 ||
    selectedActivities.gym ||
    selectedActivities.run.count > 0 ||
    selectedActivities.activity > 0;

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onPrevWeek}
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
          <h2 className="text-lg font-semibold">{formatWeekRange(selectedDate)}</h2>
          <button
            type="button"
            onClick={onNextWeek}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
          {DAY_NAMES_MON_START.map((day) => (
            <div key={day} className="py-1">{day}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weekDates.map((dateStr) => {
            const [, , d] = dateStr.split("-").map(Number);
            const activities = calendarData[dateStr];
            const isToday = dateStr === localDate;
            const isSelected = dateStr === selectedDate;
            const hasActivity = activities && (activities.reps > 0 || activities.gym || activities.run.count > 0 || activities.activity > 0);

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDate(dateStr)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors hover:bg-muted ${
                  isToday
                    ? "bg-primary text-primary-foreground font-bold"
                    : isSelected
                    ? "bg-primary/20 font-semibold"
                    : hasActivity
                    ? "bg-muted/50"
                    : ""
                }`}
              >
                <span>{d}</span>
                {hasActivity && (
                  <div className="absolute bottom-1 flex gap-0.5">
                    {activities.reps > 0 && <div className="h-1 w-1 rounded-full bg-blue-500" />}
                    {activities.gym && <div className="h-1 w-1 rounded-full bg-purple-500" />}
                    {activities.run.count > 0 && <div className="h-1 w-1 rounded-full bg-green-500" />}
                    {activities.activity > 0 && <div className="h-1 w-1 rounded-full bg-orange-500" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Day Details */}
        <div className="mt-4 border-t border-border pt-4">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">
            {formatSelectedDate(selectedDate)}
          </h3>
          {hasSelectedActivity ? (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <p className="text-lg font-bold text-blue-500">{selectedActivities.reps}</p>
                <p className="text-xs text-muted-foreground">Reps</p>
              </div>
              <div className="rounded-lg bg-purple-500/10 p-2">
                <p className="text-lg font-bold text-purple-500">{selectedActivities.gym ? "Yes" : "No"}</p>
                <p className="text-xs text-muted-foreground">Gym</p>
              </div>
              <div className="rounded-lg bg-green-500/10 p-2">
                <p className="text-lg font-bold text-green-500">{selectedActivities.run.miles.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground">Miles</p>
              </div>
              <div className="rounded-lg bg-orange-500/10 p-2">
                <p className="text-lg font-bold text-orange-500">{selectedActivities.activity}</p>
                <p className="text-xs text-muted-foreground">Activities</p>
              </div>
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground">No activities logged</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs">
          {[
            { color: "bg-blue-500", label: "Reps" },
            { color: "bg-purple-500", label: "Gym" },
            { color: "bg-green-500", label: "Run" },
            { color: "bg-orange-500", label: "Activity" },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1">
              <div className={`h-2 w-2 rounded-full ${color}`} />
              <span className="text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Week Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-blue-500">{weekStats.reps.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Reps</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-purple-500">{weekStats.gymDays}</p>
          <p className="text-xs text-muted-foreground">Gym Days</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-green-500">{weekStats.miles.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">Miles</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold tabular-nums text-orange-500">{weekStats.activities}</p>
          <p className="text-xs text-muted-foreground">Activities</p>
        </div>
      </section>
    </>
  );
}
