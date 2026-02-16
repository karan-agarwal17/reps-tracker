import { z } from "zod";
import { uuidSchema, dateSchema, timestampSchema } from "./common";

// Activity row schema (matches DB)
export const activitySchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  activity_date: dateSchema,
  activity_type: z.string().min(1).max(100),
  activity_type_id: uuidSchema.nullable(),
  duration_minutes: z.number().int().min(0).nullable(),
  subtype: z.string().max(100).nullable(),
  distance_miles: z.number().min(0).nullable(),
  holes: z.number().int().min(0).max(36).nullable(),
  notes: z.string().max(500).nullable(),
  created_at: timestampSchema,
});

// Match type for tennis/pickleball
export const matchTypeSchema = z.enum(["singles", "doubles"]).nullable().optional();

// Activity input schemas
export const createActivityInput = z.object({
  activity_date: dateSchema,
  activity_type: z.string().min(1, "Activity type is required").max(100),
  activity_type_id: uuidSchema.nullable().optional(),
  duration_minutes: z.number().int().min(0).nullable().optional(),
  subtype: z.string().max(100).nullable().optional(),
  match_type: matchTypeSchema,
  distance_miles: z.number().min(0).nullable().optional(),
  holes: z.number().int().min(0).max(36).nullable().optional(),
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

export const updateActivityInput = z.object({
  activity_date: dateSchema.optional(),
  activity_type: z.string().min(1).max(100).optional(),
  activity_type_id: uuidSchema.nullable().optional(),
  duration_minutes: z.number().int().min(0).nullable().optional(),
  subtype: z.string().max(100).nullable().optional(),
  match_type: matchTypeSchema,
  distance_miles: z.number().min(0).nullable().optional(),
  holes: z.number().int().min(0).max(36).nullable().optional(),
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

// Type exports
export type Activity = z.infer<typeof activitySchema>;
export type CreateActivityInput = z.infer<typeof createActivityInput>;
export type UpdateActivityInput = z.infer<typeof updateActivityInput>;

// Activity type row schema (matches DB)
export const activityTypeSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  name: z.string().min(1).max(100),
  icon: z.string().max(10),
  sort_order: z.number().int().min(0),
  created_at: timestampSchema,
});

// Activity type input schemas
export const createActivityTypeInput = z.object({
  name: z.string().min(1, "Activity type name is required").max(100).trim(),
  icon: z.string().max(10).default("🏃"),
  sort_order: z.number().int().min(0).optional(),
});

export const updateActivityTypeInput = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  icon: z.string().max(10).optional(),
  sort_order: z.number().int().min(0).optional(),
});

// Type exports
export type ActivityType = z.infer<typeof activityTypeSchema>;
export type CreateActivityTypeInput = z.infer<typeof createActivityTypeInput>;
export type UpdateActivityTypeInput = z.infer<typeof updateActivityTypeInput>;
