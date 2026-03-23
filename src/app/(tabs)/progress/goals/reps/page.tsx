"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { mutate } from "swr";
import { useProgressGoals, cacheKeys } from "@/hooks/data";
import { useAuth } from "@/hooks/useAuth";
import { useLocalDate } from "@/hooks/useLocalDate";
import { exerciseService } from "@/lib/services";
import { ProgressSkeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { SwipeableItem } from "@/components/ui/SwipeableItem";
import { useToast } from "@/components/ui/Toast";
import { getHumanError } from "@/lib/errors";
import type { CreateExerciseInput } from "@/lib/schemas/exercises";

export default function RepGoalsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const localDate = useLocalDate();
  const { data: goalsData, isLoading } = useProgressGoals();
  const { showToast } = useToast();

  const [showAddModal, setShowAddModal] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [addingExercise, setAddingExercise] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const pendingDeleteRef = useRef<{ id: string; timeout: ReturnType<typeof setTimeout> } | null>(null);

  const handleAddExercise = async () => {
    if (!newExerciseName.trim() || !user) return;

    setAddingExercise(true);
    const input: CreateExerciseInput = { name: newExerciseName.trim() };
    const result = await exerciseService.addExercise(user.id, input);

    if (result.error) {
      showToast(getHumanError(result.error), "error");
    } else {
      setNewExerciseName("");
      setShowAddModal(false);
      showToast("Exercise added");
      // Refresh the goals list
      mutate(cacheKeys.progressGoals(user.id, localDate));
    }
    setAddingExercise(false);
  };

  const handleDeleteExercise = useCallback((id: string) => {
    if (!user) return;

    if (pendingDeleteRef.current) {
      clearTimeout(pendingDeleteRef.current.timeout);
      const prevId = pendingDeleteRef.current.id;
      exerciseService.deleteExercise(prevId, user.id);
    }

    setHiddenIds((prev) => new Set(prev).add(id));

    const timeout = setTimeout(() => {
      exerciseService.deleteExercise(id, user.id);
      setHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      pendingDeleteRef.current = null;
      mutate(cacheKeys.progressGoals(user.id, localDate));
    }, 5000);

    pendingDeleteRef.current = { id, timeout };

    showToast("Exercise deleted", "undo", {
      duration: 5000,
      onUndo: () => {
        if (pendingDeleteRef.current?.id === id) {
          clearTimeout(pendingDeleteRef.current.timeout);
          pendingDeleteRef.current = null;
        }
        setHiddenIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      },
    });
  }, [user, localDate, showToast]);

  if (isLoading && !goalsData) return <ProgressSkeleton />;

  const exercises = (goalsData?.exercises || []).filter((e) => !hiddenIds.has(e.id));

  return (
    <div className="space-y-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/progress/goals")}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h2 className="flex-1 text-lg font-semibold">Rep Goals</h2>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add
        </button>
      </div>

      <section>
        {exercises.length > 0 ? (
          <div className="space-y-2">
            {exercises.map((exercise) => {
              const yearlyPercentage = exercise.goal
                ? Math.min(Math.round((exercise.yearReps / exercise.goal.goal_reps) * 100), 100)
                : 0;
              const isYearlyComplete = exercise.goal && exercise.yearReps >= exercise.goal.goal_reps;

              return (
                <SwipeableItem key={exercise.id} onDelete={() => handleDeleteExercise(exercise.id)}>
                  <Link
                    href={`/progress/goals/reps/${exercise.id}`}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-muted"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium">{exercise.name}</p>
                      {exercise.goal ? (
                        <>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isYearlyComplete ? "bg-green-500" : "bg-blue-500"
                              }`}
                              style={{ width: `${yearlyPercentage}%` }}
                            />
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {exercise.yearReps.toLocaleString()} / {exercise.goal.goal_reps.toLocaleString()} reps ({yearlyPercentage}%)
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-xs text-muted-foreground">No goal set - tap to add</p>
                      )}
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4 text-muted-foreground">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                  </Link>
                </SwipeableItem>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              No exercises yet. Add exercises from the Log tab to set rep goals.
            </p>
          </div>
        )}
      </section>

      {/* Add Exercise Modal */}
      <Modal
        open={showAddModal}
        onClose={() => { setShowAddModal(false); setNewExerciseName(""); }}
        title="Add Exercise"
      >
        <div className="space-y-4">
          <input
            type="text"
            value={newExerciseName}
            onChange={(e) => setNewExerciseName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddExercise();
              }
            }}
            placeholder="Exercise name..."
            autoFocus
            className="h-12 w-full rounded-xl border border-border bg-card px-4 text-base text-card-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { setShowAddModal(false); setNewExerciseName(""); }}
              className="flex h-12 flex-1 items-center justify-center rounded-xl border border-border bg-card font-medium transition-colors hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddExercise}
              disabled={!newExerciseName.trim() || addingExercise}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-primary font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {addingExercise ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                "Add"
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
