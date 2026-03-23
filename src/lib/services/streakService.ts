import { type Result } from "@/lib/repositories/errors";

/**
 * Shared streak calculation utilities.
 *
 * Both focusService and progressService delegate to these pure helpers
 * so the streak logic lives in exactly one place.
 */

// ── Date helpers ────────────────────────────────────────────────────

export function getPreviousDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function getDateMinusDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// ── Current-streak calculation ──────────────────────────────────────

/**
 * Count the current streak backward from `localDate`.
 *
 * If today is complete the streak starts at 1 and walks backward.
 * If today is NOT complete but yesterday was, the streak starts at 1
 * from yesterday and walks backward (so the user doesn't lose their
 * streak mid-day).
 */
export function countStreakBackward(
  localDate: string,
  userStartDate: string,
  isCompleteOnDate: (dateStr: string) => boolean
): Result<number> {
  let streak = 0;
  const today = localDate;
  const yesterday = getPreviousDate(today);

  const todayComplete = isCompleteOnDate(today);
  const yesterdayComplete = isCompleteOnDate(yesterday);

  if (todayComplete || yesterdayComplete) {
    streak = todayComplete ? 1 : 0;
    let checkDate = todayComplete ? today : yesterday;

    if (!todayComplete && yesterdayComplete) {
      streak = 1;
    }

    // Count backwards
    while (true) {
      const prevDateStr = getPreviousDate(checkDate);
      if (prevDateStr < userStartDate) break;
      if (isCompleteOnDate(prevDateStr)) {
        streak++;
        checkDate = prevDateStr;
      } else {
        break;
      }
    }
  }

  return { data: streak, error: null };
}

// ── Best-streak calculation ─────────────────────────────────────────

/**
 * Given a set of "goal-completed" dates, compute the longest consecutive
 * run of dates (best streak).
 */
export function calculateBestStreak(goalCompletedDates: Set<string>): number {
  const sortedDates = Array.from(goalCompletedDates).sort();
  let bestStreak = 0;
  let tempStreak = 0;

  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prevDate = new Date(sortedDates[i - 1]);
      const currDate = new Date(sortedDates[i]);
      const diffDays = Math.floor(
        (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      tempStreak = diffDays === 1 ? tempStreak + 1 : 1;
    }
    bestStreak = Math.max(bestStreak, tempStreak);
  }

  return bestStreak;
}

/**
 * Compute the current streak from a set of goal-completed dates,
 * walking backward from `localDate`.
 */
export function calculateCurrentStreakFromDates(
  localDate: string,
  goalCompletedDates: Set<string>,
  isGoalCompletedOnDate: (dateStr: string) => boolean
): number {
  const yesterday = getPreviousDate(localDate);

  let currentStreak = 0;
  if (isGoalCompletedOnDate(localDate) || isGoalCompletedOnDate(yesterday)) {
    currentStreak = 1;
    let checkDate = isGoalCompletedOnDate(localDate) ? localDate : yesterday;
    while (true) {
      const prevDateStr = getPreviousDate(checkDate);
      if (goalCompletedDates.has(prevDateStr)) {
        currentStreak++;
        checkDate = prevDateStr;
      } else {
        break;
      }
    }
  }

  return currentStreak;
}
