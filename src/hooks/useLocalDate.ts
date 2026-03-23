"use client";

import { useState, useEffect, useCallback } from "react";

/**
 * Returns the current local date string (YYYY-MM-DD) and automatically
 * refreshes shortly after local midnight so the UI updates without manual reload.
 */
export function useLocalDate() {
  const getLocalDateString = useCallback(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const [localDate, setLocalDate] = useState(getLocalDateString);

  useEffect(() => {
    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1 // 1 second after midnight
      );
      const msUntilMidnight = tomorrow.getTime() - now.getTime();

      return setTimeout(() => {
        setLocalDate(getLocalDateString());
        // Schedule the next midnight refresh
        const timeoutId = scheduleMidnightRefresh();
        return () => clearTimeout(timeoutId);
      }, msUntilMidnight);
    };

    const timeoutId = scheduleMidnightRefresh();
    return () => clearTimeout(timeoutId);
  }, [getLocalDateString]);

  return localDate;
}

/**
 * Calculate days remaining in the year from a given date (inclusive of today).
 * Dec 31 at any time = 1 day remaining (today counts as a day you can work out).
 */
export function getDaysLeftInYear(dateString: string): number {
  const [year, month, day] = dateString.split("-").map(Number);
  const today = new Date(year, month - 1, day);
  const endOfYear = new Date(year, 11, 31);

  const diffTime = endOfYear.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Add 1 because today counts as a day you can work out
  return diffDays + 1;
}

/**
 * Get the previous day in YYYY-MM-DD format.
 */
export function getPreviousDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Get the next day in YYYY-MM-DD format.
 */
export function getNextDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Canonical day names indexed Sun=0 through Sat=6 (matches Date.getDay()).
 * All week plan arrays (DayPlansArray) use this same index convention.
 */
export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * Display order for weekly plan strips/editors: Mon(1)→Sun(0).
 * Maps display position to DayPlansArray index.
 * Use this when rendering the week in Monday-start order.
 */
export const WEEK_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/**
 * Day name headers in Monday-first display order.
 * Use this for calendar/week headers instead of DAY_NAMES directly.
 */
export const DAY_NAMES_MON_START = WEEK_DISPLAY_ORDER.map((i) => DAY_NAMES[i]);

/**
 * Get the day of week (Sun=0, Sat=6) from a YYYY-MM-DD date string.
 * Matches the index convention used by DayPlansArray.
 */
export function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

/**
 * Get the start of the current week (Monday) in YYYY-MM-DD format.
 */
export function getWeekStartDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay();
  // Adjust so Monday = 0, Sunday = 6
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  date.setDate(date.getDate() - daysToSubtract);

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
