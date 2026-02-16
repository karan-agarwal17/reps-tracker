import { describe, it, expect } from "vitest";
import { gymSessionSchema, createGymSessionInput, updateGymSessionInput } from "@/lib/schemas/gym";

describe("Gym Session Schemas", () => {
  describe("gymSessionSchema", () => {
    it("should validate a valid gym session", () => {
      const session = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        session_date: "2024-01-15",
        notes: "Great workout!",
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = gymSessionSchema.safeParse(session);
      expect(result.success).toBe(true);
    });

    it("should allow null notes", () => {
      const session = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        session_date: "2024-01-15",
        notes: null,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = gymSessionSchema.safeParse(session);
      expect(result.success).toBe(true);
    });

    it("should reject invalid date format", () => {
      const session = {
        id: "123e4567-e89b-12d3-a456-426614174000",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        session_date: "15-01-2024", // Wrong format
        notes: null,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = gymSessionSchema.safeParse(session);
      expect(result.success).toBe(false);
    });

    it("should reject invalid UUID", () => {
      const session = {
        id: "invalid-uuid",
        user_id: "123e4567-e89b-12d3-a456-426614174001",
        session_date: "2024-01-15",
        notes: null,
        created_at: "2024-01-15T10:30:00.000Z",
      };

      const result = gymSessionSchema.safeParse(session);
      expect(result.success).toBe(false);
    });
  });

  describe("createGymSessionInput", () => {
    it("should validate valid create input", () => {
      const input = {
        session_date: "2024-01-15",
        notes: "Great workout!",
      };

      const result = createGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should allow undefined notes", () => {
      const input = {
        session_date: "2024-01-15",
      };

      const result = createGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should transform empty string notes to null", () => {
      const input = {
        session_date: "2024-01-15",
        notes: "",
      };

      const result = createGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.notes).toBe(null);
      }
    });

    it("should trim notes", () => {
      const input = {
        session_date: "2024-01-15",
        notes: "  Great workout!  ",
      };

      const result = createGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.notes).toBe("Great workout!");
      }
    });

    it("should reject notes exceeding 500 characters", () => {
      const input = {
        session_date: "2024-01-15",
        notes: "a".repeat(501),
      };

      const result = createGymSessionInput.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe("updateGymSessionInput", () => {
    it("should allow partial updates", () => {
      const input = {
        notes: "Updated notes",
      };

      const result = updateGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
    });

    it("should allow empty update", () => {
      const input = {};

      const result = updateGymSessionInput.safeParse(input);
      expect(result.success).toBe(true);
    });
  });
});
