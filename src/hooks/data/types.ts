// Shared types for data hooks

export type FilterPeriod = "week" | "month" | "year";
export type DashboardPeriod = "day" | "week" | "month";

export interface DateRange {
  start: string;
  end: string;
}

export function getDateRange(localDate: string, filter: FilterPeriod): DateRange {
  const [year, month] = localDate.split("-").map(Number);
  const { getWeekStartDate } = require("@/hooks/useLocalDate");

  switch (filter) {
    case "week":
      return { start: getWeekStartDate(localDate), end: localDate };
    case "month":
      const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
      return { start: monthStart, end: localDate };
    case "year":
      return { start: `${year}-01-01`, end: `${year}-12-31` };
    default:
      return { start: localDate, end: localDate };
  }
}
