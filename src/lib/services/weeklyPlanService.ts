import { weeklyPlansRepository, fitnessGoalsRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type { DayPlansArray, DayPlan, PlanItem, PlanItemType } from "@/lib/schemas";
import { DEFAULT_WEEK_TEMPLATE, dayHasType } from "@/lib/schemas";

// Re-export types for convenience
export type { DayPlansArray, DayPlan, PlanItem, PlanItemType };

class WeeklyPlanServiceClass {
  /**
   * Get the weekly plan for a specific week
   * Returns custom plan if exists, null otherwise
   */
  async getWeekPlan(userId: string, weekStart: string): Promise<Result<{ day_plans: DayPlansArray } | null>> {
    return weeklyPlansRepository.findByWeek(userId, weekStart);
  }

  /**
   * Get the default template from fitness_goals (stored on gym goal record)
   * Returns default rest-only template if none configured
   */
  async getDefaultTemplate(userId: string): Promise<Result<DayPlansArray>> {
    const currentYear = new Date().getFullYear();

    // Try to get template from gym goal first
    const gymGoalResult = await fitnessGoalsRepository.findByTypeAndYear(userId, "gym", currentYear);
    if (gymGoalResult.error) {
      return { data: null, error: gymGoalResult.error };
    }

    const weeklyTemplate = gymGoalResult.data?.weekly_template as DayPlansArray | null;
    if (weeklyTemplate && weeklyTemplate.length === 7) {
      return { data: weeklyTemplate, error: null };
    }

    // Fall back to default rest-only template
    return { data: [...DEFAULT_WEEK_TEMPLATE] as DayPlansArray, error: null };
  }

  /**
   * Get the effective plan for a week - returns custom override if exists, otherwise template
   */
  async getEffectivePlan(userId: string, weekStart: string): Promise<Result<{ plan: DayPlansArray; isCustomized: boolean }>> {
    // Check for custom plan first
    const customPlanResult = await weeklyPlansRepository.findByWeek(userId, weekStart);
    if (customPlanResult.error) {
      return { data: null, error: customPlanResult.error };
    }

    if (customPlanResult.data) {
      return {
        data: {
          plan: customPlanResult.data.day_plans as DayPlansArray,
          isCustomized: true,
        },
        error: null,
      };
    }

    // Fall back to default template
    const templateResult = await this.getDefaultTemplate(userId);
    if (templateResult.error) {
      return { data: null, error: templateResult.error };
    }

    return {
      data: {
        plan: templateResult.data,
        isCustomized: false,
      },
      error: null,
    };
  }

  /**
   * Save a custom week plan (override for a specific week)
   */
  async saveWeekPlan(userId: string, weekStart: string, dayPlans: DayPlansArray): Promise<Result<{ day_plans: DayPlansArray }>> {
    return weeklyPlansRepository.upsert(userId, weekStart, dayPlans);
  }

  /**
   * Delete a custom week plan (revert to template)
   */
  async revertToTemplate(userId: string, weekStart: string): Promise<Result<void>> {
    return weeklyPlansRepository.deleteByWeek(userId, weekStart);
  }

  /**
   * Save the default weekly template (stored on fitness_goals)
   */
  async saveDefaultTemplate(userId: string, template: DayPlansArray): Promise<Result<void>> {
    const currentYear = new Date().getFullYear();

    // Update the gym goal with the template
    // We use gym goal as the storage location for the template
    const gymGoalResult = await fitnessGoalsRepository.findByTypeAndYear(userId, "gym", currentYear);

    if (gymGoalResult.error) {
      return { data: null, error: gymGoalResult.error };
    }

    // Upsert gym goal with template
    const upsertResult = await fitnessGoalsRepository.upsert(userId, {
      goal_type: "gym",
      period: gymGoalResult.data?.period ?? "weekly",
      target_days: gymGoalResult.data?.target_days ?? 0,
      year: currentYear,
      scheduled_days: gymGoalResult.data?.scheduled_days ?? null,
      annual_target: gymGoalResult.data?.annual_target ?? null,
      days_per_week: gymGoalResult.data?.days_per_week ?? null,
      weekly_template: template,
    } as never); // Cast needed because weekly_template is new

    if (upsertResult.error) {
      return { data: null, error: upsertResult.error };
    }

    return { data: undefined, error: null };
  }

  /**
   * Get plans for a date range (for streak calculation)
   */
  async getPlansInRange(userId: string, startDate: string, endDate: string): Promise<Result<Map<string, DayPlansArray>>> {
    return weeklyPlansRepository.getWeekPlansMap(userId, startDate, endDate);
  }

  /**
   * Get the day plan (array of items) for a specific date
   */
  async getDayPlanForDate(userId: string, date: string): Promise<Result<DayPlan>> {
    const weekStart = this.getWeekStartDate(date);
    const effectiveResult = await this.getEffectivePlan(userId, weekStart);

    if (effectiveResult.error) {
      return { data: null, error: effectiveResult.error };
    }

    const dayOfWeek = this.getDayOfWeek(date);
    return { data: effectiveResult.data.plan[dayOfWeek], error: null };
  }

  /**
   * Check if a day has any scheduled workouts (not a rest day)
   */
  isDayScheduled(dayPlan: DayPlan): boolean {
    return dayPlan.length > 0;
  }

  /**
   * Check if a day has a specific type scheduled
   */
  dayHasType(dayPlan: DayPlan, type: PlanItemType): boolean {
    return dayHasType(dayPlan, type);
  }

  /**
   * Get the week start date (Sunday) for a given date
   */
  getWeekStartDate(dateStr: string): string {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    // Week starts on MONDAY (consistent with useLocalDate.ts)
    const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    date.setDate(date.getDate() - daysToSubtract);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  /**
   * Get day of week (0=Sunday) for a date string
   */
  getDayOfWeek(dateStr: string): number {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).getDay();
  }
}

export const weeklyPlanService = new WeeklyPlanServiceClass();
