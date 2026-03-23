"use client";

import { useMemo } from "react";
import { DEFAULT_ACTIVITY_CONFIGS } from "@/lib/constants/activityConfigs";
import type { ActivityType } from "@/lib/supabase/types";

export interface ActivityFormValues {
  date: string;
  type: string;
  subtype: string;
  matchType: string;
  duration: string;
  distance: string;
  holes: string;
  notes: string;
}

interface ActivityFormFieldsProps {
  values: ActivityFormValues;
  onChange: (values: ActivityFormValues) => void;
  activityTypes: ActivityType[];
  localDate: string;
}

export function ActivityFormFields({
  values,
  onChange,
  activityTypes,
  localDate,
}: ActivityFormFieldsProps) {
  const config = useMemo(() => {
    return DEFAULT_ACTIVITY_CONFIGS[values.type] || { needsTime: true };
  }, [values.type]);

  const showTimeField = useMemo(() => {
    if (config.subtypes) {
      const subtype = config.subtypes.find((s) => s.value === values.subtype);
      return subtype?.needsTime || false;
    }
    return config.needsTime || false;
  }, [config, values.subtype]);

  const showHolesField = useMemo(() => {
    if (config.subtypes) {
      const subtype = config.subtypes.find((s) => s.value === values.subtype);
      return subtype?.needsHoles || false;
    }
    return false;
  }, [config, values.subtype]);

  const set = (patch: Partial<ActivityFormValues>) =>
    onChange({ ...values, ...patch });

  return (
    <>
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Date</label>
        <input
          type="date"
          value={values.date}
          onChange={(e) => set({ date: e.target.value })}
          max={localDate}
          className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Activity Type</label>
        <div className="grid grid-cols-2 gap-2">
          {activityTypes.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() =>
                set({ type: type.name, subtype: "", matchType: "" })
              }
              className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                values.type === type.name
                  ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                  : "border-border hover:bg-muted"
              }`}
            >
              {type.name}
            </button>
          ))}
        </div>
      </div>

      {/* Subtypes (e.g. Golf) */}
      {config.subtypes && (
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-muted-foreground">Type</label>
          <div className="flex gap-2">
            {config.subtypes.map((subtype) => (
              <button
                key={subtype.value}
                type="button"
                onClick={() => set({ subtype: subtype.value })}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  values.subtype === subtype.value
                    ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                    : "border-border hover:bg-muted"
                }`}
              >
                {subtype.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Match types (e.g. Badminton) */}
      {config.matchTypes && (
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-muted-foreground">Match Type</label>
          <div className="flex gap-2">
            {config.matchTypes.map((mt) => (
              <button
                key={mt.value}
                type="button"
                onClick={() => set({ matchType: mt.value })}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  values.matchType === mt.value
                    ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                    : "border-border hover:bg-muted"
                }`}
              >
                {mt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Duration */}
      {showTimeField && (
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-muted-foreground">Duration (minutes)</label>
          <input
            type="number"
            value={values.duration}
            onChange={(e) => set({ duration: e.target.value })}
            placeholder="60"
            min="1"
            inputMode="numeric"
            className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      )}

      {/* Holes (Golf course) */}
      {showHolesField && (
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-muted-foreground">Number of Holes</label>
          <div className="flex gap-2">
            {[9, 18].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => set({ holes: String(h) })}
                className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  values.holes === String(h)
                    ? "border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                    : "border-border hover:bg-muted"
                }`}
              >
                {h} holes
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Distance (Hiking) */}
      {config.needsDistance && (
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-muted-foreground">Distance (miles)</label>
          <input
            type="number"
            value={values.distance}
            onChange={(e) => set({ distance: e.target.value })}
            placeholder="0.0"
            step="0.1"
            min="0"
            inputMode="decimal"
            className="h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-background px-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      )}

      {/* Notes */}
      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-muted-foreground">Notes (optional)</label>
        <textarea
          value={values.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="How was it?"
          rows={2}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
    </>
  );
}
