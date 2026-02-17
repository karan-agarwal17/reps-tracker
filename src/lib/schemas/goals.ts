import { z } from "zod";
import { uuidSchema, dateSchema, yearSchema, timestampSchema, dayOfWeekSchema } from "./common";
import { dayPlansArraySchema } from "./weeklyPlan";

// Goal type enum
export const goalTypeSchema = z.enum(["gym", "run"]);
export type GoalType = z.infer<typeof goalTypeSchema>;

// Period enum
export const periodSchema = z.enum(["weekly", "monthly", "yearly"]);
export type Period = z.infer<typeof periodSchema>;

// Exercise goal (reps goals) row schema
export const goalSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  exercise_id: uuidSchema,
  year: yearSchema,
  goal_reps: z.number().int().min(1),
  created_at: timestampSchema,
});

// Exercise goal input schemas
export const upsertGoalInput = z.object({
  exercise_id: uuidSchema,
  year: yearSchema,
  goal_reps: z.number().int().min(1, "Goal must be at least 1 rep"),
});

export const updateGoalInput = z.object({
  goal_reps: z.number().int().min(1).optional(),
});

// Type exports
export type Goal = z.infer<typeof goalSchema>;
export type UpsertGoalInput = z.infer<typeof upsertGoalInput>;
export type UpdateGoalInput = z.infer<typeof updateGoalInput>;

// Fitness goal (gym/run) row schema
export const fitnessGoalSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  goal_type: goalTypeSchema,
  period: periodSchema,
  target_days: z.number().int().min(0),
  year: yearSchema,
  scheduled_days: z.array(dayOfWeekSchema).nullable(),
  annual_target: z.number().int().min(0).nullable(),
  days_per_week: z.number().int().min(0).max(7).nullable(),
  weekly_template: dayPlansArraySchema.nullable(),
  created_at: timestampSchema,
  updated_at: timestampSchema,
});

// Fitness goal input schemas
export const upsertFitnessGoalInput = z.object({
  goal_type: goalTypeSchema,
  period: periodSchema,
  target_days: z.number().int().min(0),
  year: yearSchema,
  scheduled_days: z.array(dayOfWeekSchema).nullable().optional(),
  annual_target: z.number().int().min(0).nullable().optional(),
  days_per_week: z.number().int().min(0).max(7).nullable().optional(),
  weekly_template: dayPlansArraySchema.nullable().optional(),
});

export const updateFitnessGoalInput = z.object({
  period: periodSchema.optional(),
  target_days: z.number().int().min(0).optional(),
  scheduled_days: z.array(dayOfWeekSchema).nullable().optional(),
  annual_target: z.number().int().min(0).nullable().optional(),
  days_per_week: z.number().int().min(0).max(7).nullable().optional(),
  weekly_template: dayPlansArraySchema.nullable().optional(),
});

// Type exports
export type FitnessGoal = z.infer<typeof fitnessGoalSchema>;
export type UpsertFitnessGoalInput = z.infer<typeof upsertFitnessGoalInput>;
export type UpdateFitnessGoalInput = z.infer<typeof updateFitnessGoalInput>;

// Weekly reschedule row schema
export const weeklyRescheduleSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  goal_type: goalTypeSchema,
  week_start: dateSchema,
  original_day: dayOfWeekSchema,
  new_day: dayOfWeekSchema,
  created_at: timestampSchema,
});

// Weekly reschedule input schemas
export const createWeeklyRescheduleInput = z.object({
  goal_type: goalTypeSchema,
  week_start: dateSchema,
  original_day: dayOfWeekSchema,
  new_day: dayOfWeekSchema,
});

// Type exports
export type WeeklyReschedule = z.infer<typeof weeklyRescheduleSchema>;
export type CreateWeeklyRescheduleInput = z.infer<typeof createWeeklyRescheduleInput>;
