import { exerciseRepository, dailyTotalsRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type {
  Exercise,
  CreateExerciseInput,
  DailyTotal,
  UpsertDailyTotalInput,
  DateRange
} from "@/lib/schemas";

class ExerciseServiceClass {
  // Exercises
  async getExercises(userId: string): Promise<Result<Exercise[]>> {
    return exerciseRepository.findByUserId(userId);
  }

  async getExerciseById(
    exerciseId: string,
    userId: string
  ): Promise<Result<Exercise>> {
    return exerciseRepository.findById(exerciseId, userId);
  }

  async addExercise(
    userId: string,
    input: CreateExerciseInput
  ): Promise<Result<Exercise>> {
    return exerciseRepository.create(userId, input);
  }

  async deleteExercise(id: string, userId: string): Promise<Result<void>> {
    return exerciseRepository.delete(id, userId);
  }

  // Daily Totals
  async getDailyTotals(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<DailyTotal[]>> {
    return dailyTotalsRepository.findByLogDateRange(userId, dateRange);
  }

  async getDailyTotalsByExercise(
    userId: string,
    exerciseId: string,
    dateRange: DateRange
  ): Promise<Result<DailyTotal[]>> {
    return dailyTotalsRepository.findByExercise(userId, exerciseId, dateRange);
  }

  async getTodayReps(
    userId: string,
    exerciseId: string,
    date: string
  ): Promise<Result<number>> {
    const result = await dailyTotalsRepository.findByExerciseAndDate(
      userId,
      exerciseId,
      date
    );
    if (result.error) {
      return { data: null, error: result.error };
    }
    return { data: result.data?.reps ?? 0, error: null };
  }

  async updateReps(
    userId: string,
    input: UpsertDailyTotalInput
  ): Promise<Result<DailyTotal>> {
    return dailyTotalsRepository.upsert(userId, input);
  }

  async getTotalReps(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return dailyTotalsRepository.getTotalReps(userId, dateRange);
  }

  async getTotalRepsByExercise(
    userId: string,
    exerciseId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return dailyTotalsRepository.getTotalRepsByExercise(
      userId,
      exerciseId,
      dateRange
    );
  }

  async getRepsByExerciseMap(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Record<string, number>>> {
    return dailyTotalsRepository.getRepsByExerciseMap(userId, dateRange);
  }

  async getRepsByDateMap(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Record<string, number>>> {
    return dailyTotalsRepository.getRepsByDateMap(userId, dateRange);
  }
}

export const exerciseService = new ExerciseServiceClass();
