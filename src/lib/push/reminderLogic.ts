export interface ReminderInput {
  todayReps: number;
  dailyTarget: number;
  streakDays: number;
}

export interface ReminderPayload {
  title: string;
  body: string;
}

export interface GoalSummary {
  exercise_id: string;
  goal_reps: number;
  weekly_reps?: number | null;
}

/**
 * Formats the calendar date (YYYY-MM-DD) it is right now in the given IANA
 * timezone, regardless of the server's own timezone.
 */
export function getLocalDateInTimezone(timezone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Consecutive-day streak (days with any reps logged) ending today, or
 * yesterday if nothing has been logged yet today.
 */
export function computeRepStreak(repsByDate: Record<string, number>, today: string): number {
  const hasReps = (date: string) => (repsByDate[date] ?? 0) > 0;

  const shiftDate = (date: string, deltaDays: number): string => {
    const [y, m, d] = date.split("-").map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    const month = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${dt.getFullYear()}-${month}-${day}`;
  };

  let cursor = hasReps(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (hasReps(cursor)) {
    streak++;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

/**
 * Daily pace needed to hit every weekly target by Sunday, given reps already
 * logged this week. Returns null when no weekly targets exist.
 */
export function sumWeeklyPaceTargets(
  goals: GoalSummary[],
  weekTotalsByExercise: Map<string, number>,
  daysLeft: number
): number | null {
  let sum = 0;
  let anyWeekly = false;
  for (const goal of goals) {
    if (goal.weekly_reps == null) continue;
    anyWeekly = true;
    const weekReps = weekTotalsByExercise.get(goal.exercise_id) ?? 0;
    const remaining = Math.max(0, goal.weekly_reps - weekReps);
    sum += daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  }
  return anyWeekly ? sum : null;
}

/**
 * Sum of per-exercise daily targets for the year-to-date pace, matching
 * goalsService.calculateDailyGoal semantics used in the app.
 */
export function sumDailyTargets(
  goals: GoalSummary[],
  yearTotalsByExercise: Map<string, number>,
  daysLeft: number
): number {
  if (daysLeft <= 0) return 0;
  return goals.reduce((sum, goal) => {
    const yearReps = yearTotalsByExercise.get(goal.exercise_id) ?? 0;
    const remaining = Math.max(0, goal.goal_reps - yearReps);
    return sum + Math.ceil(remaining / daysLeft);
  }, 0);
}

/**
 * Vercel cron expression (UTC) that fires at `hour:minute` local time in the
 * given timezone. Lets the deployed schedule match the in-app reminder time.
 */
export function getUtcCronExpression(
  hour: number,
  minute: number,
  timezone: string,
  now: Date = new Date()
): string {
  const [y, m, d] = getLocalDateInTimezone(timezone, now).split("-").map(Number);
  const wallClockAsUtc = Date.UTC(y, m - 1, d, hour, minute);
  const offsetMinutes = getTimezoneOffsetMinutes(timezone, new Date(wallClockAsUtc));
  const utc = new Date(wallClockAsUtc - offsetMinutes * 60000);
  return `${utc.getUTCMinutes()} ${utc.getUTCHours()} * * *`;
}

/** Offset of a timezone from UTC in minutes at the given instant (e.g. IST = 330). */
function getTimezoneOffsetMinutes(timezone: string, date: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) {
    parts[part.type] = part.value;
  }
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second)
  );
  return (asUtc - date.getTime()) / 60000;
}

/**
 * Builds the push notification content for a daily reminder.
 * Returns null when the user should NOT be notified (already on pace).
 */
export function buildReminderMessage(input: ReminderInput): ReminderPayload | null {
  const { todayReps, dailyTarget, streakDays } = input;
  const streakSuffix = streakDays >= 2 ? ` ${streakDays}-day streak — keep it alive 🔥` : "";

  if (dailyTarget > 0) {
    if (todayReps >= dailyTarget) return null;
    const remaining = dailyTarget - todayReps;
    if (todayReps === 0) {
      return {
        title: "Time for your reps 💪",
        body: `${remaining} reps to hit today's target.${streakSuffix}`,
      };
    }
    return {
      title: "Almost there!",
      body: `${todayReps}/${dailyTarget} reps today — ${remaining} to go.${streakSuffix}`,
    };
  }

  // No rep goals configured — only nudge if nothing logged yet today
  if (todayReps > 0) return null;
  return {
    title: "Don't forget to log 💪",
    body: `Log your reps for today.${streakSuffix}`,
  };
}
