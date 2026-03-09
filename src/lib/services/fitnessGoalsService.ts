import { fitnessGoalsRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type {
  FitnessGoal,
  UpsertFitnessGoalInput,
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
}

export const fitnessGoalsService = new FitnessGoalsServiceClass();
