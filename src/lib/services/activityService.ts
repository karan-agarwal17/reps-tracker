import { activityRepository, activityTypeRepository } from "@/lib/repositories";
import { type Result } from "@/lib/repositories/errors";
import type {
  Activity,
  CreateActivityInput,
  UpdateActivityInput,
  ActivityType,
  CreateActivityTypeInput,
  DateRange
} from "@/lib/schemas";

class ActivityServiceClass {
  // Activities
  async getActivities(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<Activity[]>> {
    return activityRepository.findByActivityDateRange(userId, dateRange);
  }

  async getActivitiesByDate(
    userId: string,
    date: string
  ): Promise<Result<Activity[]>> {
    return activityRepository.findByDate(userId, date);
  }

  async addActivity(
    userId: string,
    input: CreateActivityInput
  ): Promise<Result<Activity>> {
    return activityRepository.create(userId, input);
  }

  async updateActivity(
    id: string,
    userId: string,
    input: UpdateActivityInput
  ): Promise<Result<Activity>> {
    return activityRepository.update(id, userId, input);
  }

  async deleteActivity(id: string, userId: string): Promise<Result<void>> {
    return activityRepository.delete(id, userId);
  }

  async getActivityCount(
    userId: string,
    dateRange: DateRange
  ): Promise<Result<number>> {
    return activityRepository.countByDateRange(userId, dateRange);
  }

  // Activity Types
  async getActivityTypes(userId: string): Promise<Result<ActivityType[]>> {
    return activityTypeRepository.findByUserId(userId);
  }

  async addActivityType(
    userId: string,
    input: CreateActivityTypeInput
  ): Promise<Result<ActivityType>> {
    return activityTypeRepository.create(userId, input);
  }

  async deleteActivityType(id: string, userId: string): Promise<Result<void>> {
    return activityTypeRepository.delete(id, userId);
  }
}

export const activityService = new ActivityServiceClass();
