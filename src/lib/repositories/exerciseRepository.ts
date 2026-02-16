import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createExerciseInput,
  type Exercise,
  type CreateExerciseInput,
  type UpdateExerciseInput,
} from "@/lib/schemas";

class ExerciseRepositoryClass extends BaseRepository<
  Exercise,
  CreateExerciseInput,
  UpdateExerciseInput
> {
  constructor() {
    super("exercises");
  }

  override async findByUserId(userId: string, options?: QueryOptions): Promise<Result<Exercise[]>> {
    return super.findByUserId(userId, {
      orderBy: { column: "created_at", ascending: true },
      ...options,
    });
  }

  override async create(userId: string, input: CreateExerciseInput): Promise<Result<Exercise>> {
    // Validate input
    const validation = createExerciseInput.safeParse(input);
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
        name: validation.data.name,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as Exercise, error: null };
  }

  async findByName(userId: string, name: string): Promise<Result<Exercise | null>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("name", name)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByName") };
    }

    return { data: data as Exercise | null, error: null };
  }
}

export const exerciseRepository = new ExerciseRepositoryClass();
