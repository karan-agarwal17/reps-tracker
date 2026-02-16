import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  upsertDailyTotalInput,
  type DailyTotal,
  type UpsertDailyTotalInput,
  type UpdateDailyTotalInput,
  type DateRange,
} from "@/lib/schemas";

class DailyTotalsRepositoryClass extends BaseRepository<
  DailyTotal,
  UpsertDailyTotalInput,
  UpdateDailyTotalInput
> {
  constructor() {
    super("daily_totals");
  }

  async findByLogDateRange(
    userId: string,
    dateRange: DateRange,
    options?: QueryOptions
  ): Promise<Result<DailyTotal[]>> {
    return super.findByDateRange(userId, "log_date", dateRange, {
      orderBy: { column: "log_date", ascending: false },
      ...options,
    });
  }

  async findByExercise(
    userId: string,
    exerciseId: string,
    dateRange: DateRange
  ): Promise<Result<DailyTotal[]>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("*")
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId)
      .gte("log_date", dateRange.start)
      .lte("log_date", dateRange.end)
      .order("log_date", { ascending: false });

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByExercise") };
    }

    return { data: (data ?? []) as DailyTotal[], error: null };
  }

  async findByDate(userId: string, date: string): Promise<Result<DailyTotal[]>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("*")
      .eq("user_id", userId)
      .eq("log_date", date);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByDate") };
    }

    return { data: (data ?? []) as DailyTotal[], error: null };
  }

  async findByExerciseAndDate(
    userId: string,
    exerciseId: string,
    date: string
  ): Promise<Result<DailyTotal | null>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("*")
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId)
      .eq("log_date", date)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByExerciseAndDate") };
    }

    return { data: data as DailyTotal | null, error: null };
  }

  async upsert(userId: string, input: UpsertDailyTotalInput): Promise<Result<DailyTotal>> {
    // Validate input
    const validation = upsertDailyTotalInput.safeParse(input);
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
      .from("daily_totals")
      .upsert(
        {
          user_id: userId,
          exercise_id: validation.data.exercise_id,
          log_date: validation.data.log_date,
          reps: validation.data.reps,
        },
        { onConflict: "user_id,exercise_id,log_date" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as DailyTotal, error: null };
  }

  async getTotalReps(userId: string, dateRange: DateRange): Promise<Result<number>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("reps")
      .eq("user_id", userId)
      .gte("log_date", dateRange.start)
      .lte("log_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getTotalReps") };
    }

    const total = data?.reduce((sum, r) => sum + r.reps, 0) ?? 0;
    return { data: total, error: null };
  }

  async getTotalRepsByExercise(
    userId: string,
    exerciseId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("reps")
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId)
      .gte("log_date", dateRange.start)
      .lte("log_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getTotalRepsByExercise") };
    }

    const total = data?.reduce((sum, r) => sum + r.reps, 0) ?? 0;
    return { data: total, error: null };
  }

  async getRepsByExerciseMap(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Record<string, number>>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("exercise_id, reps")
      .eq("user_id", userId)
      .gte("log_date", dateRange.start)
      .lte("log_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getRepsByExerciseMap") };
    }

    const totals: Record<string, number> = {};
    data?.forEach((row) => {
      totals[row.exercise_id] = (totals[row.exercise_id] || 0) + row.reps;
    });

    return { data: totals, error: null };
  }

  async getRepsByDateMap(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Record<string, number>>> {
    const { data, error } = await this.client
      .from("daily_totals")
      .select("log_date, reps")
      .eq("user_id", userId)
      .gte("log_date", dateRange.start)
      .lte("log_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getRepsByDateMap") };
    }

    const totals: Record<string, number> = {};
    data?.forEach((row) => {
      totals[row.log_date] = (totals[row.log_date] || 0) + row.reps;
    });

    return { data: totals, error: null };
  }
}

export const dailyTotalsRepository = new DailyTotalsRepositoryClass();
