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
