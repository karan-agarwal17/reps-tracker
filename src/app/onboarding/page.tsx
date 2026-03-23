"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { WelcomeStep } from "./_components/WelcomeStep";
import { ExerciseStep } from "./_components/ExerciseStep";
import { ActivityStep } from "./_components/ActivityStep";
import { GoalsStep } from "./_components/GoalsStep";
import { CompletionScreen } from "./_components/CompletionScreen";
import {
  handleComplete as completeOnboarding,
  handleSkip as skipOnboarding,
} from "./_lib/onboardingService";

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

  const addCustomExercise = (exercise: string) => {
    setSelectedExercises((prev) => [...prev, exercise]);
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
      await skipOnboarding(user);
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
      await completeOnboarding(
        user,
        selectedExercises,
        selectedActivities,
        gymGoal,
        runGoal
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

  if (step === "complete") {
    return (
      <CompletionScreen
        selectedExercises={selectedExercises}
        selectedActivities={selectedActivities}
        gymGoal={gymGoal}
        runGoal={runGoal}
        onStartTracking={() => router.push("/focus")}
      />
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
                  s <= (step as number) ? "bg-primary" : "bg-muted"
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

        {step === 1 && <WelcomeStep onNext={goToNext} />}
        {step === 2 && (
          <ExerciseStep
            selectedExercises={selectedExercises}
            onToggleExercise={toggleExercise}
            onAddCustomExercise={addCustomExercise}
            onNext={goToNext}
            onBack={goBack}
          />
        )}
        {step === 3 && (
          <ActivityStep
            selectedActivities={selectedActivities}
            onToggleActivity={toggleActivity}
            onNext={goToNext}
            onBack={goBack}
          />
        )}
        {step === 4 && (
          <GoalsStep
            gymGoal={gymGoal}
            runGoal={runGoal}
            saving={saving}
            onSetGymGoal={setGymGoal}
            onSetRunGoal={setRunGoal}
            onNext={goToNext}
            onBack={goBack}
          />
        )}
      </div>
    </div>
  );
}
