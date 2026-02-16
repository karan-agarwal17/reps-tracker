import {
  dailyTotalsRepository,
  gymSessionRepository,
  runRepository,
  activityRepository
} from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type { DateRange } from "@/lib/schemas";

export interface DashboardStats {
  reps: number;
  gym: number;
  runs: { count: number; totalMiles: number };
  activities: number;
}

class DashboardServiceClass {
  async getStats(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<DashboardStats>> {
    const [repsResult, gymResult, runsResult, activitiesResult] = await Promise.all([
      dailyTotalsRepository.getTotalReps(userId, dateRange),
      gymSessionRepository.countUniqueDays(userId, dateRange),
      this.getRunStats(userId, dateRange),
      activityRepository.countByDateRange(userId, dateRange),
    ]);

    if (repsResult.error) return { data: null, error: repsResult.error };
    if (gymResult.error) return { data: null, error: gymResult.error };
    if (runsResult.error) return { data: null, error: runsResult.error };
    if (activitiesResult.error) return { data: null, error: activitiesResult.error };

    return {
      data: {
        reps: repsResult.data,
        gym: gymResult.data,
        runs: runsResult.data,
        activities: activitiesResult.data,
      },
      error: null,
    };
  }

  private async getRunStats(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<{ count: number; totalMiles: number }>> {
    const [countResult, milesResult] = await Promise.all([
      runRepository.countUniqueDays(userId, dateRange),
      runRepository.getTotalMiles(userId, dateRange),
    ]);

    if (countResult.error) return { data: null, error: countResult.error };
    if (milesResult.error) return { data: null, error: milesResult.error };

    return {
      data: {
        count: countResult.data,
        totalMiles: milesResult.data,
      },
      error: null,
    };
  }

  async getDayStats(userId: string, date: string): Promise<Result<DashboardStats>> {
    return this.getStats(userId, { start: date, end: date });
  }

  async getWeekStats(
    userId: string,
    weekStart: string,
    currentDate: string
  ): Promise<Result<DashboardStats>> {
    return this.getStats(userId, { start: weekStart, end: currentDate });
  }

  async getMonthStats(
    userId: string,
    year: number,
    month: number,
    currentDate: string
  ): Promise<Result<DashboardStats>> {
    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
    return this.getStats(userId, { start: monthStart, end: currentDate });
  }
}

export const dashboardService = new DashboardServiceClass();
