"use client";

import { DEFAULT_ACTIVITY_CONFIGS } from "@/lib/constants/activityConfigs";
import { formatDate, formatDuration } from "@/lib/format";
import { SwipeableItem } from "@/components/ui/SwipeableItem";
import type { Activity, ActivityType } from "@/lib/supabase/types";

interface ActivityListProps {
  activities: Activity[];
  allActivitiesEmpty: boolean;
  activityTypes: ActivityType[];
  onEdit: (activity: Activity) => void;
  onRequestDelete: (id: string) => void;
  onAddFirst: () => void;
}

function getActivityDetails(activity: Activity): string {
  const parts: string[] = [];
  if (activity.subtype) {
    parts.push(activity.subtype.charAt(0).toUpperCase() + activity.subtype.slice(1));
  }
  if (activity.holes) {
    parts.push(`${activity.holes} holes`);
  }
  if (activity.distance_miles) {
    parts.push(`${activity.distance_miles} mi`);
  }
  if (activity.duration_minutes) {
    parts.push(formatDuration(activity.duration_minutes));
  }
  return parts.join(" · ");
}

export function ActivityList({
  activities,
  allActivitiesEmpty,
  activityTypes,
  onEdit,
  onRequestDelete,
  onAddFirst,
}: ActivityListProps) {
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/10">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-7 w-7 text-orange-500">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
          </svg>
        </div>
        <h3 className="mb-1 text-base font-semibold">
          {allActivitiesEmpty ? "No activities yet" : "No matching activities"}
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          {allActivitiesEmpty ? "Log sports, hikes, and other activities." : "Try adjusting your filters."}
        </p>
        {allActivitiesEmpty && (
          <button
            type="button"
            onClick={onAddFirst}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Log Activity
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {activities.map((activity) => (
        <SwipeableItem key={activity.id} onDelete={() => onRequestDelete(activity.id)}>
          <div
            onClick={() => onEdit(activity)}
            className="flex cursor-pointer items-start justify-between rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-muted/50"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-card-foreground">{activity.activity_type}</span>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                  {formatDate(activity.activity_date)}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {getActivityDetails(activity)}
              </p>
              {activity.notes && (
                <p className="mt-1 text-sm italic text-muted-foreground">{activity.notes}</p>
              )}
            </div>
          </div>
        </SwipeableItem>
      ))}
    </div>
  );
}
