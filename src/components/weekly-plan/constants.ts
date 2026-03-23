import type { PlanItemType } from "@/lib/schemas";

export const TYPE_COLORS: Record<PlanItemType, { bg: string; text: string }> = {
  gym: { bg: "bg-purple-500", text: "text-white" },
  run: { bg: "bg-green-500", text: "text-white" },
  activity: { bg: "bg-blue-500", text: "text-white" },
};

export const TYPE_LABELS: Record<PlanItemType, string> = {
  gym: "Gym",
  run: "Run",
  activity: "Activity",
};
