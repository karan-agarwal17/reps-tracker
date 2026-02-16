import { BaseRepository } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createWeeklyRescheduleInput,
  type WeeklyReschedule,
  type CreateWeeklyRescheduleInput,
  type GoalType,
} from "@/lib/schemas";

// Update type for weekly reschedule (partial of create)
type UpdateWeeklyRescheduleInput = Partial<CreateWeeklyRescheduleInput>;

class WeeklyReschedulesRepositoryClass extends BaseRepository<
  WeeklyReschedule,
  CreateWeeklyRescheduleInput,
  UpdateWeeklyRescheduleInput
> {
  constructor() {
    super("weekly_reschedules");
  }

  async findByWeek(userId: string, weekStart: string): Promise<Result<WeeklyReschedule[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("week_start", weekStart);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByWeek") };
    }

    return { data: (data ?? []) as WeeklyReschedule[], error: null };
  }

  async findByWeekAndType(
    userId: string,
    weekStart: string,
    goalType: GoalType
  ): Promise<Result<WeeklyReschedule[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("week_start", weekStart)
      .eq("goal_type", goalType);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByWeekAndType") };
    }

    return { data: (data ?? []) as WeeklyReschedule[], error: null };
  }

  override async create(userId: string, input: CreateWeeklyRescheduleInput): Promise<Result<WeeklyReschedule>> {
    // Validate input
    const validation = createWeeklyRescheduleInput.safeParse(input);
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
        goal_type: validation.data.goal_type,
        week_start: validation.data.week_start,
        original_day: validation.data.original_day,
        new_day: validation.data.new_day,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as WeeklyReschedule, error: null };
  }

  async deleteByWeekAndType(
    userId: string,
    weekStart: string,
    goalType: GoalType
  ): Promise<Result<void>> {
    const { error } = await this.client
      .from(this.tableName)
      .delete()
      .eq("user_id", userId)
      .eq("week_start", weekStart)
      .eq("goal_type", goalType);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "deleteByWeekAndType") };
    }

    return { data: undefined, error: null };
  }

  async getReschedulesMap(
    userId: string,
    weekStart: string
  ): Promise<Result<Array<{ goal_type: GoalType; original_day: number; new_day: number }>>> {
    const result = await this.findByWeek(userId, weekStart);
    if (result.error) {
      return { data: null, error: result.error };
    }

    return {
      data: result.data.map((r) => ({
        goal_type: r.goal_type as GoalType,
        original_day: r.original_day,
        new_day: r.new_day,
      })),
      error: null,
    };
  }
}

export const weeklyReschedulesRepository = new WeeklyReschedulesRepositoryClass();
