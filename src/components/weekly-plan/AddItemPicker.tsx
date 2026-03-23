"use client";

import { useState } from "react";
import type { PlanItemType, ActivityType } from "@/lib/schemas";
import { getActivityIcon } from "@/lib/constants/activityIcons";

export function AddItemPicker({
  onSelect,
  onClose,
  activityTypes,
}: {
  onSelect: (type: PlanItemType, activityTypeId?: string, activityName?: string) => void;
  onClose: () => void;
  activityTypes: ActivityType[];
}) {
  const [showActivities, setShowActivities] = useState(false);

  if (showActivities) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border p-4">
            <h4 className="font-semibold">Select Activity</h4>
            <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4 grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
            {activityTypes.map((at) => (
              <button
                key={at.id}
                type="button"
                onClick={() => onSelect("activity", at.id, at.name)}
                className="flex flex-col items-center gap-1 rounded-xl border border-border p-3 hover:bg-accent transition-colors"
              >
                <span className="text-2xl">{getActivityIcon(at.icon, at.name)}</span>
                <span className="text-xs font-medium text-center truncate w-full">{at.name}</span>
              </button>
            ))}
            {activityTypes.length === 0 && (
              <p className="col-span-3 text-center text-sm text-muted-foreground py-4">No activity types configured</p>
            )}
          </div>
          <div className="border-t border-border p-4">
            <button
              type="button"
              onClick={() => setShowActivities(false)}
              className="w-full rounded-xl border border-border py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xs rounded-2xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h4 className="font-semibold">Add Item</h4>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 space-y-2">
          <button
            type="button"
            onClick={() => onSelect("gym")}
            className="flex w-full items-center gap-3 rounded-xl bg-purple-500 px-4 py-3 text-white hover:bg-purple-600 transition-colors"
          >
            <span className="text-xl">💪</span>
            <span className="font-medium">Gym</span>
          </button>
          <button
            type="button"
            onClick={() => onSelect("run")}
            className="flex w-full items-center gap-3 rounded-xl bg-green-500 px-4 py-3 text-white hover:bg-green-600 transition-colors"
          >
            <span className="text-xl">🏃</span>
            <span className="font-medium">Run</span>
          </button>
          <button
            type="button"
            onClick={() => setShowActivities(true)}
            className="flex w-full items-center gap-3 rounded-xl bg-blue-500 px-4 py-3 text-white hover:bg-blue-600 transition-colors"
          >
            <span className="text-xl">⚡</span>
            <span className="font-medium">Activity</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="ml-auto h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
