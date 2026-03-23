// Canonical icon mapping for activity types.
// Handles legacy DB values where icon is a word (e.g. "star") instead of an emoji.
export const ACTIVITY_ICON_MAP: Record<string, string> = {
  Golf: "⛳",
  Badminton: "🏸",
  Swimming: "🏊",
  Hiking: "🥾",
  Soccer: "⚽",
  Cycling: "🚴",
  Yoga: "🧘",
  Tennis: "🎾",
  Squash: "🎾",
  Other: "⭐",
};

const DEFAULT_ICON = "⚡";

/** Resolve a display icon for an activity type, handling legacy word-based icons. */
export function getActivityIcon(icon: string, name: string): string {
  if (/^[a-z]+$/i.test(icon)) {
    return ACTIVITY_ICON_MAP[name] || DEFAULT_ICON;
  }
  return icon;
}
