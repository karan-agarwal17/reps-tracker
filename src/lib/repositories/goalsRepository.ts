import { BaseRepository } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  upsertGoalInput,
  type Goal,
  type UpsertGoalInput,
  type UpdateGoalInput,
} from "@/lib/schemas";

class GoalsRepositoryClass extends BaseRepository<
  Goal,
  UpsertGoalInput,
  UpdateGoalInput
> {
  constructor() {
    super("goals");
  }

  async findByYear(userId: string, year: number): Promise<Result<Goal[]>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("year", year);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByYear") };
    }

    return { data: (data ?? []) as Goal[], error: null };
  }

  async findByExerciseAndYear(
    userId: string,
    exerciseId: string,
    year: number
  ): Promise<Result<Goal | null>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("exercise_id", exerciseId)
      .eq("year", year)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByExerciseAndYear") };
    }

    return { data: data as Goal | null, error: null };
  }

  async upsert(userId: string, input: UpsertGoalInput): Promise<Result<Goal>> {
    // Validate input
    const validation = upsertGoalInput.safeParse(input);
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
      .from(this.tableName)
      .upsert(
        {
          user_id: userId,
          exercise_id: validation.data.exercise_id,
          year: validation.data.year,
          goal_reps: validation.data.goal_reps,
          ...(validation.data.weekly_reps !== undefined ? { weekly_reps: validation.data.weekly_reps } : {}),
        },
        { onConflict: "user_id,exercise_id,year" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as Goal, error: null };
  }

  /** Sets (or clears) the weekly rep target for an exercise's current-year goal row. */
  async upsertWeeklyTarget(
    userId: string,
    input: { exercise_id: string; year: number; weekly_reps: number | null }
  ): Promise<Result<Goal>> {
    // Ensure the goal row exists before updating it
    const existing = await this.findByExerciseAndYear(userId, input.exercise_id, input.year);
    if (existing.error) return { data: null, error: existing.error };
    if (!existing.data) {
      return this.upsert(userId, {
        exercise_id: input.exercise_id,
        year: input.year,
        goal_reps: 1,
        weekly_reps: input.weekly_reps,
      });
    }

    const { data, error } = await this.client
      .from(this.tableName)
      .update({ weekly_reps: input.weekly_reps })
      .eq("user_id", userId)
      .eq("exercise_id", input.exercise_id)
      .eq("year", input.year)
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsertWeeklyTarget") };
    }

    return { data: data as Goal, error: null };
  }

  async getGoalMap(userId: string, year: number): Promise<Result<Map<string, Goal>>> {
    const result = await this.findByYear(userId, year);
    if (result.error) {
      return { data: null, error: result.error };
    }

    const goalMap = new Map<string, Goal>();
    result.data.forEach((goal) => goalMap.set(goal.exercise_id, goal));
    return { data: goalMap, error: null };
  }
}

export const goalsRepository = new GoalsRepositoryClass();
