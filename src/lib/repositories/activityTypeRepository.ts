import { BaseRepository, type QueryOptions } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createActivityTypeInput,
  type ActivityType,
  type CreateActivityTypeInput,
  type UpdateActivityTypeInput,
} from "@/lib/schemas";

class ActivityTypeRepositoryClass extends BaseRepository<
  ActivityType,
  CreateActivityTypeInput,
  UpdateActivityTypeInput
> {
  constructor() {
    super("activity_types");
  }

  override async findByUserId(userId: string, options?: QueryOptions): Promise<Result<ActivityType[]>> {
    return super.findByUserId(userId, {
      orderBy: { column: "sort_order", ascending: true },
      ...options,
    });
  }

  override async create(userId: string, input: CreateActivityTypeInput): Promise<Result<ActivityType>> {
    // Validate input
    const validation = createActivityTypeInput.safeParse(input);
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

    // Get max sort_order if not provided
    let sortOrder = validation.data.sort_order;
    if (sortOrder === undefined) {
      const { data: existing } = await this.findByUserId(userId);
      sortOrder = existing ? Math.max(0, ...existing.map(t => t.sort_order)) + 1 : 0;
    }

    const { data, error } = await this.client
      .from(this.tableName)
      .insert({
        user_id: userId,
        name: validation.data.name,
        icon: validation.data.icon ?? "🏃",
        sort_order: sortOrder,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as ActivityType, error: null };
  }

  async findByName(userId: string, name: string): Promise<Result<ActivityType | null>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .eq("name", name)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByName") };
    }

    return { data: data as ActivityType | null, error: null };
  }

  async updateSortOrder(userId: string, id: string, newOrder: number): Promise<Result<ActivityType>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .update({ sort_order: newOrder })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "updateSortOrder") };
    }

    return { data: data as ActivityType, error: null };
  }
}

export const activityTypeRepository = new ActivityTypeRepositoryClass();
