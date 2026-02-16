import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createGymSessionInput,
  type GymSession,
  type CreateGymSessionInput,
  type UpdateGymSessionInput,
  type DateRange,
} from "@/lib/schemas";

class GymSessionRepositoryClass extends BaseRepository<
  GymSession,
  CreateGymSessionInput,
  UpdateGymSessionInput
> {
  constructor() {
    super("gym_sessions");
  }

  async findBySessionDateRange(
    userId: string,
    dateRange: DateRange,
    options?: QueryOptions
  ): Promise<Result<GymSession[]>> {
    return super.findByDateRange(userId, "session_date", dateRange, {
      orderBy: { column: "session_date", ascending: false },
      ...options,
    });
  }

  async findByDate(userId: string, date: string): Promise<Result<GymSession | null>> {
    const { data, error } = await this.client
      .from("gym_sessions")
      .select("*")
      .eq("user_id", userId)
      .eq("session_date", date)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByDate") };
    }

    return { data: data as GymSession | null, error: null };
  }

  async upsertByDate(userId: string, input: CreateGymSessionInput): Promise<Result<GymSession>> {
    // Validate input
    const validation = createGymSessionInput.safeParse(input);
    if (!validation.success) {
      return {
        data: null,
        error: RepositoryError.validationFailed(
          this.tableName,
          "upsert",
          validation.error.issues.map(e => e.message).join(", ")
        ),
      };
    }

    const { data, error } = await this.client
      .from("gym_sessions")
      .upsert(
        {
          user_id: userId,
          session_date: validation.data.session_date,
          notes: validation.data.notes ?? null,
        },
        { onConflict: "user_id,session_date" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as GymSession, error: null };
  }

  async countUniqueDays(userId: string, dateRange: DateRange): Promise<Result<number>> {
    const { data, error } = await this.client
      .from("gym_sessions")
      .select("session_date")
      .eq("user_id", userId)
      .gte("session_date", dateRange.start)
      .lte("session_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "countUniqueDays") };
    }

    const uniqueDays = new Set(data?.map(d => d.session_date) ?? []);
    return { data: uniqueDays.size, error: null };
  }

  async getSessionDates(userId: string, dateRange: DateRange): Promise<Result<string[]>> {
    const { data, error } = await this.client
      .from("gym_sessions")
      .select("session_date")
      .eq("user_id", userId)
      .gte("session_date", dateRange.start)
      .lte("session_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getSessionDates") };
    }

    const uniqueDates = [...new Set(data?.map(d => d.session_date) ?? [])];
    return { data: uniqueDates, error: null };
  }
}

export const gymSessionRepository = new GymSessionRepositoryClass();
