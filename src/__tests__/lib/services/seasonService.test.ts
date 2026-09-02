import { describe, it, expect } from "vitest";
import {
  suggestSeasonName,
  getMondayWeekStart,
  getSeasonDayNumber,
  daysLeftInWeek,
  calculateWeeklyDailyGoal,
  normalizeSeasonInfo,
} from "@/lib/services/seasonService";

describe("suggestSeasonName", () => {
  it("maps months to seasons", () => {
    expect(suggestSeasonName(new Date(2026, 8, 15))).toBe("Fall 2026"); // Sep
    expect(suggestSeasonName(new Date(2026, 5, 15))).toBe("Summer 2026"); // Jun
    expect(suggestSeasonName(new Date(2026, 2, 15))).toBe("Spring 2026"); // Mar
    expect(suggestSeasonName(new Date(2026, 0, 15))).toBe("Winter 2026"); // Jan
    expect(suggestSeasonName(new Date(2026, 11, 15))).toBe("Winter 2026"); // Dec
  });
});

describe("getMondayWeekStart", () => {
  it("returns the same date on Monday", () => {
    expect(getMondayWeekStart("2026-08-31")).toBe("2026-08-31"); // Monday
  });

  it("rolls back to Monday mid-week", () => {
    expect(getMondayWeekStart("2026-09-02")).toBe("2026-08-31"); // Wednesday
  });

  it("rolls back 6 days on Sunday", () => {
    expect(getMondayWeekStart("2026-09-06")).toBe("2026-08-31"); // Sunday
  });
});

describe("getSeasonDayNumber", () => {
  it("counts the start day as Day 1", () => {
    expect(getSeasonDayNumber("2026-09-01", "2026-09-01")).toBe(1);
  });

  it("counts inclusive days", () => {
    expect(getSeasonDayNumber("2026-09-01", "2026-09-14")).toBe(14);
  });

  it("handles month boundaries", () => {
    expect(getSeasonDayNumber("2026-08-25", "2026-09-01")).toBe(8);
  });

  it("clamps to 1 when today precedes start", () => {
    expect(getSeasonDayNumber("2026-09-14", "2026-09-01")).toBe(1);
  });
});

describe("daysLeftInWeek", () => {
  it("gives 7 on Monday and 1 on Sunday", () => {
    expect(daysLeftInWeek("2026-08-31")).toBe(7); // Monday
    expect(daysLeftInWeek("2026-09-06")).toBe(1); // Sunday
  });

  it("gives 3 on Friday", () => {
    expect(daysLeftInWeek("2026-09-04")).toBe(3); // Friday: Fri + Sat + Sun
  });
});

describe("calculateWeeklyDailyGoal", () => {
  it("divides remaining reps across days left", () => {
    expect(calculateWeeklyDailyGoal(300, 100, 4)).toBe(50);
  });

  it("rounds up", () => {
    expect(calculateWeeklyDailyGoal(100, 10, 3)).toBe(30);
  });

  it("returns 0 when target already met", () => {
    expect(calculateWeeklyDailyGoal(100, 120, 3)).toBe(0);
  });
});

describe("normalizeSeasonInfo", () => {
  it("falls back to implicit Jan 1 season 1", () => {
    const info = normalizeSeasonInfo(null, 2026);
    expect(info).toEqual({
      seasonNumber: 1,
      seasonName: null,
      seasonStartDate: "2026-01-01",
      explicit: false,
    });
  });

  it("uses explicit season fields", () => {
    const info = normalizeSeasonInfo(
      { season_number: 3, season_name: "Fall 2026", season_start_date: "2026-09-01" },
      2026
    );
    expect(info).toEqual({
      seasonNumber: 3,
      seasonName: "Fall 2026",
      seasonStartDate: "2026-09-01",
      explicit: true,
    });
  });
});
