import { BaseRepository } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createWeeklyPlanInput,
  type CreateWeeklyPlanInput,
  type UpdateWeeklyPlanInput,
  type DayPlansArray,
} from "@/lib/schemas";

// Row type that matches the database
interface WeeklyPlanRow {
  id: string;
  user_id: string;
  week_start: string;
  day_plans: DayPlansArray;
  created_at: string;
  updated_at: string;
}

class WeeklyPlansRepositoryClass extends BaseRepository<
  WeeklyPlanRow,
  CreateWeeklyPlanInput,
  UpdateWeeklyPlanInput
> {
  constructor() {
    super("weekly_plans");
  }

  async findByWeek(userId: string, weekStart: string): Promise<Result<WeeklyPlanRow | null>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("week_start", weekStart)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByWeek") };
    }

    return { data: data as WeeklyPlanRow | null, error: null };
  }

  async findByWeekRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<Result<WeeklyPlanRow[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .gte("week_start", startDate)
      .lte("week_start", endDate)
      .order("week_start", { ascending: true });

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByWeekRange") };
    }

    return { data: (data ?? []) as WeeklyPlanRow[], error: null };
  }

  async upsert(userId: string, weekStart: string, dayPlans: DayPlansArray): Promise<Result<WeeklyPlanRow>> {
    // Validate input
    const validation = createWeeklyPlanInput.safeParse({ week_start: weekStart, day_plans: dayPlans });
    if (!validation.success) {
      const validationMsg = validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(", ");
      return {
        data: null,
        error: RepositoryError.validationFailed(
          this.tableName,
          "upsert",
          validationMsg
        ),
      };
    }

    const { data, error } = await this.client
      .from(this.tableName)
      .upsert(
        {
          user_id: userId,
          week_start: validation.data.week_start,
          day_plans: validation.data.day_plans,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,week_start" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as WeeklyPlanRow, error: null };
  }

  async deleteByWeek(userId: string, weekStart: string): Promise<Result<void>> {
    const { error } = await this.client
      .from(this.tableName)
      .delete()
      .eq("user_id", userId)
      .eq("week_start", weekStart);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "deleteByWeek") };
    }

    return { data: undefined, error: null };
  }

  async getWeekPlansMap(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<Result<Map<string, DayPlansArray>>> {
    const result = await this.findByWeekRange(userId, startDate, endDate);
    if (result.error) {
      return { data: null, error: result.error };
    }

    const map = new Map<string, DayPlansArray>();
    result.data.forEach((plan) => {
      map.set(plan.week_start, plan.day_plans as DayPlansArray);
    });

    return { data: map, error: null };
  }
}

export const weeklyPlansRepository = new WeeklyPlansRepositoryClass();
