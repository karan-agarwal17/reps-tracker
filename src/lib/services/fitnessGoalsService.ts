import { fitnessGoalsRepository, weeklyReschedulesRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type {
  FitnessGoal,
  UpsertFitnessGoalInput,
  WeeklyReschedule,
  CreateWeeklyRescheduleInput,
  GoalType
} from "@/lib/schemas";

class FitnessGoalsServiceClass {
  // Fitness Goals
  async getFitnessGoalsByYear(
    userId: string,
    year: number
  ): Promise<Result<FitnessGoal[]>> {
    return fitnessGoalsRepository.findByYear(userId, year);
  }

  async getFitnessGoalByTypeAndYear(
    userId: string,
    goalType: GoalType,
    year: number
  ): Promise<Result<FitnessGoal | null>> {
    return fitnessGoalsRepository.findByTypeAndYear(userId, goalType, year);
  }

  async saveFitnessGoal(
    userId: string,
    input: UpsertFitnessGoalInput
  ): Promise<Result<FitnessGoal>> {
    return fitnessGoalsRepository.upsert(userId, input);
  }

  async getScheduledDays(
    userId: string,
    goalType: GoalType,
    year: number
  ): Promise<Result<number[]>> {
    return fitnessGoalsRepository.getScheduledDays(userId, goalType, year);
  }

  // Weekly Reschedules
  async getWeeklyReschedules(
    userId: string,
    weekStart: string
  ): Promise<Result<WeeklyReschedule[]>> {
    return weeklyReschedulesRepository.findByWeek(userId, weekStart);
  }

  async getReschedulesMap(
    userId: string,
    weekStart: string
  ): Promise<Result<Array<{ goal_type: GoalType; original_day: number; new_day: number }>>> {
    return weeklyReschedulesRepository.getReschedulesMap(userId, weekStart);
  }

  async addReschedule(
    userId: string,
    input: CreateWeeklyRescheduleInput
  ): Promise<Result<WeeklyReschedule>> {
    return weeklyReschedulesRepository.create(userId, input);
  }

  async clearReschedulesForWeek(
    userId: string,
    weekStart: string,
    goalType: GoalType
  ): Promise<Result<void>> {
    return weeklyReschedulesRepository.deleteByWeekAndType(
      userId,
      weekStart,
      goalType
    );
  }

  /**
   * Get effective scheduled days for a week, applying any reschedules
   */
  getEffectiveScheduledDays(
    baseScheduledDays: number[],
    reschedules: Array<{ original_day: number; new_day: number }>
  ): number[] {
    const effective = new Set(baseScheduledDays);

    for (const reschedule of reschedules) {
      effective.delete(reschedule.original_day);
      effective.add(reschedule.new_day);
    }

    return Array.from(effective).sort((a, b) => a - b);
  }

  /**
   * Check if a specific day is scheduled (after applying reschedules)
   */
  isDayScheduled(
    dayOfWeek: number,
    baseScheduledDays: number[],
    reschedules: Array<{ original_day: number; new_day: number }>
  ): boolean {
    const effectiveDays = this.getEffectiveScheduledDays(
      baseScheduledDays,
      reschedules
    );
    return effectiveDays.includes(dayOfWeek);
  }
}

export const fitnessGoalsService = new FitnessGoalsServiceClass();
