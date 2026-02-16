import { describe, it, expect } from "vitest";
import { fitnessGoalsService } from "@/lib/services/fitnessGoalsService";

describe("FitnessGoalsService", () => {
  describe("getEffectiveScheduledDays", () => {
    it("should return base scheduled days when no reschedules", () => {
      const baseScheduledDays = [1, 3, 5]; // Mon, Wed, Fri
      const reschedules: { original_day: number; new_day: number }[] = [];

      const result = fitnessGoalsService.getEffectiveScheduledDays(
        baseScheduledDays,
        reschedules
      );

      expect(result).toEqual([1, 3, 5]);
    });

    it("should apply a single reschedule", () => {
      const baseScheduledDays = [1, 3, 5]; // Mon, Wed, Fri
      const reschedules = [{ original_day: 1, new_day: 2 }]; // Mon -> Tue

      const result = fitnessGoalsService.getEffectiveScheduledDays(
        baseScheduledDays,
        reschedules
      );

      expect(result).toEqual([2, 3, 5]); // Tue, Wed, Fri (sorted)
    });

    it("should apply multiple reschedules", () => {
      const baseScheduledDays = [1, 3, 5]; // Mon, Wed, Fri
      const reschedules = [
        { original_day: 1, new_day: 0 }, // Mon -> Sun
        { original_day: 5, new_day: 6 }, // Fri -> Sat
      ];

      const result = fitnessGoalsService.getEffectiveScheduledDays(
        baseScheduledDays,
        reschedules
      );

      expect(result).toEqual([0, 3, 6]); // Sun, Wed, Sat (sorted)
    });

    it("should handle reschedule to already scheduled day", () => {
      const baseScheduledDays = [1, 3, 5]; // Mon, Wed, Fri
      const reschedules = [{ original_day: 1, new_day: 3 }]; // Mon -> Wed (already scheduled)

      const result = fitnessGoalsService.getEffectiveScheduledDays(
        baseScheduledDays,
        reschedules
      );

      expect(result).toEqual([3, 5]); // Wed, Fri (Mon removed, Wed deduplicated)
    });

    it("should handle empty base scheduled days", () => {
      const baseScheduledDays: number[] = [];
      const reschedules: { original_day: number; new_day: number }[] = [];

      const result = fitnessGoalsService.getEffectiveScheduledDays(
        baseScheduledDays,
        reschedules
      );

      expect(result).toEqual([]);
    });
  });

  describe("isDayScheduled", () => {
    it("should return true for a scheduled day", () => {
      const dayOfWeek = 1; // Monday
      const baseScheduledDays = [1, 3, 5];
      const reschedules: { original_day: number; new_day: number }[] = [];

      const result = fitnessGoalsService.isDayScheduled(
        dayOfWeek,
        baseScheduledDays,
        reschedules
      );

      expect(result).toBe(true);
    });

    it("should return false for a non-scheduled day", () => {
      const dayOfWeek = 2; // Tuesday
      const baseScheduledDays = [1, 3, 5];
      const reschedules: { original_day: number; new_day: number }[] = [];

      const result = fitnessGoalsService.isDayScheduled(
        dayOfWeek,
        baseScheduledDays,
        reschedules
      );

      expect(result).toBe(false);
    });

    it("should return false for originally scheduled day that was rescheduled", () => {
      const dayOfWeek = 1; // Monday
      const baseScheduledDays = [1, 3, 5];
      const reschedules = [{ original_day: 1, new_day: 2 }]; // Mon -> Tue

      const result = fitnessGoalsService.isDayScheduled(
        dayOfWeek,
        baseScheduledDays,
        reschedules
      );

      expect(result).toBe(false);
    });

    it("should return true for rescheduled day", () => {
      const dayOfWeek = 2; // Tuesday
      const baseScheduledDays = [1, 3, 5];
      const reschedules = [{ original_day: 1, new_day: 2 }]; // Mon -> Tue

      const result = fitnessGoalsService.isDayScheduled(
        dayOfWeek,
        baseScheduledDays,
        reschedules
      );

      expect(result).toBe(true);
    });
  });
});
