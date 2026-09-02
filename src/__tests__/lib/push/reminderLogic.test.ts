import { describe, it, expect } from "vitest";
import {
  buildReminderMessage,
  computeRepStreak,
  getLocalDateInTimezone,
  getUtcCronExpression,
  sumDailyTargets,
  sumWeeklyPaceTargets,
} from "@/lib/push/reminderLogic";

describe("getLocalDateInTimezone", () => {
  it("formats the date in UTC", () => {
    const now = new Date("2026-08-31T12:00:00Z");
    expect(getLocalDateInTimezone("UTC", now)).toBe("2026-08-31");
  });

  it("rolls over to the next day in timezones ahead of UTC", () => {
    // 2026-08-31 20:00 UTC = 2026-09-01 01:30 IST
    const now = new Date("2026-08-31T20:00:00Z");
    expect(getLocalDateInTimezone("Asia/Kolkata", now)).toBe("2026-09-01");
  });

  it("rolls back to the previous day in timezones behind UTC", () => {
    // 2026-08-31 02:00 UTC = 2026-08-30 19:00 in Los Angeles
    const now = new Date("2026-08-31T02:00:00Z");
    expect(getLocalDateInTimezone("America/Los_Angeles", now)).toBe("2026-08-30");
  });
});

describe("computeRepStreak", () => {
  it("counts today when reps were logged today", () => {
    const reps = { "2026-08-31": 10, "2026-08-30": 5, "2026-08-29": 3 };
    expect(computeRepStreak(reps, "2026-08-31")).toBe(3);
  });

  it("falls back to yesterday when nothing logged today", () => {
    const reps = { "2026-08-30": 5, "2026-08-29": 3 };
    expect(computeRepStreak(reps, "2026-08-31")).toBe(2);
  });

  it("breaks at a gap", () => {
    const reps = { "2026-08-31": 10, "2026-08-29": 3 };
    expect(computeRepStreak(reps, "2026-08-31")).toBe(1);
  });

  it("returns 0 with no history", () => {
    expect(computeRepStreak({}, "2026-08-31")).toBe(0);
  });

  it("handles month boundaries", () => {
    const reps = { "2026-08-01": 5, "2026-07-31": 5, "2026-07-30": 5 };
    expect(computeRepStreak(reps, "2026-08-01")).toBe(3);
  });

  it("ignores zero-rep days", () => {
    const reps = { "2026-08-31": 10, "2026-08-30": 0, "2026-08-29": 3 };
    expect(computeRepStreak(reps, "2026-08-31")).toBe(1);
  });
});

describe("sumDailyTargets", () => {
  it("sums per-exercise daily pace across goals", () => {
    const goals = [
      { exercise_id: "a", goal_reps: 365 },
      { exercise_id: "b", goal_reps: 100 },
    ];
    const yearTotals = new Map([
      ["a", 200],
      ["b", 100],
    ]);
    // a: ceil(165 / 100) = 2, b: ceil(0 / 100) = 0
    expect(sumDailyTargets(goals, yearTotals, 100)).toBe(2);
  });

  it("returns 0 when no days remain", () => {
    const goals = [{ exercise_id: "a", goal_reps: 100 }];
    expect(sumDailyTargets(goals, new Map(), 0)).toBe(0);
  });

  it("treats missing year totals as zero", () => {
    const goals = [{ exercise_id: "a", goal_reps: 10 }];
    expect(sumDailyTargets(goals, new Map(), 5)).toBe(2);
  });
});

describe("getUtcCronExpression", () => {
  it("converts IST evening time to UTC cron", () => {
    // 19:00 IST = 13:30 UTC
    const now = new Date("2026-08-31T12:00:00Z");
    expect(getUtcCronExpression(19, 0, "Asia/Kolkata", now)).toBe("30 13 * * *");
  });

  it("is identity for UTC", () => {
    const now = new Date("2026-08-31T12:00:00Z");
    expect(getUtcCronExpression(9, 30, "UTC", now)).toBe("30 9 * * *");
  });

  it("accounts for US daylight saving time (PDT in August)", () => {
    // 07:00 PDT (UTC-7) = 14:00 UTC
    const now = new Date("2026-08-31T12:00:00Z");
    expect(getUtcCronExpression(7, 0, "America/Los_Angeles", now)).toBe("0 14 * * *");
  });

  it("wraps past midnight for New York winter evenings (EST)", () => {
    // 19:00 EST (UTC-5) = 00:00 UTC next day
    const now = new Date("2026-01-15T12:00:00Z");
    expect(getUtcCronExpression(19, 0, "America/New_York", now)).toBe("0 0 * * *");
  });

  it("wraps past midnight when timezone is behind UTC", () => {
    // 05:00 in New York (EDT, UTC-4) = 09:00 UTC
    const now = new Date("2026-08-31T12:00:00Z");
    expect(getUtcCronExpression(5, 0, "America/New_York", now)).toBe("0 9 * * *");
  });
});

describe("sumWeeklyPaceTargets", () => {
  it("sums weekly pace across exercises with weekly targets", () => {
    const goals = [
      { exercise_id: "a", goal_reps: 1000, weekly_reps: 300 },
      { exercise_id: "b", goal_reps: 500, weekly_reps: 100 },
    ];
    const weekTotals = new Map([
      ["a", 100],
      ["b", 100],
    ]);
    // a: ceil(200 / 4) = 50, b: ceil(0 / 4) = 0
    expect(sumWeeklyPaceTargets(goals, weekTotals, 4)).toBe(50);
  });

  it("returns null when no weekly targets exist", () => {
    const goals = [{ exercise_id: "a", goal_reps: 1000, weekly_reps: null }];
    expect(sumWeeklyPaceTargets(goals, new Map(), 4)).toBeNull();
  });

  it("treats missing week totals as zero", () => {
    const goals = [{ exercise_id: "a", goal_reps: 0, weekly_reps: 100 }];
    expect(sumWeeklyPaceTargets(goals, new Map(), 7)).toBe(15);
  });

  it("uses raw remaining when no days remain", () => {
    const goals = [{ exercise_id: "a", goal_reps: 0, weekly_reps: 40 }];
    expect(sumWeeklyPaceTargets(goals, new Map(), 0)).toBe(40);
  });
});

describe("buildReminderMessage", () => {
  it("returns null when today's target is already met", () => {
    expect(
      buildReminderMessage({ todayReps: 100, dailyTarget: 100, streakDays: 3 })
    ).toBeNull();
  });

  it("returns null when past today's target", () => {
    expect(
      buildReminderMessage({ todayReps: 120, dailyTarget: 100, streakDays: 3 })
    ).toBeNull();
  });

  it("prompts with remaining reps when nothing logged", () => {
    const msg = buildReminderMessage({ todayReps: 0, dailyTarget: 50, streakDays: 1 });
    expect(msg).toEqual({
      title: "Time for your reps 💪",
      body: "50 reps to hit today's target.",
    });
  });

  it("includes progress and streak when partially done", () => {
    const msg = buildReminderMessage({ todayReps: 20, dailyTarget: 50, streakDays: 4 });
    expect(msg).toEqual({
      title: "Almost there!",
      body: "20/50 reps today — 30 to go. 4-day streak — keep it alive 🔥",
    });
  });

  it("omits streak suffix for streaks under 2 days", () => {
    const msg = buildReminderMessage({ todayReps: 0, dailyTarget: 50, streakDays: 1 });
    expect(msg?.body).not.toContain("streak");
  });

  it("nudges generically when no goals set and nothing logged", () => {
    const msg = buildReminderMessage({ todayReps: 0, dailyTarget: 0, streakDays: 0 });
    expect(msg).toEqual({
      title: "Don't forget to log 💪",
      body: "Log your reps for today.",
    });
  });

  it("stays quiet when no goals set but reps already logged", () => {
    expect(buildReminderMessage({ todayReps: 15, dailyTarget: 0, streakDays: 2 })).toBeNull();
  });
});
