import { goalsRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type { Goal, UpsertGoalInput } from "@/lib/schemas";

class GoalsServiceClass {
  async getGoalsByYear(userId: string, year: number): Promise<Result<Goal[]>> {
    return goalsRepository.findByYear(userId, year);
  }

  async getGoalByExerciseAndYear(
    userId: string,
    exerciseId: string,
    year: number
  ): Promise<Result<Goal | null>> {
    return goalsRepository.findByExerciseAndYear(userId, exerciseId, year);
  }

  async saveGoal(userId: string, input: UpsertGoalInput): Promise<Result<Goal>> {
    return goalsRepository.upsert(userId, input);
  }

  /** Weekly rep target for the current-year goal row; null clears it. */
  async saveWeeklyTarget(
    userId: string,
    exerciseId: string,
    weeklyReps: number | null
  ): Promise<Result<Goal>> {
    const year = new Date().getFullYear();
    return goalsRepository.upsertWeeklyTarget(userId, {
      exercise_id: exerciseId,
      year,
      weekly_reps: weeklyReps,
    });
  }

  async getGoalMap(
    userId: string,
    year: number
  ): Promise<Result<Map<string, Goal>>> {
    return goalsRepository.getGoalMap(userId, year);
  }

  /**
   * Calculate daily goal based on remaining reps and days left in year
   */
  calculateDailyGoal(
    goalReps: number,
    yearReps: number,
    daysLeft: number
  ): number {
    const remaining = Math.max(0, goalReps - yearReps);
    return daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  }
}

export const goalsService = new GoalsServiceClass();
