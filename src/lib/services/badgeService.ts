export type BadgeKey = "comeback" | "first_100" | "streak_7" | "perfect_week";

export const BADGE_META: Record<BadgeKey, { label: string; emoji: string; description: string }> = {
  comeback: {
    label: "Comeback",
    emoji: "🌅",
    description: "Logged again after 7+ days off",
  },
  first_100: {
    label: "First 100",
    emoji: "💯",
    description: "100 reps in the season",
  },
  streak_7: {
    label: "On Fire",
    emoji: "🔥",
    description: "7-day rep streak",
  },
  perfect_week: {
    label: "Perfect Week",
    emoji: "🏆",
    description: "Hit every weekly target for the week",
  },
};

export interface BadgeStats {
  /** current consecutive-day rep streak */
  repsStreak: number;
  /** total reps since the season started */
  seasonTotalReps: number;
  /** days between the previous activity and today (null = no prior activity) */
  gapDays: number | null;
  /**
   * true when every exercise's weekly rep target is met this week
   * (null = no weekly targets set)
   */
  allWeeklyTargetsMet: boolean | null;
  /**
   * true when weekly gym/run goals are met this week
   * (null = no workout goals set)
   */
  workoutGoalsMet: boolean | null;
}

/** Pure badge rules — returns every badge the stats qualify for. */
export function computeEarnedBadges(stats: BadgeStats): BadgeKey[] {
  const earned: BadgeKey[] = [];

  if (stats.gapDays !== null && stats.gapDays >= 7) earned.push("comeback");
  if (stats.seasonTotalReps >= 100) earned.push("first_100");
  if (stats.repsStreak >= 7) earned.push("streak_7");
  if (stats.allWeeklyTargetsMet === true && stats.workoutGoalsMet !== false) {
    earned.push("perfect_week");
  }

  return earned;
}
