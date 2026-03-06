"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import { useHeatmapData, type HeatmapDayData } from "@/hooks/data/useHeatmapData";

interface HeatmapCalendarProps {
  endDate: string; // YYYY-MM-DD
}

const CELL_SIZE = 11;
const GAP = 2;
const TOTAL = CELL_SIZE + GAP;
const WEEKS = 52;
const DAYS = 7;
const LABEL_WIDTH = 28;
const HEADER_HEIGHT = 16;

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

// Light mode colors
const LEVEL_COLORS_LIGHT = ["#e5e7eb", "#dcfce7", "#86efac", "#22c55e", "#166534"];
// Dark mode colors
const LEVEL_COLORS_DARK = ["#1f2937", "#064e3b", "#047857", "#059669", "#10b981"];

function getLevel(day: HeatmapDayData | undefined): number {
  if (!day) return 0;
  let score = 0;
  if (day.reps > 0) score++;
  if (day.gym) score++;
  if (day.miles > 0) score++;
  if (day.activities > 0) score++;
  return Math.min(score, 4);
}

function getDatesGrid(endDate: string): string[][] {
  const [y, m, d] = endDate.split("-").map(Number);
  const end = new Date(y, m - 1, d);

  // Go back to start of that week (Monday)
  const endDay = end.getDay();
  const endOffset = endDay === 0 ? 6 : endDay - 1; // Monday = 0

  // Start date is 52 weeks before the end week's Monday
  const startMs = end.getTime() - (WEEKS * 7 - 1 + endOffset) * 86400000;
  const start = new Date(startMs);

  const grid: string[][] = [];
  const current = new Date(start);

  for (let week = 0; week < WEEKS; week++) {
    const col: string[] = [];
    for (let day = 0; day < DAYS; day++) {
      const dateStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(current.getDate()).padStart(2, "0")}`;
      col.push(dateStr);
      current.setDate(current.getDate() + 1);
    }
    grid.push(col);
  }

  return grid;
}

export default function HeatmapCalendar({ endDate }: HeatmapCalendarProps) {
  const { data, isLoading } = useHeatmapData(endDate);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedDay, setSelectedDay] = useState<{ date: string; data: HeatmapDayData | undefined; x: number; y: number } | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const grid = useMemo(() => getDatesGrid(endDate), [endDate]);

  // Auto-scroll to end (current week)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [grid]);

  const colors = isDark ? LEVEL_COLORS_DARK : LEVEL_COLORS_LIGHT;

  // Calculate month labels positions
  const monthLabels = useMemo(() => {
    const labels: { label: string; x: number }[] = [];
    let lastMonth = -1;
    for (let w = 0; w < grid.length; w++) {
      const dateStr = grid[w][0];
      const month = parseInt(dateStr.split("-")[1]) - 1;
      if (month !== lastMonth) {
        labels.push({ label: MONTH_LABELS[month], x: LABEL_WIDTH + w * TOTAL });
        lastMonth = month;
      }
    }
    return labels;
  }, [grid]);

  const svgWidth = LABEL_WIDTH + WEEKS * TOTAL;
  const svgHeight = HEADER_HEIGHT + DAYS * TOTAL;

  if (isLoading) {
    return (
      <div className="h-[120px] rounded-xl bg-muted skeleton-shimmer" />
    );
  }

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        className="overflow-x-auto scrollbar-hide"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <svg width={svgWidth} height={svgHeight} className="block">
          {/* Month labels */}
          {monthLabels.map((m, i) => (
            <text
              key={i}
              x={m.x}
              y={10}
              className="fill-muted-foreground"
              fontSize={9}
              fontFamily="system-ui"
            >
              {m.label}
            </text>
          ))}

          {/* Day labels */}
          {DAY_LABELS.map((label, i) => (
            label ? (
              <text
                key={i}
                x={0}
                y={HEADER_HEIGHT + i * TOTAL + CELL_SIZE - 1}
                className="fill-muted-foreground"
                fontSize={9}
                fontFamily="system-ui"
              >
                {label}
              </text>
            ) : null
          ))}

          {/* Cells */}
          {grid.map((week, w) =>
            week.map((dateStr, d) => {
              const level = getLevel(data[dateStr]);
              const [, , dayNum] = dateStr.split("-").map(Number);
              const today = endDate;
              const isFuture = dateStr > today;

              return (
                <rect
                  key={dateStr}
                  x={LABEL_WIDTH + w * TOTAL}
                  y={HEADER_HEIGHT + d * TOTAL}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  rx={2}
                  fill={isFuture ? "transparent" : colors[level]}
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  stroke={selectedDay?.date === dateStr ? (isDark ? "#ededed" : "#171717") : "none"}
                  strokeWidth={1}
                  onClick={(e) => {
                    if (isFuture) return;
                    const rect = (e.target as SVGRectElement).getBoundingClientRect();
                    setSelectedDay(
                      selectedDay?.date === dateStr
                        ? null
                        : { date: dateStr, data: data[dateStr], x: rect.left, y: rect.top }
                    );
                  }}
                />
              );
            })
          )}
        </svg>
      </div>

      {/* Popover */}
      {selectedDay && (
        <div
          className="absolute z-10 rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg"
          style={{ top: -8, right: 0 }}
        >
          <p className="font-medium text-foreground mb-1">
            {new Date(selectedDay.date + "T12:00:00").toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </p>
          <div className="space-y-0.5 text-muted-foreground">
            <p>{selectedDay.data?.reps ?? 0} reps</p>
            <p>{selectedDay.data?.gym ? "Gym" : "No gym"}</p>
            <p>{(selectedDay.data?.miles ?? 0).toFixed(1)} miles</p>
            <p>{selectedDay.data?.activities ?? 0} activities</p>
          </div>
          <button
            type="button"
            className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent"
            onClick={() => setSelectedDay(null)}
          >
            x
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
        <span>Less</span>
        {colors.map((color, i) => (
          <span
            key={i}
            className="inline-block h-[10px] w-[10px] rounded-[2px]"
            style={{ backgroundColor: color }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
