import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createRunInput,
  type Run,
  type CreateRunInput,
  type UpdateRunInput,
  type DateRange,
} from "@/lib/schemas";

class RunRepositoryClass extends BaseRepository<
  Run,
  CreateRunInput,
  UpdateRunInput
> {
  constructor() {
    super("runs");
  }

  async findByRunDateRange(
    userId: string,
    dateRange: DateRange,
    options?: QueryOptions
  ): Promise<Result<Run[]>> {
    return super.findByDateRange(userId, "run_date", dateRange, {
      orderBy: { column: "run_date", ascending: false },
      ...options,
    });
  }

  async findByDate(userId: string, date: string): Promise<Result<Run[]>> {
    const { data, error } = await this.client
      .from("runs")
      .select("*")
      .eq("user_id", userId)
      .eq("run_date", date)
      .order("created_at", { ascending: false });

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByDate") };
    }

    return { data: (data ?? []) as Run[], error: null };
  }

  override async create(userId: string, input: CreateRunInput): Promise<Result<Run>> {
    // Validate input
    const validation = createRunInput.safeParse(input);
    if (!validation.success) {
      return {
        data: null,
        error: RepositoryError.validationFailed(
          this.tableName,
          "create",
          validation.error.issues.map(e => e.message).join(", ")
        ),
      };
    }

    const { data, error } = await this.client
      .from("runs")
      .insert({
        user_id: userId,
        run_date: validation.data.run_date,
        run_type: validation.data.run_type,
        distance_miles: validation.data.distance_miles,
        notes: validation.data.notes ?? null,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as Run, error: null };
  }

  async countUniqueDays(userId: string, dateRange: DateRange): Promise<Result<number>> {
    const { data, error } = await this.client
      .from("runs")
      .select("run_date")
      .eq("user_id", userId)
      .gte("run_date", dateRange.start)
      .lte("run_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "countUniqueDays") };
    }

    const uniqueDays = new Set(data?.map(d => d.run_date) ?? []);
    return { data: uniqueDays.size, error: null };
  }

  async getRunDates(userId: string, dateRange: DateRange): Promise<Result<string[]>> {
    const { data, error } = await this.client
      .from("runs")
      .select("run_date")
      .eq("user_id", userId)
      .gte("run_date", dateRange.start)
      .lte("run_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getRunDates") };
    }

    const uniqueDates = [...new Set(data?.map(d => d.run_date) ?? [])];
    return { data: uniqueDates, error: null };
  }

  async getTotalMiles(userId: string, dateRange: DateRange): Promise<Result<number>> {
    const { data, error } = await this.client
      .from("runs")
      .select("distance_miles")
      .eq("user_id", userId)
      .gte("run_date", dateRange.start)
      .lte("run_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getTotalMiles") };
    }

    const total = data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) ?? 0;
    return { data: total, error: null };
  }
}

export const runRepository = new RunRepositoryClass();
