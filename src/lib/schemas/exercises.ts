import { z } from "zod";
import { uuidSchema, dateSchema, timestampSchema } from "./common";

// Exercise row schema (matches DB)
export const exerciseSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  name: z.string().min(1).max(100),
  created_at: timestampSchema,
});

// Exercise input schemas
export const createExerciseInput = z.object({
  name: z.string().trim().min(1, "Exercise name is required").max(100, "Exercise name too long"),
});

export const updateExerciseInput = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});

// Type exports
export type Exercise = z.infer<typeof exerciseSchema>;
export type CreateExerciseInput = z.infer<typeof createExerciseInput>;
export type UpdateExerciseInput = z.infer<typeof updateExerciseInput>;

// Daily totals row schema (matches DB)
export const dailyTotalSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  exercise_id: uuidSchema,
  log_date: dateSchema,
  reps: z.number().int().min(0),
  created_at: timestampSchema,
});

// Daily totals input schemas
export const upsertDailyTotalInput = z.object({
  exercise_id: uuidSchema,
  log_date: dateSchema,
  reps: z.number().int().min(0, "Reps cannot be negative"),
});

export const updateDailyTotalInput = z.object({
  reps: z.number().int().min(0).optional(),
});

// Type exports
export type DailyTotal = z.infer<typeof dailyTotalSchema>;
export type UpsertDailyTotalInput = z.infer<typeof upsertDailyTotalInput>;
export type UpdateDailyTotalInput = z.infer<typeof updateDailyTotalInput>;
