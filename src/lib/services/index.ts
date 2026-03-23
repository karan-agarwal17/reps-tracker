// Re-export all services
export { gymService, type GymServiceResult } from "./gymService";
export { runService, type RunServiceResult } from "./runService";
export { activityService } from "./activityService";
export { exerciseService } from "./exerciseService";
export { goalsService } from "./goalsService";
export { fitnessGoalsService } from "./fitnessGoalsService";
export { weeklyPlanService } from "./weeklyPlanService";
export { dashboardService, type DashboardStats } from "./dashboardService";
export { progressService, type CalendarDayData, type MonthStats, type ProgressCalendarData, type ProgressGoalsData, type ExerciseWithProgress as ProgressExerciseWithProgress } from "./progressService";
export { focusService, type ExerciseWithProgress, type FocusData } from "./focusService";
export { countStreakBackward, calculateBestStreak, calculateCurrentStreakFromDates, getPreviousDate, getDateMinusDays } from "./streakService";
