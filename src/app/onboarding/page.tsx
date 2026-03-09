"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase/client";

// Default exercise options
const EXERCISE_OPTIONS = [
  "Push-ups",
  "Pull-ups",
  "Squats",
  "Sit-ups",
  "Lunges",
  "Planks",
  "Burpees",
  "Crunches",
];

// Default activity type options
const ACTIVITY_OPTIONS = [
  "Golf",
  "Badminton",
  "Swimming",
  "Hiking",
  "Soccer",
  "Cycling",
  "Yoga",
  "Tennis",
];

// Emoji icons for activity types
const ACTIVITY_ICONS: Record<string, string> = {
  Golf: "⛳",
  Badminton: "🏸",
  Swimming: "🏊",
  Hiking: "🥾",
  Soccer: "⚽",
  Cycling: "🚴",
  Yoga: "🧘",
  Tennis: "🎾",
  Squash: "🎾",
  Other: "⭐",
};

type OnboardingStep = 1 | 2 | 3 | 4 | "complete";

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<OnboardingStep>(1);
  const [selectedExercises, setSelectedExercises] = useState<string[]>([
    "Push-ups",
    "Pull-ups",
    "Squats",
    "Sit-ups",
  ]);
  const [customExercise, setCustomExercise] = useState("");
  const [selectedActivities, setSelectedActivities] = useState<string[]>([
    "Golf",
    "Badminton",
    "Swimming",
  ]);
  const [gymGoal, setGymGoal] = useState(3);
  const [runGoal, setRunGoal] = useState(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  const toggleExercise = (exercise: string) => {
    setSelectedExercises((prev) =>
      prev.includes(exercise)
        ? prev.filter((e) => e !== exercise)
        : [...prev, exercise]
    );
  };

  const addCustomExercise = () => {
    const trimmed = customExercise.trim();
    if (trimmed && !selectedExercises.includes(trimmed)) {
      setSelectedExercises((prev) => [...prev, trimmed]);
      setCustomExercise("");
    }
  };

  const toggleActivity = (activity: string) => {
    setSelectedActivities((prev) =>
      prev.includes(activity)
        ? prev.filter((a) => a !== activity)
        : [...prev, activity]
    );
  };

  const handleSkip = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);

    try {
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
            icon: ACTIVITY_ICONS[name] || "⭐",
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

      router.push("/focus");
    } catch (err) {
      console.error("Skip onboarding error:", err);
      setError("Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);

    try {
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
              icon: ACTIVITY_ICONS[name] || "⭐",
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
        await supabase.from("fitness_goals").upsert(
          fitnessGoals,
          { onConflict: "user_id,goal_type,period,year" }
        );
      }

      // Mark onboarding as complete
      await supabase.from("user_profiles").upsert(
        {
          user_id: user.id,
          onboarding_completed: true,
        },
        { onConflict: "user_id" }
      );

      setStep("complete");
    } catch (err) {
      console.error("Complete onboarding error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const goToNext = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else if (step === 3) setStep(4);
    else if (step === 4) handleComplete();
  };

  const goBack = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
    else if (step === 4) setStep(3);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="w-full max-w-md space-y-4">
          <div className="h-12 w-full animate-pulse rounded-lg bg-muted" />
          <div className="h-64 w-full animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  // Completion screen
  if (step === "complete") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-8 w-8 text-green-600 dark:text-green-400"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m4.5 12.75 6 6 9-13.5"
              />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              You&apos;re All Set!
            </h1>
            <p className="mt-2 text-muted-foreground">
              Your fitness tracker is ready to go.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 text-left">
            <h3 className="mb-3 font-medium">Your Setup</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">
                  {selectedExercises.length}
                </span>{" "}
                exercises to track
              </p>
              <p>
                <span className="font-medium text-foreground">
                  {selectedActivities.length + 1}
                </span>{" "}
                activity types
              </p>
              <p>
                Gym goal:{" "}
                <span className="font-medium text-foreground">
                  {gymGoal > 0 ? `${gymGoal}x per week` : "None"}
                </span>
              </p>
              <p>
                Running goal:{" "}
                <span className="font-medium text-foreground">
                  {runGoal > 0 ? `${runGoal}x per week` : "None"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/focus")}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            Start Tracking
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto w-full max-w-md">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-sm text-muted-foreground">
            <span>Step {step} of 4</span>
            <button
              type="button"
              onClick={handleSkip}
              disabled={saving}
              className="text-primary hover:underline disabled:opacity-50"
            >
              Skip setup
            </button>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  s <= (step as number)
                    ? "bg-primary"
                    : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="h-8 w-8 text-primary-foreground"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                Welcome to Fitness Tracker
              </h1>
              <p className="mt-2 text-muted-foreground">
                Let&apos;s set up your personal fitness tracker in a few quick
                steps.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 font-medium">What you can track:</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-4 w-4 text-primary"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  Daily reps for exercises (push-ups, pull-ups, etc.)
                </li>
                <li className="flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-4 w-4 text-primary"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  Gym sessions and running days
                </li>
                <li className="flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-4 w-4 text-primary"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  Other activities (golf, swimming, hiking, etc.)
                </li>
                <li className="flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-4 w-4 text-primary"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  Weekly and yearly goals
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={goToNext}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
              Get Started
            </button>
          </div>
        )}

        {/* Step 2: Select Exercises */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Choose Your Exercises
              </h1>
              <p className="mt-2 text-muted-foreground">
                Select the exercises you want to track daily reps for.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {EXERCISE_OPTIONS.map((exercise) => (
                <button
                  key={exercise}
                  type="button"
                  onClick={() => toggleExercise(exercise)}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-colors ${
                    selectedExercises.includes(exercise)
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded border ${
                      selectedExercises.includes(exercise)
                        ? "border-primary bg-primary"
                        : "border-muted-foreground"
                    }`}
                  >
                    {selectedExercises.includes(exercise) && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3 w-3 text-primary-foreground"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm font-medium">{exercise}</span>
                </button>
              ))}
            </div>

            {/* Custom exercises added */}
            {selectedExercises.filter((e) => !EXERCISE_OPTIONS.includes(e))
              .length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Custom exercises:
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedExercises
                    .filter((e) => !EXERCISE_OPTIONS.includes(e))
                    .map((exercise) => (
                      <span
                        key={exercise}
                        className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1 text-sm"
                      >
                        {exercise}
                        <button
                          type="button"
                          onClick={() => toggleExercise(exercise)}
                          className="ml-1 text-muted-foreground hover:text-foreground"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={2}
                            stroke="currentColor"
                            className="h-3 w-3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18 18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* Add custom exercise */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customExercise}
                onChange={(e) => setCustomExercise(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomExercise();
                  }
                }}
                placeholder="Add custom exercise..."
                className="h-10 flex-1 rounded-xl border border-border bg-card px-4 text-sm text-card-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              />
              <button
                type="button"
                onClick={addCustomExercise}
                disabled={!customExercise.trim()}
                className="flex h-10 items-center justify-center rounded-xl bg-muted px-4 text-sm font-medium transition-colors hover:bg-muted/80 disabled:opacity-50"
              >
                Add
              </button>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={goBack}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Select Activities */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Choose Your Activities
              </h1>
              <p className="mt-2 text-muted-foreground">
                Select the activities you want to log (e.g., sports, hobbies).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {ACTIVITY_OPTIONS.map((activity) => (
                <button
                  key={activity}
                  type="button"
                  onClick={() => toggleActivity(activity)}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-colors ${
                    selectedActivities.includes(activity)
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded border ${
                      selectedActivities.includes(activity)
                        ? "border-primary bg-primary"
                        : "border-muted-foreground"
                    }`}
                  >
                    {selectedActivities.includes(activity) && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={3}
                        stroke="currentColor"
                        className="h-3 w-3 text-primary-foreground"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm font-medium">{activity}</span>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
              <strong className="text-foreground">Note:</strong> An
              &quot;Other&quot; category will always be available for any
              activities not listed here.
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={goBack}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Set Goals */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Set Your Weekly Goals
              </h1>
              <p className="mt-2 text-muted-foreground">
                How often do you want to work out each week?
              </p>
            </div>

            {/* Gym Goal */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-950">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5 text-purple-600 dark:text-purple-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium">Gym Sessions</h3>
                  <p className="text-sm text-muted-foreground">
                    Days per week
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setGymGoal(Math.max(0, gymGoal - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 12h14"
                    />
                  </svg>
                </button>
                <div className="flex-1 text-center">
                  {gymGoal === 0 ? (
                    <span className="text-3xl font-bold text-muted-foreground">None</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">{gymGoal}</span>
                      <span className="ml-2 text-muted-foreground">
                        day{gymGoal !== 1 ? "s" : ""}
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setGymGoal(Math.min(7, gymGoal + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Run Goal */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-950">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5 text-green-600 dark:text-green-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium">Running Days</h3>
                  <p className="text-sm text-muted-foreground">
                    Days per week
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setRunGoal(Math.max(0, runGoal - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 12h14"
                    />
                  </svg>
                </button>
                <div className="flex-1 text-center">
                  {runGoal === 0 ? (
                    <span className="text-3xl font-bold text-muted-foreground">None</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">{runGoal}</span>
                      <span className="ml-2 text-muted-foreground">
                        day{runGoal !== 1 ? "s" : ""}
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setRunGoal(Math.min(7, runGoal + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted transition-colors hover:bg-muted/80"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              You can always adjust these goals later in the Progress tab.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={goBack}
                disabled={saving}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goToNext}
                disabled={saving}
                className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50"
              >
                {saving ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  "Complete Setup"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
