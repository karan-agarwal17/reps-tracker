import { describe, it, expect } from "vitest";
import { goalsService } from "@/lib/services/goalsService";

describe("GoalsService", () => {
  describe("calculateDailyGoal", () => {
    it("should calculate daily goal correctly when goal is not met", () => {
      const goalReps = 10000;
      const yearReps = 2000;
      const daysLeft = 100;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      // 8000 remaining / 100 days = 80 per day
      expect(dailyGoal).toBe(80);
    });

    it("should return 0 when goal is already met", () => {
      const goalReps = 10000;
      const yearReps = 10000;
      const daysLeft = 100;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      expect(dailyGoal).toBe(0);
    });

    it("should return 0 when goal is exceeded", () => {
      const goalReps = 10000;
      const yearReps = 12000;
      const daysLeft = 100;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      expect(dailyGoal).toBe(0);
    });

    it("should return remaining reps when no days left", () => {
      const goalReps = 10000;
      const yearReps = 8000;
      const daysLeft = 0;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      expect(dailyGoal).toBe(2000);
    });

    it("should round up to ensure goal is met", () => {
      const goalReps = 10000;
      const yearReps = 0;
      const daysLeft = 365;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      // 10000 / 365 = 27.4 rounded up = 28
      expect(dailyGoal).toBe(28);
    });

    it("should handle edge case of 1 day left", () => {
      const goalReps = 10000;
      const yearReps = 9950;
      const daysLeft = 1;

      const dailyGoal = goalsService.calculateDailyGoal(goalReps, yearReps, daysLeft);

      expect(dailyGoal).toBe(50);
    });
  });
});
