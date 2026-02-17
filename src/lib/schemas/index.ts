// Re-export all schemas and types

// Common
export {
  uuidSchema,
  dateSchema,
  yearSchema,
  timestampSchema,
  notesSchema,
  paginationSchema,
  dateRangeSchema,
  filterPeriodSchema,
  dashboardPeriodSchema,
  dayOfWeekSchema,
  type Pagination,
  type DateRange,
  type FilterPeriod,
  type DashboardPeriod,
  type DayOfWeek,
} from "./common";

// Exercises
export {
  exerciseSchema,
  createExerciseInput,
  updateExerciseInput,
  dailyTotalSchema,
  upsertDailyTotalInput,
  updateDailyTotalInput,
  type Exercise,
  type CreateExerciseInput,
  type UpdateExerciseInput,
  type DailyTotal,
  type UpsertDailyTotalInput,
  type UpdateDailyTotalInput,
} from "./exercises";

// Goals
export {
  goalTypeSchema,
  periodSchema,
  goalSchema,
  upsertGoalInput,
  updateGoalInput,
  fitnessGoalSchema,
  upsertFitnessGoalInput,
  updateFitnessGoalInput,
  weeklyRescheduleSchema,
  createWeeklyRescheduleInput,
  type GoalType,
  type Period,
  type Goal,
  type UpsertGoalInput,
  type UpdateGoalInput,
  type FitnessGoal,
  type UpsertFitnessGoalInput,
  type UpdateFitnessGoalInput,
  type WeeklyReschedule,
  type CreateWeeklyRescheduleInput,
} from "./goals";

// Gym
export {
  gymSessionSchema,
  createGymSessionInput,
  updateGymSessionInput,
  type GymSession,
  type CreateGymSessionInput,
  type UpdateGymSessionInput,
} from "./gym";

// Runs
export {
  runTypeSchema,
  runSchema,
  createRunInput,
  updateRunInput,
  type RunType,
  type Run,
  type CreateRunInput,
  type UpdateRunInput,
} from "./runs";

// Activities
export {
  activitySchema,
  matchTypeSchema,
  createActivityInput,
  updateActivityInput,
  activityTypeSchema,
  createActivityTypeInput,
  updateActivityTypeInput,
  type Activity,
  type CreateActivityInput,
  type UpdateActivityInput,
  type ActivityType,
  type CreateActivityTypeInput,
  type UpdateActivityTypeInput,
} from "./activities";

// User
export {
  userProfileSchema,
  createUserProfileInput,
  updateUserProfileInput,
  type UserProfile,
  type CreateUserProfileInput,
  type UpdateUserProfileInput,
} from "./user";

// Weekly Plans
export {
  planItemTypeSchema,
  planItemSchema,
  dayPlanSchema,
  weekPlanSchema,
  dayPlansArraySchema,
  weeklyPlanSchema,
  createWeeklyPlanInput,
  updateWeeklyPlanInput,
  DEFAULT_WEEK_TEMPLATE,
  generatePlanItemId,
  createPlanItem,
  convertLegacyDayPlans,
  dayHasType,
  getItemsOfType,
  countTypeInWeek,
  type PlanItemType,
  type PlanItem,
  type DayPlan,
  type WeekPlan,
  type DayPlansArray,
  type WeeklyPlanRow,
  type CreateWeeklyPlanInput,
  type UpdateWeeklyPlanInput,
} from "./weeklyPlan";
