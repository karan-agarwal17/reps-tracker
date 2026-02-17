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
import { goalsService } from "./goalsService";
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
