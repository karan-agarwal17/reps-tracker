import {
  dailyTotalsRepository,
  gymSessionRepository,
  runRepository,
  activityRepository,
  exerciseRepository,
  goalsRepository,
  fitnessGoalsRepository,
} from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import { RepositoryError } from "@/lib/repositories/errors";
import { goalsService } from "./goalsService";
import { supabase } from "@/lib/supabase/client";
import type { Exercise, Goal, FitnessGoal, DateRange } from "@/lib/schemas";

export interface CalendarDayData {
  reps: number;
  gym: boolean;
  run: { count: number; miles: number };
  activity: number;
}

export interface MonthStats {
  gymSessions: number;
  totalMiles: number;
  activities: number;
  totalReps: number;
}

export interface ProgressCalendarData {
  calendarData: Record<string, CalendarDayData>;
  monthStats: MonthStats;
}

export interface ExerciseWithProgress extends Exercise {
  weekReps: number;
  monthReps: number;
  yearReps: number;
  goal: Goal | null;
  dailyGoal: number;
  weeklyTarget: number;
}

export interface ProgressGoalsData {
  exercises: ExerciseWithProgress[];
  fitnessGoals: FitnessGoal[];
  weeklyGymDays: number;
  weeklyRunDays: number;
  monthlyGymDays: number;
  monthlyRunDays: number;
  yearlyGymDays: number;
  yearlyRunDays: number;
}

class ProgressServiceClass {
  async getCalendarData(
    userId: string,
    year: number,
    month: number
  ): Promise<Result<ProgressCalendarData>> {
    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const monthEnd = `${year}-${String(month).padStart(2, "0")}-${lastDay}`;
    const dateRange: DateRange = { start: monthStart, end: monthEnd };

    const [repsResult, gymResult, runsResult, activitiesResult] = await Promise.all([
      dailyTotalsRepository.findByLogDateRange(userId, dateRange),
      gymSessionRepository.getSessionDates(userId, dateRange),
      runRepository.findByRunDateRange(userId, dateRange),
      activityRepository.getActivityDates(userId, dateRange),
    ]);

    if (repsResult.error) return { data: null, error: repsResult.error };
    if (gymResult.error) return { data: null, error: gymResult.error };
    if (runsResult.error) return { data: null, error: runsResult.error };
    if (activitiesResult.error) return { data: null, error: activitiesResult.error };

    const calendarData: Record<string, CalendarDayData> = {};

    // Process reps
    repsResult.data.forEach((row) => {
      if (!calendarData[row.log_date]) {
        calendarData[row.log_date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
      }
      calendarData[row.log_date].reps += row.reps;
    });

    // Process gym
    gymResult.data.forEach((date) => {
      if (!calendarData[date]) {
        calendarData[date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
      }
      calendarData[date].gym = true;
    });

    // Process runs
    runsResult.data.forEach((run) => {
      if (!calendarData[run.run_date]) {
        calendarData[run.run_date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
      }
      calendarData[run.run_date].run.count++;
      calendarData[run.run_date].run.miles += Number(run.distance_miles);
    });

    // Process activities
    activitiesResult.data.forEach((date) => {
      if (!calendarData[date]) {
        calendarData[date] = { reps: 0, gym: false, run: { count: 0, miles: 0 }, activity: 0 };
      }
      calendarData[date].activity++;
    });

    // Calculate month stats
    const monthStats: MonthStats = {
      gymSessions: gymResult.data.length,
      totalMiles: runsResult.data.reduce((sum, r) => sum + Number(r.distance_miles), 0),
      activities: activitiesResult.data.length,
      totalReps: repsResult.data.reduce((sum, r) => sum + r.reps, 0),
    };

    return { data: { calendarData, monthStats }, error: null };
  }

  async getGoalsProgress(
    userId: string,
    localDate: string,
    daysLeft: number
  ): Promise<Result<ProgressGoalsData>> {
    const currentYear = new Date().getFullYear();
    const [year, month] = localDate.split("-").map(Number);
    const weekStart = this.getWeekStartDate(localDate);
    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;

    const [
      exercisesResult,
      goalsResult,
      weekRepsResult,
      monthRepsResult,
      yearRepsResult,
      fitnessGoalsResult,
      weekGymResult,
      monthGymResult,
      yearGymResult,
      weekRunResult,
      monthRunResult,
      yearRunResult,
    ] = await Promise.all([
      exerciseRepository.findByUserId(userId),
      goalsRepository.findByYear(userId, currentYear),
      dailyTotalsRepository.getRepsByExerciseMap(userId, { start: weekStart, end: localDate }),
      dailyTotalsRepository.getRepsByExerciseMap(userId, { start: monthStart, end: localDate }),
      dailyTotalsRepository.getRepsByExerciseMap(userId, { start: `${currentYear}-01-01`, end: `${currentYear}-12-31` }),
      fitnessGoalsRepository.findByYear(userId, currentYear),
      gymSessionRepository.countUniqueDays(userId, { start: weekStart, end: localDate }),
      gymSessionRepository.countUniqueDays(userId, { start: monthStart, end: localDate }),
      gymSessionRepository.countUniqueDays(userId, { start: `${currentYear}-01-01`, end: localDate }),
      runRepository.countUniqueDays(userId, { start: weekStart, end: localDate }),
      runRepository.countUniqueDays(userId, { start: monthStart, end: localDate }),
      runRepository.countUniqueDays(userId, { start: `${currentYear}-01-01`, end: localDate }),
    ]);

    if (exercisesResult.error) return { data: null, error: exercisesResult.error };
    if (goalsResult.error) return { data: null, error: goalsResult.error };
    if (weekRepsResult.error) return { data: null, error: weekRepsResult.error };
    if (monthRepsResult.error) return { data: null, error: monthRepsResult.error };
    if (yearRepsResult.error) return { data: null, error: yearRepsResult.error };
    if (fitnessGoalsResult.error) return { data: null, error: fitnessGoalsResult.error };
    if (weekGymResult.error) return { data: null, error: weekGymResult.error };
    if (monthGymResult.error) return { data: null, error: monthGymResult.error };
    if (yearGymResult.error) return { data: null, error: yearGymResult.error };
    if (weekRunResult.error) return { data: null, error: weekRunResult.error };
    if (monthRunResult.error) return { data: null, error: monthRunResult.error };
    if (yearRunResult.error) return { data: null, error: yearRunResult.error };

    const goalMap = new Map<string, Goal>();
    goalsResult.data.forEach((g) => goalMap.set(g.exercise_id, g));

    const exercises: ExerciseWithProgress[] = exercisesResult.data.map((exercise) => {
      const goal = goalMap.get(exercise.id) || null;
      const yearReps = yearRepsResult.data[exercise.id] || 0;
      const dailyGoal = goal
        ? goalsService.calculateDailyGoal(goal.goal_reps, yearReps, daysLeft)
        : 0;

      return {
        ...exercise,
        weekReps: weekRepsResult.data[exercise.id] || 0,
        monthReps: monthRepsResult.data[exercise.id] || 0,
        yearReps,
        goal,
        dailyGoal,
        weeklyTarget: dailyGoal * 7,
      };
    });

    return {
      data: {
        exercises,
        fitnessGoals: fitnessGoalsResult.data,
        weeklyGymDays: weekGymResult.data,
        monthlyGymDays: monthGymResult.data,
        yearlyGymDays: yearGymResult.data,
        weeklyRunDays: weekRunResult.data,
        monthlyRunDays: monthRunResult.data,
        yearlyRunDays: yearRunResult.data,
      },
      error: null,
    };
  }

  async getAllTimeStats(
    userId: string,
    localDate: string,
    fitnessGoals: { goal_type: string; scheduled_days?: number[] | null }[],
    exerciseDailyGoals: { dailyGoal: number }[],
    userStartDate: string
  ): Promise<Result<{
    totalReps: number;
    totalGymSessions: number;
    totalMiles: number;
    totalActivities: number;
    totalRuns: number;
    activeDays: number;
    currentStreak: number;
    bestStreak: number;
    startDate: string | null;
  }>> {
    const [repsRes, gymRes, runsRes, activitiesRes] = await Promise.all([
      supabase.from("daily_totals").select("log_date, exercise_id, reps").eq("user_id", userId),
      supabase.from("gym_sessions").select("session_date").eq("user_id", userId),
      supabase.from("runs").select("run_date, distance_miles").eq("user_id", userId),
      supabase.from("activities").select("activity_date").eq("user_id", userId),
    ]);

    if (repsRes.error) return { data: null, error: RepositoryError.fromSupabaseError(repsRes.error, "daily_totals", "getAllTimeStats") };
    if (gymRes.error) return { data: null, error: RepositoryError.fromSupabaseError(gymRes.error, "gym_sessions", "getAllTimeStats") };
    if (runsRes.error) return { data: null, error: RepositoryError.fromSupabaseError(runsRes.error, "runs", "getAllTimeStats") };
    if (activitiesRes.error) return { data: null, error: RepositoryError.fromSupabaseError(activitiesRes.error, "activities", "getAllTimeStats") };

    const totalReps = repsRes.data?.reduce((sum, r) => sum + r.reps, 0) || 0;
    const totalGymSessions = gymRes.data?.length || 0;
    const totalMiles = runsRes.data?.reduce((sum, r) => sum + Number(r.distance_miles), 0) || 0;
    const totalActivities = activitiesRes.data?.length || 0;
    const totalRuns = runsRes.data?.length || 0;

    // Active days
    const activeDaysSet = new Set<string>();
    repsRes.data?.forEach((r) => { if (r.reps > 0) activeDaysSet.add(r.log_date); });
    gymRes.data?.forEach((r) => activeDaysSet.add(r.session_date));
    runsRes.data?.forEach((r) => activeDaysSet.add(r.run_date));
    activitiesRes.data?.forEach((r) => activeDaysSet.add(r.activity_date));

    // Build lookup sets
    const gymDaysSet = new Set(gymRes.data?.map((r) => r.session_date) || []);
    const runDaysSet = new Set(runsRes.data?.map((r) => r.run_date) || []);

    const gymGoal = fitnessGoals.find((g) => g.goal_type === "gym");
    const runGoal = fitnessGoals.find((g) => g.goal_type === "run");
    const gymScheduledDays = gymGoal?.scheduled_days || [];
    const runScheduledDays = runGoal?.scheduled_days || [];

    const dailyTotalRepsMap = new Map<string, number>();
    repsRes.data?.forEach((r) => {
      dailyTotalRepsMap.set(r.log_date, (dailyTotalRepsMap.get(r.log_date) || 0) + r.reps);
    });

    const exercisesWithGoals = exerciseDailyGoals.filter((e) => e.dailyGoal > 0);
    const hasRepGoals = exercisesWithGoals.length > 0;
    const totalDailyRepsRequired = exercisesWithGoals.reduce((sum, e) => sum + e.dailyGoal, 0);

    const isGoalCompletedOnDate = (dateStr: string): boolean => {
      if (dateStr < userStartDate) return false;
      const [y, m, d] = dateStr.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      const dayOfWeek = date.getDay();

      const gymScheduledForDay = gymScheduledDays.includes(dayOfWeek);
      if (gymScheduledForDay && !gymDaysSet.has(dateStr)) return false;

      const runScheduledForDay = runScheduledDays.includes(dayOfWeek);
      if (runScheduledForDay && !runDaysSet.has(dateStr)) return false;

      if (hasRepGoals) {
        const totalRepsOnDay = dailyTotalRepsMap.get(dateStr) || 0;
        if (totalRepsOnDay < totalDailyRepsRequired) return false;
      }

      return gymScheduledForDay || runScheduledForDay || hasRepGoals;
    };

    const goalCompletedDaysSet = new Set<string>();
    activeDaysSet.forEach((dateStr) => {
      if (isGoalCompletedOnDate(dateStr)) goalCompletedDaysSet.add(dateStr);
    });

    const sortedDates = Array.from(goalCompletedDaysSet).sort();
    let bestStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prevDate = new Date(sortedDates[i - 1]);
        const currDate = new Date(sortedDates[i]);
        const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        tempStreak = diffDays === 1 ? tempStreak + 1 : 1;
      }
      bestStreak = Math.max(bestStreak, tempStreak);
    }

    // Current streak
    const today = localDate;
    const [ty, tm, td] = today.split("-").map(Number);
    const yesterdayDate = new Date(ty, tm - 1, td);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, "0")}-${String(yesterdayDate.getDate()).padStart(2, "0")}`;

    let currentStreak = 0;
    if (isGoalCompletedOnDate(today) || isGoalCompletedOnDate(yesterday)) {
      currentStreak = 1;
      let checkDate = isGoalCompletedOnDate(today) ? today : yesterday;
      while (true) {
        const [cy, cm, cd] = checkDate.split("-").map(Number);
        const d = new Date(cy, cm - 1, cd);
        d.setDate(d.getDate() - 1);
        const prevDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        if (goalCompletedDaysSet.has(prevDateStr)) {
          currentStreak++;
          checkDate = prevDateStr;
        } else {
          break;
        }
      }
    }

    return {
      data: {
        totalReps,
        totalGymSessions,
        totalMiles,
        totalActivities,
        totalRuns,
        activeDays: activeDaysSet.size,
        currentStreak,
        bestStreak,
        startDate: sortedDates.length > 0 ? sortedDates[0] : null,
      },
      error: null,
    };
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
}

export const progressService = new ProgressServiceClass();
