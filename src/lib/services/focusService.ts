import {
  exerciseRepository,
  goalsRepository,
  dailyTotalsRepository,
  fitnessGoalsRepository,
  gymSessionRepository,
  runRepository,
  activityRepository,
  weeklyPlansRepository,
} from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import { goalsService } from "./goalsService";
import { weeklyPlanService } from "./weeklyPlanService";
import type { Exercise, Goal, FitnessGoal, GoalType, DayPlansArray, DayPlan, PlanItem } from "@/lib/schemas";
import { DEFAULT_WEEK_TEMPLATE, dayHasType } from "@/lib/schemas";

export interface ExerciseWithProgress extends Exercise {
  todayReps: number;
  yearReps: number;
  goal: Goal | null;
  dailyGoal: number;
}

export interface FocusData {
  exercises: ExerciseWithProgress[];
  fitnessGoals: FitnessGoal[];
  weeklyGymDays: number;
  weeklyRunDays: number;
  todayHasGym: boolean;
  todayHasRun: boolean;
  todayHasActivity: boolean;
  // Legacy combined streak (for backward compat)
  currentStreak: number;
  todayGoalComplete: boolean;
  // New separate streaks
  repsStreak: number;
  workoutStreak: number;
  todayRepsComplete: boolean;
  todayWorkoutComplete: boolean;
  // Weekly plan data - now array of arrays
  effectiveWeekPlan: DayPlansArray;
  isWeekCustomized: boolean;
  todayDayPlan: DayPlan;
  // Legacy reschedules (for backward compat)
  weeklyReschedules: Array<{
    goal_type: GoalType;
    original_day: number;
    new_day: number;
  }>;
}

class FocusServiceClass {
  async getFocusData(
    userId: string,
    targetDate: string,
    localDate: string,
    daysLeft: number,
    userStartDate: string
  ): Promise<Result<FocusData>> {
    const currentYear = new Date().getFullYear();
    const weekStart = this.getWeekStartDate(targetDate);
    const targetDayOfWeek = this.getDayOfWeek(targetDate);

    // Fetch all data in parallel
    const [
      exercisesResult,
      goalsResult,
      todayRepsResult,
      yearRepsResult,
      fitnessGoalsResult,
      gymResult,
      runResult,
      activityResult,
      weeklyPlanResult,
    ] = await Promise.all([
      exerciseRepository.findByUserId(userId),
      goalsRepository.findByYear(userId, currentYear),
      dailyTotalsRepository.findByDate(userId, targetDate),
      dailyTotalsRepository.findByLogDateRange(userId, {
        start: `${currentYear}-01-01`,
        end: `${currentYear}-12-31`,
      }),
      fitnessGoalsRepository.findByYear(userId, currentYear),
      gymSessionRepository.findByDate(userId, targetDate),
      runRepository.findByDate(userId, targetDate),
      activityRepository.findByDate(userId, targetDate),
      weeklyPlanService.getEffectivePlan(userId, weekStart),
    ]);

    // Check for errors
    if (exercisesResult.error) return { data: null, error: exercisesResult.error };
    if (goalsResult.error) return { data: null, error: goalsResult.error };
    if (todayRepsResult.error) return { data: null, error: todayRepsResult.error };
    if (yearRepsResult.error) return { data: null, error: yearRepsResult.error };
    if (fitnessGoalsResult.error) return { data: null, error: fitnessGoalsResult.error };
    if (gymResult.error) return { data: null, error: gymResult.error };
    if (runResult.error) return { data: null, error: runResult.error };
    if (activityResult.error) return { data: null, error: activityResult.error };
    if (weeklyPlanResult.error) return { data: null, error: weeklyPlanResult.error };

    // Create maps for quick lookup
    const goalMap = new Map<string, Goal>();
    goalsResult.data.forEach((goal) => goalMap.set(goal.exercise_id, goal));

    const todayRepsMap = new Map<string, number>();
    todayRepsResult.data.forEach((row) => {
      todayRepsMap.set(row.exercise_id, (todayRepsMap.get(row.exercise_id) || 0) + row.reps);
    });

    const yearRepsMap = new Map<string, number>();
    yearRepsResult.data.forEach((row) => {
      yearRepsMap.set(row.exercise_id, (yearRepsMap.get(row.exercise_id) || 0) + row.reps);
    });

    // Calculate exercises with progress
    const exercises: ExerciseWithProgress[] = exercisesResult.data.map((exercise) => {
      const goal = goalMap.get(exercise.id) || null;
      const yearReps = yearRepsMap.get(exercise.id) || 0;
      const todayReps = todayRepsMap.get(exercise.id) || 0;

      let dailyGoal = 0;
      if (goal) {
        dailyGoal = goalsService.calculateDailyGoal(goal.goal_reps, yearReps, daysLeft);
      }

      return { ...exercise, todayReps, yearReps, goal, dailyGoal };
    });

    // Check if target date has gym, run, or activity session
    const todayHasGym = gymResult.data !== null;
    const todayHasRun = runResult.data.length > 0;
    const todayHasActivity = activityResult.data.length > 0;

    // Get effective week plan - now array of arrays
    const effectiveWeekPlan = weeklyPlanResult.data.plan;
    const isWeekCustomized = weeklyPlanResult.data.isCustomized;
    const todayDayPlan = effectiveWeekPlan[targetDayOfWeek];

    // Get fitness goals for backward compat
    const fitnessGoals = fitnessGoalsResult.data;

    // Empty reschedules for backward compat (we're moving to weekly_plans)
    const weeklyReschedules: Array<{ goal_type: GoalType; original_day: number; new_day: number }> = [];

    // Calculate exercises with goals
    const exercisesWithGoals = exercises.filter((e) => e.goal !== null);

    // Check if today's reps are complete
    const allExerciseGoalsMet = exercisesWithGoals.every(
      (e) => e.dailyGoal <= 0 || e.todayReps >= e.dailyGoal
    );
    const hasRepGoals = exercisesWithGoals.some((e) => e.dailyGoal > 0);
    const todayRepsComplete = !hasRepGoals || allExerciseGoalsMet;

    // Check if today's workout is complete based on day plan
    const todayWorkoutComplete = this.isDayPlanComplete(
      todayDayPlan,
      todayHasGym,
      todayHasRun,
      todayHasActivity,
      activityResult.data // Pass logged activities to check specific types
    );

    // Legacy combined goal complete check
    const hasAnyGoals = hasRepGoals || todayDayPlan.length > 0;
    const todayGoalComplete = hasAnyGoals && todayRepsComplete && todayWorkoutComplete;

    // Calculate separate streaks
    const [repsStreakResult, workoutStreakResult] = await Promise.all([
      this.calculateRepsStreak(userId, localDate, userStartDate, exercisesWithGoals),
      this.calculateWorkoutStreak(userId, localDate, userStartDate),
    ]);

    const repsStreak = repsStreakResult.error ? 0 : repsStreakResult.data;
    const workoutStreak = workoutStreakResult.error ? 0 : workoutStreakResult.data;

    // Combined streak is minimum of both (for backward compat)
    const currentStreak = Math.min(repsStreak, workoutStreak);

    return {
      data: {
        exercises,
        fitnessGoals,
        weeklyGymDays: todayHasGym ? 1 : 0,
        weeklyRunDays: todayHasRun ? 1 : 0,
        todayHasGym,
        todayHasRun,
        todayHasActivity,
        currentStreak,
        todayGoalComplete,
        repsStreak,
        workoutStreak,
        todayRepsComplete,
        todayWorkoutComplete,
        effectiveWeekPlan,
        isWeekCustomized,
        todayDayPlan,
        weeklyReschedules,
      },
      error: null,
    };
  }

  /**
   * Check if day plan is complete based on logged workouts
   * Each item in the day plan must be satisfied
   */
  private isDayPlanComplete(
    dayPlan: DayPlan,
    hasGym: boolean,
    hasRun: boolean,
    hasActivity: boolean,
    loggedActivities?: Array<{ activity_type_id: string | null; activity_type: string }>
  ): boolean {
    // Empty day plan (rest day) is always complete
    if (dayPlan.length === 0) return true;

    // Check each item in the day plan
    for (const item of dayPlan) {
      if (!this.isPlanItemComplete(item, hasGym, hasRun, hasActivity, loggedActivities)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Check if a single plan item is complete
   */
  private isPlanItemComplete(
    item: PlanItem,
    hasGym: boolean,
    hasRun: boolean,
    hasActivity: boolean,
    loggedActivities?: Array<{ activity_type_id: string | null; activity_type: string }>
  ): boolean {
    switch (item.type) {
      case "gym":
        return hasGym;
      case "run":
        return hasRun;
      case "activity":
        // If specific activity type is required, check for it
        if (item.activity_type_id && loggedActivities) {
          return loggedActivities.some(
            (a) => a.activity_type_id === item.activity_type_id || a.activity_type === item.name
          );
        }
        // Generic activity - any activity counts
        return hasActivity;
      default:
        return true;
    }
  }

  /**
   * Calculate reps streak independently
   */
  private async calculateRepsStreak(
    userId: string,
    localDate: string,
    userStartDate: string,
    exercisesWithGoals: ExerciseWithProgress[]
  ): Promise<Result<number>> {
    // If no rep goals, streak is effectively infinite (return high number)
    const totalDailyRepsRequired = exercisesWithGoals.reduce((sum, e) => sum + e.dailyGoal, 0);
    const hasRepGoals = exercisesWithGoals.length > 0 && totalDailyRepsRequired > 0;

    if (!hasRepGoals) {
      // No rep goals = don't count reps streak
      return { data: 0, error: null };
    }

    // Fetch historical rep data (last 60 days)
    const sixtyDaysAgo = this.getDateMinusDays(localDate, 60);
    const historicalRepsResult = await dailyTotalsRepository.findByLogDateRange(userId, {
      start: sixtyDaysAgo,
      end: localDate,
    });

    if (historicalRepsResult.error) {
      return { data: null, error: historicalRepsResult.error };
    }

    // Build daily total reps map
    const dailyTotalReps = new Map<string, number>();
    historicalRepsResult.data.forEach((row) => {
      dailyTotalReps.set(row.log_date, (dailyTotalReps.get(row.log_date) || 0) + row.reps);
    });

    // Check if reps goal met on a date
    const isRepsCompleteOnDate = (dateStr: string): boolean => {
      if (dateStr < userStartDate) return false;
      const totalReps = dailyTotalReps.get(dateStr) || 0;
      return totalReps >= totalDailyRepsRequired;
    };

    return this.countStreakBackward(localDate, userStartDate, isRepsCompleteOnDate);
  }

  /**
   * Calculate workout streak independently using weekly plans
   */
  private async calculateWorkoutStreak(
    userId: string,
    localDate: string,
    userStartDate: string
  ): Promise<Result<number>> {
    // Fetch historical workout data and weekly plans (last 60 days)
    const sixtyDaysAgo = this.getDateMinusDays(localDate, 60);

    const [
      historicalGym,
      historicalRuns,
      historicalActivities,
      weeklyPlansResult,
      defaultTemplateResult,
    ] = await Promise.all([
      gymSessionRepository.getSessionDates(userId, { start: sixtyDaysAgo, end: localDate }),
      runRepository.getRunDates(userId, { start: sixtyDaysAgo, end: localDate }),
      activityRepository.getActivityDates(userId, { start: sixtyDaysAgo, end: localDate }),
      weeklyPlansRepository.getWeekPlansMap(userId, sixtyDaysAgo, localDate),
      weeklyPlanService.getDefaultTemplate(userId),
    ]);

    if (historicalGym.error) return { data: null, error: historicalGym.error };
    if (historicalRuns.error) return { data: null, error: historicalRuns.error };
    if (historicalActivities.error) return { data: null, error: historicalActivities.error };
    if (weeklyPlansResult.error) return { data: null, error: weeklyPlansResult.error };
    if (defaultTemplateResult.error) return { data: null, error: defaultTemplateResult.error };

    const gymDaysSet = new Set(historicalGym.data);
    const runDaysSet = new Set(historicalRuns.data);
    const activityDaysSet = new Set(historicalActivities.data);
    const weeklyPlans = weeklyPlansResult.data;
    const defaultTemplate = defaultTemplateResult.data;

    // Helper to get day plan for a date
    const getDayPlanForDate = (dateStr: string): DayPlan => {
      const weekStart = this.getWeekStartDate(dateStr);
      const dayOfWeek = this.getDayOfWeek(dateStr);
      const weekPlan = weeklyPlans.get(weekStart);
      return weekPlan ? weekPlan[dayOfWeek] : defaultTemplate[dayOfWeek];
    };

    // Check if workout goal met on a date
    const isWorkoutCompleteOnDate = (dateStr: string): boolean => {
      if (dateStr < userStartDate) return false;

      const dayPlan = getDayPlanForDate(dateStr);
      const hasGym = gymDaysSet.has(dateStr);
      const hasRun = runDaysSet.has(dateStr);
      const hasActivity = activityDaysSet.has(dateStr);

      return this.isDayPlanComplete(dayPlan, hasGym, hasRun, hasActivity);
    };

    return this.countStreakBackward(localDate, userStartDate, isWorkoutCompleteOnDate);
  }

  /**
   * Count streak backward from today
   */
  private countStreakBackward(
    localDate: string,
    userStartDate: string,
    isCompleteOnDate: (dateStr: string) => boolean
  ): Result<number> {
    let streak = 0;
    const today = localDate;
    const yesterday = this.getPreviousDate(today);

    const todayComplete = isCompleteOnDate(today);
    const yesterdayComplete = isCompleteOnDate(yesterday);

    if (todayComplete || yesterdayComplete) {
      streak = todayComplete ? 1 : 0;
      let checkDate = todayComplete ? today : yesterday;

      if (!todayComplete && yesterdayComplete) {
        streak = 1;
      }

      // Count backwards
      while (true) {
        const prevDateStr = this.getPreviousDate(checkDate);
        if (prevDateStr < userStartDate) break;
        if (isCompleteOnDate(prevDateStr)) {
          streak++;
          checkDate = prevDateStr;
        } else {
          break;
        }
      }
    }

    return { data: streak, error: null };
  }

  private getWeekStartDate(dateStr: string): string {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    // Week starts on MONDAY (consistent with useLocalDate.ts)
    const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    date.setDate(date.getDate() - daysToSubtract);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  private getDayOfWeek(dateStr: string): number {
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).getDay();
  }

  private getPreviousDate(dateStr: string): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  private getDateMinusDays(dateStr: string, days: number): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
}

export const focusService = new FocusServiceClass();
