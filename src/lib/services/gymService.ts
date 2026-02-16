import { gymSessionRepository } from "@/lib/repositories";
import { type Result, type RepositoryError } from "@/lib/repositories/errors";
import { isOnline, queueOfflineOperation } from "@/lib/offline/offlineSync";
import type { GymSession, CreateGymSessionInput, UpdateGymSessionInput, DateRange } from "@/lib/schemas";

export type GymServiceResult<T> =
  | { data: T; error: null; queued?: boolean }
  | { data: null; error: RepositoryError; queued?: boolean };

class GymServiceClass {
  async getSessions(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<GymSession[]>> {
    return gymSessionRepository.findBySessionDateRange(userId, dateRange);
  }

  async getSessionByDate(
    userId: string,
    date: string
  ): Promise<Result<GymSession | null>> {
    return gymSessionRepository.findByDate(userId, date);
  }

  async addSession(
    userId: string,
    input: CreateGymSessionInput
  ): Promise<GymServiceResult<GymSession>> {
    // Handle offline mode
    if (!isOnline()) {
      const tempId = crypto.randomUUID();
      const optimisticSession: GymSession = {
        id: tempId,
        user_id: userId,
        session_date: input.session_date,
        notes: input.notes ?? null,
        created_at: new Date().toISOString(),
      };

      queueOfflineOperation({
        operation_type: "UPSERT",
        table_name: "gym_sessions",
        record_id: null,
        payload: {
          user_id: userId,
          session_date: input.session_date,
          notes: input.notes ?? null,
        },
        conflict_columns: "user_id,session_date",
      });

      return { data: optimisticSession, error: null, queued: true };
    }

    return gymSessionRepository.upsertByDate(userId, input);
  }

  async updateSession(
    id: string,
    userId: string,
    input: UpdateGymSessionInput
  ): Promise<Result<GymSession>> {
    return gymSessionRepository.update(id, userId, input);
  }

  async deleteSession(id: string, userId: string): Promise<Result<void>> {
    return gymSessionRepository.delete(id, userId);
  }

  async getUniqueDaysCount(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return gymSessionRepository.countUniqueDays(userId, dateRange);
  }

  async getSessionDates(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<string[]>> {
    return gymSessionRepository.getSessionDates(userId, dateRange);
  }

  async hasSessionOnDate(userId: string, date: string): Promise<Result<boolean>> {
    const result = await gymSessionRepository.findByDate(userId, date);
    if (result.error) {
      return { data: null, error: result.error };
    }
    return { data: result.data !== null, error: null };
  }
}

export const gymService = new GymServiceClass();
