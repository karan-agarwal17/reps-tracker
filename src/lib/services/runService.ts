import { runRepository } from "@/lib/repositories";
import { type Result, type RepositoryError } from "@/lib/repositories/errors";
import { isOnline, queueOfflineOperation } from "@/lib/offline/offlineSync";
import type { Run, CreateRunInput, UpdateRunInput, DateRange } from "@/lib/schemas";

export type RunServiceResult<T> =
  | { data: T; error: null; queued?: boolean }
  | { data: null; error: RepositoryError; queued?: boolean };

class RunServiceClass {
  async getRuns(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Run[]>> {
    return runRepository.findByRunDateRange(userId, dateRange);
  }

  async getRunsByDate(userId: string, date: string): Promise<Result<Run[]>> {
    return runRepository.findByDate(userId, date);
  }

  async addRun(
    userId: string,
    input: CreateRunInput
  ): Promise<RunServiceResult<Run>> {
    // Handle offline mode
    if (!isOnline()) {
      const tempId = crypto.randomUUID();
      const optimisticRun: Run = {
        id: tempId,
        user_id: userId,
        run_date: input.run_date,
        run_type: input.run_type,
        distance_miles: input.distance_miles,
        notes: input.notes ?? null,
        created_at: new Date().toISOString(),
      };

      queueOfflineOperation({
        operation_type: "INSERT",
        table_name: "runs",
        record_id: null,
        payload: {
          user_id: userId,
          run_date: input.run_date,
          run_type: input.run_type,
          distance_miles: input.distance_miles,
          notes: input.notes ?? null,
        },
      });

      return { data: optimisticRun, error: null, queued: true };
    }

    return runRepository.create(userId, input);
  }

  async updateRun(
    id: string,
    userId: string,
    input: UpdateRunInput
  ): Promise<Result<Run>> {
    return runRepository.update(id, userId, input);
  }

  async deleteRun(id: string, userId: string): Promise<Result<void>> {
    return runRepository.delete(id, userId);
  }

  async getUniqueDaysCount(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return runRepository.countUniqueDays(userId, dateRange);
  }

  async getRunDates(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<string[]>> {
    return runRepository.getRunDates(userId, dateRange);
  }

  async getTotalMiles(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return runRepository.getTotalMiles(userId, dateRange);
  }

  async hasRunOnDate(userId: string, date: string): Promise<Result<boolean>> {
    const result = await runRepository.findByDate(userId, date);
    if (result.error) {
      return { data: null, error: result.error };
    }
    return { data: result.data.length > 0, error: null };
  }
}

export const runService = new RunServiceClass();
