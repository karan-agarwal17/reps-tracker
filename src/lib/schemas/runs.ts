import { z } from "zod";
import { uuidSchema, dateSchema, timestampSchema } from "./common";

// Run type enum
export const runTypeSchema = z.enum(["indoor", "outdoor"]);
export type RunType = z.infer<typeof runTypeSchema>;

// Run row schema (matches DB)
export const runSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  run_date: dateSchema,
  run_type: runTypeSchema,
  distance_miles: z.number().min(0),
  notes: z.string().max(500).nullable(),
  created_at: timestampSchema,
});

// Run input schemas
export const createRunInput = z.object({
  run_date: dateSchema,
  run_type: runTypeSchema,
  distance_miles: z.number().min(0, "Distance cannot be negative").max(100, "Distance too large"),
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

export const updateRunInput = z.object({
  run_date: dateSchema.optional(),
  run_type: runTypeSchema.optional(),
  distance_miles: z.number().min(0).max(100).optional(),
  notes: z.string().max(500).trim().nullable().optional().transform(v => v || null),
});

// Type exports
export type Run = z.infer<typeof runSchema>;
export type CreateRunInput = z.infer<typeof createRunInput>;
export type UpdateRunInput = z.infer<typeof updateRunInput>;
