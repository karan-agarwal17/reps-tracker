import { supabase } from "@/lib/supabase/client";
import { ACTIVITY_ICON_MAP } from "@/lib/constants/activityIcons";

interface OnboardingUser {
  id: string;
}

export async function handleSkip(user: OnboardingUser): Promise<void> {
  const currentYear = new Date().getFullYear();

  // Seed default exercises
  const defaultExercises = ["Push-ups", "Pull-ups", "Squats", "Sit-ups"];
  const { data: existingExercises } = await supabase
    .from("exercises")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingExercises || existingExercises.length === 0) {
    await supabase.from("exercises").insert(
      defaultExercises.map((name) => ({
        user_id: user.id,
        name,
      }))
    );
  }

  // Seed default activity types
  const defaultActivities = [
    "Golf",
    "Badminton",
    "Swimming",
    "Hiking",
    "Soccer",
    "Other",
  ];
  const { data: existingActivities } = await supabase
    .from("activity_types")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingActivities || existingActivities.length === 0) {
    await supabase.from("activity_types").insert(
      defaultActivities.map((name, index) => ({
        user_id: user.id,
        name,
        icon: ACTIVITY_ICON_MAP[name] || "\u2B50",
        sort_order: index,
      }))
    );
  }

  // Seed default goals (gym 3x/week, run 2x/week)
  await supabase.from("fitness_goals").upsert(
    [
      {
        user_id: user.id,
        goal_type: "gym" as const,
        period: "weekly" as const,
        target_days: 3,
        year: currentYear,
      },
      {
        user_id: user.id,
        goal_type: "run" as const,
        period: "weekly" as const,
        target_days: 2,
        year: currentYear,
      },
    ],
    { onConflict: "user_id,goal_type,period,year" }
  );

  // Mark onboarding as complete
  await supabase.from("user_profiles").upsert(
    {
      user_id: user.id,
      onboarding_completed: true,
    },
    { onConflict: "user_id" }
  );
}

export async function handleComplete(
  user: OnboardingUser,
  selectedExercises: string[],
  selectedActivities: string[],
  gymGoal: number,
  runGoal: number
): Promise<void> {
  const currentYear = new Date().getFullYear();

  // Create selected exercises (if user has none)
  const { data: existingExercises } = await supabase
    .from("exercises")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingExercises || existingExercises.length === 0) {
    if (selectedExercises.length > 0) {
      await supabase.from("exercises").insert(
        selectedExercises.map((name) => ({
          user_id: user.id,
          name,
        }))
      );
    }
  }

  // Create selected activity types (if user has none)
  const { data: existingActivities } = await supabase
    .from("activity_types")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingActivities || existingActivities.length === 0) {
    // Always include "Other" activity type
    const activitiesToCreate = [...selectedActivities];
    if (!activitiesToCreate.includes("Other")) {
      activitiesToCreate.push("Other");
    }

    if (activitiesToCreate.length > 0) {
      await supabase.from("activity_types").insert(
        activitiesToCreate.map((name, index) => ({
          user_id: user.id,
          name,
          icon: ACTIVITY_ICON_MAP[name] || "\u2B50",
          sort_order: index,
        }))
      );
    }
  }

  // Create fitness goals (only for non-zero values)
  const fitnessGoals = [];
  if (gymGoal > 0) {
    fitnessGoals.push({
      user_id: user.id,
      goal_type: "gym" as const,
      period: "weekly" as const,
      target_days: gymGoal,
      year: currentYear,
    });
  }
  if (runGoal > 0) {
    fitnessGoals.push({
      user_id: user.id,
      goal_type: "run" as const,
      period: "weekly" as const,
      target_days: runGoal,
      year: currentYear,
    });
  }
  if (fitnessGoals.length > 0) {
    await supabase
      .from("fitness_goals")
      .upsert(fitnessGoals, { onConflict: "user_id,goal_type,period,year" });
  }

  // Mark onboarding as complete
  await supabase.from("user_profiles").upsert(
    {
      user_id: user.id,
      onboarding_completed: true,
    },
    { onConflict: "user_id" }
  );
}
