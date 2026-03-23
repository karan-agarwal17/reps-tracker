"use client";

import type { FilterPeriod, SortBy } from "../_lib/useActivityCrud";
import { formatDuration } from "@/lib/format";

const FILTER_LABELS: Record<FilterPeriod, string> = {
  week: "Week",
  month: "Month",
  year: "Year",
};

interface ActivityFiltersProps {
  filter: FilterPeriod;
  onFilterChange: (f: FilterPeriod) => void;
  sortBy: SortBy;
  onSortChange: (s: SortBy) => void;
  categoryFilter: string;
  onCategoryChange: (c: string) => void;
  availableCategories: string[];
  activityCount: number;
  totalMinutes: number;
}

export function ActivityFilters({
  filter,
  onFilterChange,
  sortBy,
  onSortChange,
  categoryFilter,
  onCategoryChange,
  availableCategories,
  activityCount,
  totalMinutes,
}: ActivityFiltersProps) {
  return (
    <>
      {/* Filter tabs */}
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        {(Object.keys(FILTER_LABELS) as FilterPeriod[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onFilterChange(key)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              filter === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {FILTER_LABELS[key]}
          </button>
        ))}
      </div>

      {/* Sort and Category Filter */}
      <div className="flex gap-3">
        <div className="flex-1">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortBy)}
            className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="date">Sort: Date</option>
            <option value="recently_added">Sort: Recently Added</option>
          </select>
        </div>
        <div className="flex-1">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">
          {filter === "week" ? "This week" : filter === "month" ? "This month" : "This year"}
        </span>
        <div className="text-right">
          <span className="text-lg font-bold text-orange-500">{activityCount} activit{activityCount !== 1 ? "ies" : "y"}</span>
          {totalMinutes > 0 && (
            <span className="ml-2 text-sm text-muted-foreground">({formatDuration(totalMinutes)})</span>
          )}
        </div>
      </div>
    </>
  );
}
