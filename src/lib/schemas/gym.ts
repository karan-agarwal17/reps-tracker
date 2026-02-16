import { z } from "zod";
import { uuidSchema, dateSchema, timestampSchema, notesSchema } from "./common";

// Gym session row schema (matches DB)
export const gymSessionSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  session_date: dateSchema,
  notes: z.string().max(500).nullable(),
  created_at: timestampSchema,
});

// Gym session input schemas
export const createGymSessionInput = z.object({
  session_date: dateSchema,
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

export const updateGymSessionInput = z.object({
  session_date: dateSchema.optional(),
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

// Type exports
export type GymSession = z.infer<typeof gymSessionSchema>;
export type CreateGymSessionInput = z.infer<typeof createGymSessionInput>;
export type UpdateGymSessionInput = z.infer<typeof updateGymSessionInput>;
