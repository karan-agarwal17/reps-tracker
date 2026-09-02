import { describe, it, expect } from "vitest";
import { computeEarnedBadges, type BadgeStats } from "@/lib/services/badgeService";

const base: BadgeStats = {
  repsStreak: 0,
  seasonTotalReps: 0,
  gapDays: null,
  allWeeklyTargetsMet: null,
  workoutGoalsMet: null,
};

describe("computeEarnedBadges", () => {
  it("awards comeback after 7+ days off", () => {
    expect(computeEarnedBadges({ ...base, gapDays: 7 })).toContain("comeback");
    expect(computeEarnedBadges({ ...base, gapDays: 30 })).toContain("comeback");
  });

  it("does not award comeback for short gaps", () => {
    expect(computeEarnedBadges({ ...base, gapDays: 6 })).not.toContain("comeback");
    expect(computeEarnedBadges({ ...base, gapDays: 0 })).not.toContain("comeback");
  });

  it("does not award comeback on first-ever activity", () => {
    expect(computeEarnedBadges({ ...base, gapDays: null })).not.toContain("comeback");
  });

  it("awards first_100 at 100+ season reps", () => {
    expect(computeEarnedBadges({ ...base, seasonTotalReps: 99 })).not.toContain("first_100");
    expect(computeEarnedBadges({ ...base, seasonTotalReps: 100 })).toContain("first_100");
  });

  it("awards streak_7 at 7+ days", () => {
    expect(computeEarnedBadges({ ...base, repsStreak: 6 })).not.toContain("streak_7");
    expect(computeEarnedBadges({ ...base, repsStreak: 7 })).toContain("streak_7");
  });

  it("awards perfect_week when all weekly targets met and no workout goals", () => {
    expect(
      computeEarnedBadges({ ...base, allWeeklyTargetsMet: true, workoutGoalsMet: null })
    ).toContain("perfect_week");
  });

  it("awards perfect_week when rep targets and workout goals are all met", () => {
    expect(
      computeEarnedBadges({ ...base, allWeeklyTargetsMet: true, workoutGoalsMet: true })
    ).toContain("perfect_week");
  });

  it("denies perfect_week when workout goals are unmet", () => {
    expect(
      computeEarnedBadges({ ...base, allWeeklyTargetsMet: true, workoutGoalsMet: false })
    ).not.toContain("perfect_week");
  });

  it("denies perfect_week without weekly targets", () => {
    expect(
      computeEarnedBadges({ ...base, allWeeklyTargetsMet: null, workoutGoalsMet: null })
    ).not.toContain("perfect_week");
  });

  it("can award multiple badges at once", () => {
    const earned = computeEarnedBadges({
      repsStreak: 10,
      seasonTotalReps: 500,
      gapDays: 14,
      allWeeklyTargetsMet: true,
      workoutGoalsMet: true,
    });
    expect(earned).toEqual(["comeback", "first_100", "streak_7", "perfect_week"]);
  });
});
