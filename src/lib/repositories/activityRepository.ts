import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createActivityInput,
  type Activity,
  type CreateActivityInput,
  type UpdateActivityInput,
  type DateRange,
} from "@/lib/schemas";

class ActivityRepositoryClass extends BaseRepository<
  Activity,
  CreateActivityInput,
  UpdateActivityInput
> {
  constructor() {
    super("activities");
  }

  async findByActivityDateRange(
    userId: string,
    dateRange: DateRange,
    options?: QueryOptions
  ): Promise<Result<Activity[]>> {
    return super.findByDateRange(userId, "activity_date", dateRange, {
      orderBy: { column: "activity_date", ascending: false },
      ...options,
    });
  }

  async findByDate(userId: string, date: string): Promise<Result<Activity[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("activity_date", date)
      .order("created_at", { ascending: false });

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByDate") };
    }

    return { data: (data ?? []) as Activity[], error: null };
  }

  override async create(userId: string, input: CreateActivityInput): Promise<Result<Activity>> {
    // Validate input
    const validation = createActivityInput.safeParse(input);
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
      .from(this.tableName)
      .insert({
        user_id: userId,
        activity_date: validation.data.activity_date,
        activity_type: validation.data.activity_type,
        activity_type_id: validation.data.activity_type_id ?? null,
        duration_minutes: validation.data.duration_minutes ?? null,
        subtype: validation.data.subtype ?? validation.data.match_type ?? null,
        distance_miles: validation.data.distance_miles ?? null,
        holes: validation.data.holes ?? null,
        notes: validation.data.notes ?? null,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as Activity, error: null };
  }

  async countByDateRange(userId: string, dateRange: DateRange): Promise<Result<number>> {
    const { count, error } = await this.client
      .from(this.tableName)
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("activity_date", dateRange.start)
      .lte("activity_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "countByDateRange") };
    }

    return { data: count ?? 0, error: null };
  }

  async getActivityDates(userId: string, dateRange: DateRange): Promise<Result<string[]>> {
    const { data, error } = await this.client
      .from("activities")
      .select("activity_date")
      .eq("user_id", userId)
      .gte("activity_date", dateRange.start)
      .lte("activity_date", dateRange.end);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "getActivityDates") };
    }

    return { data: data?.map(d => d.activity_date) ?? [], error: null };
  }
}

export const activityRepository = new ActivityRepositoryClass();
