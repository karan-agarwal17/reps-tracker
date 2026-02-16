import {
  exerciseRepository,
  goalsRepository,
  dailyTotalsRepository,
  fitnessGoalsRepository,
  gymSessionRepository,
  runRepository,
  weeklyReschedulesRepository,
} from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import { goalsService } from "./goalsService";
import { fitnessGoalsService } from "./fitnessGoalsService";
import type { Exercise, Goal, FitnessGoal, GoalType } from "@/lib/schemas";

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
  currentStreak: number;
  todayGoalComplete: boolean;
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

    // Fetch all data in parallel
    const [
      exercisesResult,
      goalsResult,
      todayRepsResult,
      yearRepsResult,
      fitnessGoalsResult,
      gymResult,
      runResult,
      reschedulesResult,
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
      weeklyReschedulesRepository.findByWeek(userId, weekStart),
    ]);

    // Check for errors
    if (exercisesResult.error) return { data: null, error: exercisesResult.error };
    if (goalsResult.error) return { data: null, error: goalsResult.error };
    if (todayRepsResult.error) return { data: null, error: todayRepsResult.error };
    if (yearRepsResult.error) return { data: null, error: yearRepsResult.error };
    if (fitnessGoalsResult.error) return { data: null, error: fitnessGoalsResult.error };
    if (gymResult.error) return { data: null, error: gymResult.error };
    if (runResult.error) return { data: null, error: runResult.error };
    if (reschedulesResult.error) return { data: null, error: reschedulesResult.error };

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

    // Check if target date has gym or run session
    const todayHasGym = gymResult.data !== null;
    const todayHasRun = runResult.data.length > 0;

    // Get gym/run schedules for streak calculation
    const fitnessGoals = fitnessGoalsResult.data;
    const gymGoal = fitnessGoals.find((g) => g.goal_type === "gym");
    const runGoal = fitnessGoals.find((g) => g.goal_type === "run");
    const gymScheduledDays = gymGoal?.scheduled_days || [];
    const runScheduledDays = runGoal?.scheduled_days || [];

    // Get reschedules for the week
    const weeklyReschedules = reschedulesResult.data.map((r) => ({
      goal_type: r.goal_type as GoalType,
      original_day: r.original_day,
      new_day: r.new_day,
    }));

    // Check if today's goals are complete
    const todayDayOfWeek = new Date().getDay();

    // Apply reschedules to check if gym/run is scheduled today
    const gymReschedules = weeklyReschedules.filter((r) => r.goal_type === "gym");
    const runReschedules = weeklyReschedules.filter((r) => r.goal_type === "run");

    const isGymScheduledToday = fitnessGoalsService.isDayScheduled(
      todayDayOfWeek,
      gymScheduledDays,
      gymReschedules
    );
    const isRunScheduledToday = fitnessGoalsService.isDayScheduled(
      todayDayOfWeek,
      runScheduledDays,
      runReschedules
    );

    // Calculate if all today's goals are complete
    const exercisesWithGoals = exercises.filter((e) => e.goal !== null);
    const allExerciseGoalsMet = exercisesWithGoals.every(
      (e) => e.dailyGoal <= 0 || e.todayReps >= e.dailyGoal
    );
    const gymGoalMet = !isGymScheduledToday || todayHasGym;
    const runGoalMet = !isRunScheduledToday || todayHasRun;

    const hasAnyGoals =
      exercisesWithGoals.length > 0 || isGymScheduledToday || isRunScheduledToday;
    const todayGoalComplete =
      hasAnyGoals && allExerciseGoalsMet && gymGoalMet && runGoalMet;

    // Calculate streak
    const streakResult = await this.calculateStreak(
      userId,
      localDate,
      userStartDate,
      gymScheduledDays,
      runScheduledDays,
      exercisesWithGoals,
      daysLeft
    );

    return {
      data: {
        exercises,
        fitnessGoals,
        weeklyGymDays: todayHasGym ? 1 : 0,
        weeklyRunDays: todayHasRun ? 1 : 0,
        todayHasGym,
        todayHasRun,
        currentStreak: streakResult.error ? 0 : streakResult.data,
        todayGoalComplete,
        weeklyReschedules,
      },
      error: null,
    };
  }

  private async calculateStreak(
    userId: string,
    localDate: string,
    userStartDate: string,
    gymScheduledDays: number[],
    runScheduledDays: number[],
    exercisesWithGoals: ExerciseWithProgress[],
    daysLeft: number
  ): Promise<Result<number>> {
    // Fetch historical data for streak calculation (last 60 days)
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    const sixtyDaysAgoStr = `${sixtyDaysAgo.getFullYear()}-${String(
      sixtyDaysAgo.getMonth() + 1
    ).padStart(2, "0")}-${String(sixtyDaysAgo.getDate()).padStart(2, "0")}`;

    const [historicalGym, historicalRuns, historicalReps] = await Promise.all([
      gymSessionRepository.getSessionDates(userId, { start: sixtyDaysAgoStr, end: localDate }),
      runRepository.getRunDates(userId, { start: sixtyDaysAgoStr, end: localDate }),
      dailyTotalsRepository.findByLogDateRange(userId, { start: sixtyDaysAgoStr, end: localDate }),
    ]);

    if (historicalGym.error) return { data: null, error: historicalGym.error };
    if (historicalRuns.error) return { data: null, error: historicalRuns.error };
    if (historicalReps.error) return { data: null, error: historicalReps.error };

    // Build sets for quick lookup
    const gymDaysSet = new Set(historicalGym.data);
    const runDaysSet = new Set(historicalRuns.data);

    // Build daily reps map
    const dailyRepsMap = new Map<string, Map<string, number>>();
    historicalReps.data.forEach((row) => {
      if (!dailyRepsMap.has(row.log_date)) {
        dailyRepsMap.set(row.log_date, new Map());
      }
      const dayMap = dailyRepsMap.get(row.log_date)!;
      dayMap.set(row.exercise_id, (dayMap.get(row.exercise_id) || 0) + row.reps);
    });

    // Calculate total daily reps required
    const totalDailyRepsRequired = exercisesWithGoals.reduce((sum, e) => sum + e.dailyGoal, 0);
    const hasRepGoals = exercisesWithGoals.length > 0 && totalDailyRepsRequired > 0;

    // Helper to check if a date has all goals completed
    const isGoalCompletedOnDate = (dateStr: string): boolean => {
      if (dateStr < userStartDate) return false;

      const [y, m, d] = dateStr.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      const dayOfWeek = date.getDay();

      // Check gym if scheduled
      const gymScheduledForDay = gymScheduledDays.includes(dayOfWeek);
      const gymDoneOnDay = gymDaysSet.has(dateStr);
      if (gymScheduledForDay && !gymDoneOnDay) return false;

      // Check run if scheduled
      const runScheduledForDay = runScheduledDays.includes(dayOfWeek);
      const runDoneOnDay = runDaysSet.has(dateStr);
      if (runScheduledForDay && !runDoneOnDay) return false;

      // Check rep goals
      if (hasRepGoals) {
        const dayRepsMap = dailyRepsMap.get(dateStr);
        const totalRepsOnDay = dayRepsMap
          ? Array.from(dayRepsMap.values()).reduce((sum, reps) => sum + reps, 0)
          : 0;
        if (totalRepsOnDay < totalDailyRepsRequired) return false;
      }

      // Only count if there are scheduled goals
      const hasScheduledGoals = gymScheduledForDay || runScheduledForDay || hasRepGoals;
      return hasScheduledGoals;
    };

    // Calculate current streak
    let currentStreak = 0;
    const today = localDate;

    const getPreviousDate = (dateStr: string): string => {
      const [y, m, d] = dateStr.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      date.setDate(date.getDate() - 1);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };

    const yesterday = getPreviousDate(today);
    const todayComplete = isGoalCompletedOnDate(today);
    const yesterdayComplete = isGoalCompletedOnDate(yesterday);

    if (todayComplete || yesterdayComplete) {
      currentStreak = todayComplete ? 1 : 0;
      let checkDate = todayComplete ? today : yesterday;
      if (!todayComplete && yesterdayComplete) {
        currentStreak = 1;
      }

      // Count backwards
      while (true) {
        const prevDateStr = getPreviousDate(checkDate);
        if (isGoalCompletedOnDate(prevDateStr)) {
          currentStreak++;
          checkDate = prevDateStr;
        } else {
          break;
        }
      }
    }

    return { data: currentStreak, error: null };
  }

  private getWeekStartDate(dateStr: string): string {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const dayOfWeek = date.getDay();
    const diff = date.getDate() - dayOfWeek;
    const weekStart = new Date(date.setDate(diff));
    return `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, "0")}-${String(weekStart.getDate()).padStart(2, "0")}`;
  }
}

export const focusService = new FocusServiceClass();
