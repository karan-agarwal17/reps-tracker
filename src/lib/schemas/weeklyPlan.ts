import { z } from "zod";
import { uuidSchema, dateSchema, timestampSchema } from "./common";

// Plan item type enum (gym, run, or activity)
export const planItemTypeSchema = z.enum(["gym", "run", "activity"]);
export type PlanItemType = z.infer<typeof planItemTypeSchema>;

// Individual plan item schema
export const planItemSchema = z.object({
  id: z.string(), // unique ID for drag-drop tracking
  type: planItemTypeSchema,
  activity_type_id: z.string().optional(), // only for type="activity"
  name: z.string().optional(), // display name for activities
});
export type PlanItem = z.infer<typeof planItemSchema>;

// Day plan is an array of items (can be empty for rest day)
export const dayPlanSchema = z.array(planItemSchema);
export type DayPlan = z.infer<typeof dayPlanSchema>;

// Week plan is exactly 7 day plans (Sun-Sat)
export const weekPlanSchema = z.tuple([
  dayPlanSchema,
  dayPlanSchema,
  dayPlanSchema,
  dayPlanSchema,
  dayPlanSchema,
  dayPlanSchema,
  dayPlanSchema,
]);
export type WeekPlan = z.infer<typeof weekPlanSchema>;

// Also support array form for flexibility
export const dayPlansArraySchema = z.array(dayPlanSchema).length(7);
export type DayPlansArray = z.infer<typeof dayPlansArraySchema>;

// Weekly plan row schema
export const weeklyPlanSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  week_start: dateSchema,
  day_plans: dayPlansArraySchema,
  created_at: timestampSchema,
  updated_at: timestampSchema,
});

// Weekly plan input schemas
export const createWeeklyPlanInput = z.object({
  week_start: dateSchema,
  day_plans: dayPlansArraySchema,
});

export const updateWeeklyPlanInput = z.object({
  day_plans: dayPlansArraySchema.optional(),
});

// Type exports
export type WeeklyPlanRow = z.infer<typeof weeklyPlanSchema>;
export type CreateWeeklyPlanInput = z.infer<typeof createWeeklyPlanInput>;
export type UpdateWeeklyPlanInput = z.infer<typeof updateWeeklyPlanInput>;

// Default template (all rest days - empty arrays)
export const DEFAULT_WEEK_TEMPLATE: DayPlansArray = [
  [], [], [], [], [], [], []
];

// Legacy workout type for backwards compatibility during migration
export const legacyWorkoutTypeSchema = z.enum(["gym", "run", "activity", "double", "rest"]);
export type LegacyWorkoutType = z.infer<typeof legacyWorkoutTypeSchema>;

// Helper to generate unique IDs for plan items
export function generatePlanItemId(): string {
  return crypto.randomUUID();
}

// Helper to create a plan item
export function createPlanItem(
  type: PlanItemType,
  activityTypeId?: string,
  activityName?: string
): PlanItem {
  return {
    id: generatePlanItemId(),
    type,
    ...(activityTypeId && { activity_type_id: activityTypeId }),
    ...(activityName && { name: activityName }),
  };
}

// Helper to convert legacy format to new format
export function convertLegacyDayPlans(legacy: LegacyWorkoutType[]): DayPlansArray {
  return legacy.map((day) => {
    if (day === "rest") return [];
    if (day === "double") {
      return [
        createPlanItem("gym"),
        createPlanItem("run"),
      ];
    }
    return [createPlanItem(day as PlanItemType)];
  }) as DayPlansArray;
}

// Helper to check if a day has a specific type scheduled
export function dayHasType(dayPlan: DayPlan, type: PlanItemType): boolean {
  return dayPlan.some((item) => item.type === type);
}

// Helper to get all items of a specific type from a day
export function getItemsOfType(dayPlan: DayPlan, type: PlanItemType): PlanItem[] {
  return dayPlan.filter((item) => item.type === type);
}

// Helper to count items of a type across the week
export function countTypeInWeek(weekPlan: DayPlansArray, type: PlanItemType): number {
  return weekPlan.reduce((count, day) => count + getItemsOfType(day, type).length, 0);
}
