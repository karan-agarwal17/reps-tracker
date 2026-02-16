import { z } from "zod";

// Common validators
export const uuidSchema = z.string().uuid();

export const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must be in YYYY-MM-DD format"
);

export const yearSchema = z.number().int().min(2000).max(2100);

export const timestampSchema = z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/));

export const notesSchema = z.string().max(500).nullable().optional();

// Pagination
export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export type Pagination = z.infer<typeof paginationSchema>;

// Date range
export const dateRangeSchema = z.object({
  start: dateSchema,
  end: dateSchema,
}).refine(
  (data) => data.start <= data.end,
  { message: "Start date must be before or equal to end date" }
);

export type DateRange = z.infer<typeof dateRangeSchema>;

// Filter period
export const filterPeriodSchema = z.enum(["week", "month", "year"]);
export type FilterPeriod = z.infer<typeof filterPeriodSchema>;

// Dashboard period
export const dashboardPeriodSchema = z.enum(["day", "week", "month"]);
export type DashboardPeriod = z.infer<typeof dashboardPeriodSchema>;

// Day of week (0 = Sunday, 6 = Saturday)
export const dayOfWeekSchema = z.number().int().min(0).max(6);
export type DayOfWeek = z.infer<typeof dayOfWeekSchema>;
