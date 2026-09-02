// SWR cache key utilities

export const cacheKeys = {
  gymSessions: (userId: string, start: string, end: string) =>
    `gym-sessions-${userId}-${start}-${end}`,
  runs: (userId: string, start: string, end: string) =>
    `runs-${userId}-${start}-${end}`,
  activities: (userId: string, start: string, end: string) =>
    `activities-${userId}-${start}-${end}`,
  dashboardStats: (userId: string, date: string, period: string) =>
    `dashboard-stats-${userId}-${date}-${period}`,
  dailyTotals: (userId: string, start: string, end: string) =>
    `daily-totals-${userId}-${start}-${end}`,
  focusData: (userId: string, date: string) =>
    `focus-data-${userId}-${date}`,
  repsPage: (userId: string, filter: string, year: number, date: string) =>
    `reps-page-${userId}-${filter}-${year}-${date}`,
  exerciseDetail: (userId: string, exerciseId: string, year: number, date: string) =>
    `exercise-detail-${userId}-${exerciseId}-${year}-${date}`,
  progressCalendar: (userId: string, year: number, month: number) =>
    `progress-calendar-${userId}-${year}-${month}`,
  progressGoals: (userId: string, date: string) =>
    `progress-goals-${userId}-${date}`,
  weeklyPlan: (userId: string, weekStart: string) =>
    `weekly-plan-${userId}-${weekStart}`,
  defaultTemplate: (userId: string) =>
    `default-template-${userId}`,
  allTimeStats: (userId: string, date: string) =>
    `all-time-stats-${userId}-${date}`,
  season: (userId: string) =>
    `season-${userId}`,
};
