import { supabase } from "@/lib/supabase/client";
import type { Badge } from "@/lib/supabase/types";
import { RepositoryError, type Result } from "@/lib/repositories/errors";

// ── Pure helpers ────────────────────────────────────────────────────────────

/** "Fall 2026"-style suggestion from the month. */
export function suggestSeasonName(date: Date = new Date()): string {
  const month = date.getMonth();
  const season =
    month >= 11 || month <= 1
      ? "Winter"
      : month >= 8
      ? "Fall"
      : month >= 5
      ? "Summer"
      : "Spring";
  return `${season} ${date.getFullYear()}`;
}

/**
 * Monday that starts the week containing `dateString` (YYYY-MM-DD).
 * Mirrors getWeekStartDate in useLocalDate, without the React import.
 */
export function getMondayWeekStart(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay();
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  date.setDate(date.getDate() - daysToSubtract);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 1-based day count within the season (start day = Day 1). */
export function getSeasonDayNumber(startDate: string, today: string): number {
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const diff = Math.round(
    (new Date(ty, tm - 1, td).getTime() - new Date(sy, sm - 1, sd).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  return Math.max(1, diff + 1);
}

/** Days remaining in the Monday–Sunday week including today (Mon=7 … Sun=1). */
export function daysLeftInWeek(dateString: string): number {
  const [year, month, day] = dateString.split("-").map(Number);
  const dayOfWeek = new Date(year, month - 1, day).getDay();
  const monIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return 7 - monIndex;
}

/** Daily pace suggestion to hit a weekly target: remaining ÷ days left this week. */
export function calculateWeeklyDailyGoal(
  weeklyReps: number,
  weekReps: number,
  daysLeft: number
): number {
  const remaining = Math.max(0, weeklyReps - weekReps);
  return daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
}

export interface SeasonInfo {
  seasonNumber: number;
  seasonName: string | null;
  seasonStartDate: string;
  /** true when the user has explicitly started a season */
  explicit: boolean;
}

interface SeasonProfileRow {
  season_number: number | null;
  season_name: string | null;
  season_start_date: string | null;
}

/** Normalized season info; without an explicit season, Jan 1 is the implicit start. */
export function normalizeSeasonInfo(
  profile: SeasonProfileRow | null,
  currentYear: number
): SeasonInfo {
  const explicit = Boolean(profile?.season_start_date);
  return {
    seasonNumber: profile?.season_number ?? 1,
    seasonName: profile?.season_name ?? null,
    seasonStartDate: profile?.season_start_date ?? `${currentYear}-01-01`,
    explicit,
  };
}

// ── Async operations ────────────────────────────────────────────────────────

export const seasonService = {
  async getInfo(userId: string, currentYear: number): Promise<Result<SeasonInfo>> {
    const { data, error } = await supabase
      .from("user_profiles")
      .select("season_number, season_name, season_start_date")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) return { data: null, error: RepositoryError.fromSupabaseError(error, "user_profiles", "find") };
    return { data: normalizeSeasonInfo(data, currentYear), error: null };
  },

  /** Starts (or restarts) a season today. First explicit season stays #1. */
  async startSeason(
    userId: string,
    name: string,
    today: string
  ): Promise<Result<SeasonInfo>> {
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("season_number, season_name, season_start_date")
      .eq("user_id", userId)
      .maybeSingle();
    if (profileError)
      return { data: null, error: RepositoryError.fromSupabaseError(profileError, "user_profiles", "find") };

    const current = normalizeSeasonInfo(profile, new Date().getFullYear());
    const nextNumber = current.explicit ? current.seasonNumber + 1 : 1;

    const { error } = await supabase.from("user_profiles").upsert(
      {
        user_id: userId,
        season_number: nextNumber,
        season_name: name.trim() || suggestSeasonName(),
        season_start_date: today,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) return { data: null, error: RepositoryError.fromSupabaseError(error, "user_profiles", "upsert") };

    return {
      data: {
        seasonNumber: nextNumber,
        seasonName: name.trim() || suggestSeasonName(),
        seasonStartDate: today,
        explicit: true,
      },
      error: null,
    };
  },

  async getBadges(userId: string, seasonNumber: number): Promise<Result<Badge[]>> {
    const { data, error } = await supabase
      .from("badges")
      .select("*")
      .eq("user_id", userId)
      .eq("season_number", seasonNumber)
      .order("earned_at", { ascending: true });
    if (error) return { data: null, error: RepositoryError.fromSupabaseError(error, "badges", "find") };
    return { data: data ?? [], error: null };
  },

  /** Inserts the given keys, skipping ones already earned. Returns only NEW badges. */
  async awardBadges(
    userId: string,
    seasonNumber: number,
    badgeKeys: string[]
  ): Promise<Result<Badge[]>> {
    if (badgeKeys.length === 0) return { data: [], error: null };
    const { data, error } = await supabase
      .from("badges")
      .upsert(
        badgeKeys.map((badge_key) => ({ user_id: userId, badge_key, season_number: seasonNumber })),
        { onConflict: "user_id,badge_key,season_number", ignoreDuplicates: true }
      )
      .select();
    if (error) return { data: null, error: RepositoryError.fromSupabaseError(error, "badges", "upsert") };
    return { data: data ?? [], error: null };
  },
};
