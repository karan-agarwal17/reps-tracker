import { BaseRepository } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  upsertFitnessGoalInput,
  type FitnessGoal,
  type UpsertFitnessGoalInput,
  type UpdateFitnessGoalInput,
  type GoalType,
} from "@/lib/schemas";

class FitnessGoalsRepositoryClass extends BaseRepository<
  FitnessGoal,
  UpsertFitnessGoalInput,
  UpdateFitnessGoalInput
> {
  constructor() {
    super("fitness_goals");
  }

  async findByYear(userId: string, year: number): Promise<Result<FitnessGoal[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("year", year);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByYear") };
    }

    return { data: (data ?? []) as FitnessGoal[], error: null };
  }

  async findByTypeAndYear(
    userId: string,
    goalType: GoalType,
    year: number
  ): Promise<Result<FitnessGoal | null>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("goal_type", goalType)
      .eq("year", year)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByTypeAndYear") };
    }

    return { data: data as FitnessGoal | null, error: null };
  }

  async upsert(userId: string, input: UpsertFitnessGoalInput): Promise<Result<FitnessGoal>> {
    // Validate input
    const validation = upsertFitnessGoalInput.safeParse(input);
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
          goal_type: validation.data.goal_type,
          period: validation.data.period,
          target_days: validation.data.target_days,
          year: validation.data.year,
          scheduled_days: validation.data.scheduled_days ?? null,
          annual_target: validation.data.annual_target ?? null,
          days_per_week: validation.data.days_per_week ?? null,
          weekly_template: validation.data.weekly_template ?? null,
        },
        { onConflict: "user_id,goal_type,period,year" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as FitnessGoal, error: null };
  }

  async getScheduledDays(
    userId: string,
    goalType: GoalType,
    year: number
  ): Promise<Result<number[]>> {
    const result = await this.findByTypeAndYear(userId, goalType, year);
    if (result.error) {
      return { data: null, error: result.error };
    }

    return { data: result.data?.scheduled_days ?? [], error: null };
  }
}

export const fitnessGoalsRepository = new FitnessGoalsRepositoryClass();
