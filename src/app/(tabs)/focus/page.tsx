"use client";

import { useRouter } from "next/navigation";
import { FocusSkeleton } from "@/components/ui/Skeleton";
import DateNavigator from "@/components/focus/DateNavigator";
import { StreakBadges } from "@/components/focus/StreakBadges";
import { WeeklyPlanEditor, WeeklyPlanDisplay } from "@/components/weekly-plan";
import Greeting from "@/components/focus/Greeting";
import RemindersNudge from "@/components/RemindersNudge";
import Celebration from "@/components/focus/Celebration";
import { motion } from "framer-motion";
import { staggerContainer, staggerItem, pageEnter } from "@/lib/motion";
import QuickLogModal from "@/components/focus/QuickLogModal";

import ProgressSummaryCard from "./_components/ProgressSummaryCard";
import RepExerciseCard from "./_components/RepExerciseCard";
import WorkoutCard from "./_components/WorkoutCard";
import RestDayCard from "./_components/RestDayCard";
import FocusEmptyState from "./_components/FocusEmptyState";
import { useFocusPage } from "./_lib/useFocusPage";

// ── Inline SVG icons for workout cards ──

const GymIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 7.5h-.75a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h.75m10.5-9h.75a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-.75M6.75 7.5v9m10.5-9v9m-10.5-4.5h10.5" />
  </svg>
);

const RunIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 0 1-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 0 0 6.16-12.12A14.98 14.98 0 0 0 9.631 8.41m5.96 5.96a14.926 14.926 0 0 1-5.841 2.58m-.119-8.54a6 6 0 0 0-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 0 0-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 0 1-2.448-2.448 14.9 14.9 0 0 1 .06-.312m-2.24 2.39a4.493 4.493 0 0 0-1.757 4.306 4.493 4.493 0 0 0 4.306-1.758M16.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z" />
  </svg>
);

export default function FocusPage() {
  const router = useRouter();
  const f = useFocusPage();

  if (f.isLoading) {
    return <FocusSkeleton />;
  }

  return (
    <motion.div className="space-y-5" variants={pageEnter} initial="hidden" animate="show">
      <Celebration trigger={f.showCelebration && f.isToday} dateStr={f.selectedDate} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Greeting email={f.user?.email} firstName={f.profileFirstName} />
          <h1 className="text-2xl font-bold tracking-tight">Today</h1>
          {f.isToday && f.season?.explicit && (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              Season {f.season.seasonNumber}
              {f.season.seasonName ? ` · ${f.season.seasonName}` : ""} · Day{" "}
              {f.seasonDay}
            </p>
          )}
        </div>
        <DateNavigator
          selectedDate={f.selectedDate}
          onPrevious={f.goToPreviousDay}
          onNext={f.goToNextDay}
          onToday={f.goToToday}
          canGoPrev={f.canGoPrev}
          canGoNext={f.canGoNext}
          isToday={f.isToday}
        />
      </div>

      {/* Streak Badges */}
      {f.isToday && (f.hasRepGoals || f.hasWorkoutSchedule) && (
        <StreakBadges
          repsStreak={f.repsStreak}
          workoutStreak={f.workoutStreak}
          todayRepsComplete={f.todayRepsComplete}
          todayWorkoutComplete={f.todayWorkoutComplete}
          hasRepGoals={f.hasRepGoals}
          hasWorkoutSchedule={f.hasWorkoutSchedule}
        />
      )}

      {/* Reminder nudge */}
      {f.isToday && <RemindersNudge />}

      {/* Weekly Plan Strip */}
      <WeeklyPlanDisplay
        weekStart={f.weekStart}
        plan={f.effectiveWeekPlan}
        selectedDayIndex={f.selectedDayOfWeek}
        isCustomized={f.isWeekCustomized}
        onEditClick={() => f.setShowPlanEditor(true)}
        onDayClick={f.goToWeekDay}
      />

      {f.hasAnyGoals ? (
        <>
          <ProgressSummaryCard
            completedItems={f.completedItems}
            totalItems={f.totalItems}
            overallProgress={f.overallProgress}
            allComplete={f.allComplete}
            isFutureDate={f.isFutureDate}
            isToday={f.isToday}
          />

          {/* Goals Cards */}
          <motion.div className="space-y-3" variants={staggerContainer} initial="hidden" animate="show">

            {f.exercisesWithGoals.length > 0 && (
              <motion.p variants={staggerItem} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
                Reps
              </motion.p>
            )}

            {f.exercisesWithGoals.map((exercise) => (
              <RepExerciseCard
                key={exercise.id}
                exercise={exercise}
                isFutureDate={f.isFutureDate}
                onNavigate={() => router.push(`/log/reps/${exercise.id}`)}
                onQuickReps={f.handleQuickReps}
              />
            ))}

            {(f.showGymItem || f.showRunItem || f.showActivityItem) && (
              <motion.p variants={staggerItem} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1 pt-1">
                Workouts
              </motion.p>
            )}

            {f.showGymItem && (
              <WorkoutCard
                label="Gym"
                icon={<GymIcon className={`h-5 w-5 ${!f.isFutureDate && f.todayHasGym ? "text-green-600 dark:text-green-400" : "text-purple-600 dark:text-purple-400"}`} />}
                accentColor="purple"
                isCompleted={f.todayHasGym}
                isFutureDate={f.isFutureDate}
                tapVerb="session"
                onTap={() => f.setQuickLogType("gym")}
              />
            )}

            {f.showRunItem && (
              <WorkoutCard
                label="Running"
                icon={<RunIcon className={`h-5 w-5 ${!f.isFutureDate && f.todayHasRun ? "text-green-600 dark:text-green-400" : "text-emerald-600 dark:text-emerald-400"}`} />}
                accentColor="emerald"
                isCompleted={f.todayHasRun}
                isFutureDate={f.isFutureDate}
                tapVerb="run"
                onTap={() => f.setQuickLogType("run")}
              />
            )}

            {f.showActivityItem && (
              <WorkoutCard
                label={
                  f.scheduledActivities.length > 0 && f.scheduledActivities[0].name
                    ? f.scheduledActivities[0].name
                    : "Activity"
                }
                icon={f.activityIconResolved}
                accentColor="sky"
                isCompleted={f.todayHasActivity}
                isFutureDate={f.isFutureDate}
                tapVerb="activity"
                onTap={() => f.setQuickLogType("activity")}
              />
            )}

            {f.isRestDay && !f.isFutureDate && f.workoutItemCount === 0 && <RestDayCard />}
          </motion.div>
        </>
      ) : (
        <FocusEmptyState onSetupPlan={() => f.setShowPlanEditor(true)} />
      )}

      {/* Quick Log Modal */}
      {f.quickLogType && (
        <QuickLogModal
          type={f.quickLogType}
          date={f.selectedDate}
          activityName={
            f.quickLogType === "activity" && f.scheduledActivities.length > 0
              ? f.scheduledActivities[0].name || undefined
              : undefined
          }
          activityIcon={
            f.quickLogType === "activity" && f.scheduledActivities.length > 0
              ? f.activityIconResolved
              : undefined
          }
          onSave={f.handleQuickLog}
          onClose={() => f.setQuickLogType(null)}
        />
      )}

      {/* Weekly Plan Editor Modal */}
      {f.showPlanEditor && (
        <WeeklyPlanEditor
          weekStart={f.weekStart}
          currentPlan={f.effectiveWeekPlan}
          isCustomized={f.isWeekCustomized}
          onSave={f.savePlan}
          onRevert={f.revertToTemplate}
          onClose={async () => {
            await f.refresh();
            f.setShowPlanEditor(false);
          }}
        />
      )}
    </motion.div>
  );
}
