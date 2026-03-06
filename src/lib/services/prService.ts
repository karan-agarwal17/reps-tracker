export interface PersonalRecord {
  type: string;
  label: string;
  value: number;
  unit: string;
}

const PR_KEYS = {
  dailyReps: "pr-daily-reps",
  streak: "pr-streak",
};

function getBest(key: string): number {
  if (typeof window === "undefined") return 0;
  const stored = localStorage.getItem(key);
  return stored ? Number(stored) : 0;
}

function setBest(key: string, value: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, String(value));
}

export function checkForPRs(stats: {
  dailyReps?: number;
  streak?: number;
}): PersonalRecord[] {
  const prs: PersonalRecord[] = [];

  if (stats.dailyReps !== undefined && stats.dailyReps > 0) {
    const prev = getBest(PR_KEYS.dailyReps);
    if (stats.dailyReps > prev) {
      setBest(PR_KEYS.dailyReps, stats.dailyReps);
      if (prev > 0) {
        prs.push({
          type: "dailyReps",
          label: "Most reps in a day",
          value: stats.dailyReps,
          unit: "reps",
        });
      }
    }
  }

  if (stats.streak !== undefined && stats.streak > 0) {
    const prev = getBest(PR_KEYS.streak);
    if (stats.streak > prev) {
      setBest(PR_KEYS.streak, stats.streak);
      if (prev > 0) {
        prs.push({
          type: "streak",
          label: "Longest streak",
          value: stats.streak,
          unit: "days",
        });
      }
    }
  }

  return prs;
}
