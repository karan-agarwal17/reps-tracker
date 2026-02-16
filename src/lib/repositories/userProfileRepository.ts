import { BaseRepository } from "./base";
import { RepositoryError, type Result } from "./errors";
import {
  createUserProfileInput,
  type UserProfile,
  type CreateUserProfileInput,
  type UpdateUserProfileInput,
} from "@/lib/schemas";

class UserProfileRepositoryClass extends BaseRepository<
  UserProfile,
  CreateUserProfileInput,
  UpdateUserProfileInput
> {
  constructor() {
    super("user_profiles");
  }

  async findProfileByUserId(userId: string): Promise<Result<UserProfile | null>> {
    const { data, error } = await this.client
      .from("user_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByUserId") };
    }

    return { data: data as UserProfile | null, error: null };
  }

  async upsert(userId: string, input: CreateUserProfileInput): Promise<Result<UserProfile>> {
    // Validate input
    const validation = createUserProfileInput.safeParse(input);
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
      .from("user_profiles")
      .upsert(
        {
          user_id: userId,
          onboarding_completed: validation.data.onboarding_completed,
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "upsert") };
    }

    return { data: data as UserProfile, error: null };
  }

  async completeOnboarding(userId: string): Promise<Result<UserProfile>> {
    return this.upsert(userId, { onboarding_completed: true });
  }

  async isOnboardingComplete(userId: string): Promise<Result<boolean>> {
    const result = await this.findProfileByUserId(userId);
    if (result.error) {
      return { data: null, error: result.error };
    }

    return { data: result.data?.onboarding_completed ?? false, error: null };
  }
}

export const userProfileRepository = new UserProfileRepositoryClass();
