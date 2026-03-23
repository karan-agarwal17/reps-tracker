import { z } from "zod";
import { uuidSchema, timestampSchema } from "./common";

// User profile row schema (matches DB)
export const userProfileSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  onboarding_completed: z.boolean(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  created_at: timestampSchema,
  updated_at: timestampSchema,
});

// User profile input schemas
export const createUserProfileInput = z.object({
  onboarding_completed: z.boolean().default(false),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
});

export const updateUserProfileInput = z.object({
  onboarding_completed: z.boolean().optional(),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
});

// Type exports
export type UserProfile = z.infer<typeof userProfileSchema>;
export type CreateUserProfileInput = z.infer<typeof createUserProfileInput>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileInput>;
