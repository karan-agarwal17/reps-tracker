import { describe, it, expect } from "vitest";
import {
  exerciseSchema,
  createExerciseInput,
  dailyTotalSchema,
  upsertDailyTotalInput,
} from "@/lib/schemas/exercises";

describe("Exercise Schemas", () => {
  describe("exerciseSchema", () => {
    it("should validate a valid exercise", () => {
      const exercise = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        name: "Push-ups",
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = exerciseSchema.safeParse(exercise);
      expect(result.success).toBe(true);
    });

    it("should reject empty name", () => {
      const exercise = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        name: "",
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = exerciseSchema.safeParse(exercise);
      expect(result.success).toBe(false);
    });

    it("should reject name exceeding 100 characters", () => {
      const exercise = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        name: "a".repeat(101),
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = exerciseSchema.safeParse(exercise);
      expect(result.success).toBe(false);
    });
  });

  describe("createExerciseInput", () => {
    it("should validate valid create input", () => {
      const input = {
        name: "Push-ups",
      };

      const result = createExerciseInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should trim name", () => {
      const input = {
        name: "  Push-ups  ",
      };

      const result = createExerciseInput.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("Push-ups");
      }
    });

    it("should reject empty name", () => {
      const input = {
        name: "",
      };

      const result = createExerciseInput.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should reject whitespace-only name", () => {
      const input = {
        name: "   ",
      };

      const result = createExerciseInput.safeParse(input);
      expect(result.success).toBe(false);
    });
  });
});

describe("Daily Totals Schemas", () => {
  describe("dailyTotalSchema", () => {
    it("should validate a valid daily total", () => {
      const total = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        exercise_id: "123e4567-e89b-12d3-a456-426614174002",
        log_date: "2024-01-15",
        reps: 100,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = dailyTotalSchema.safeParse(total);
      expect(result.success).toBe(true);
    });

    it("should reject negative reps", () => {
      const total = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        exercise_id: "123e4567-e89b-12d3-a456-426614174002",
        log_date: "2024-01-15",
        reps: -1,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = dailyTotalSchema.safeParse(total);
      expect(result.success).toBe(false);
    });

    it("should allow zero reps", () => {
      const total = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        exercise_id: "123e4567-e89b-12d3-a456-426614174002",
        log_date: "2024-01-15",
        reps: 0,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = dailyTotalSchema.safeParse(total);
      expect(result.success).toBe(true);
    });
  });

  describe("upsertDailyTotalInput", () => {
    it("should validate valid upsert input", () => {
      const input = {
        exercise_id: "123e4567-e89b-12d3-a456-426614174000",
        log_date: "2024-01-15",
        reps: 50,
      };

      const result = upsertDailyTotalInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should reject negative reps", () => {
      const input = {
        exercise_id: "123e4567-e89b-12d3-a456-426614174000",
        log_date: "2024-01-15",
        reps: -10,
      };

      const result = upsertDailyTotalInput.safeParse(input);
      expect(result.success).toBe(false);
    });

    it("should reject invalid exercise_id", () => {
      const input = {
        exercise_id: "invalid",
        log_date: "2024-01-15",
        reps: 50,
      };

      const result = upsertDailyTotalInput.safeParse(input);
      expect(result.success).toBe(false);
    });
  });
});
