"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { RunType } from "@/lib/schemas";

// ── Types ──

export type WorkoutType = "gym" | "run" | "activity";

interface QuickLogModalProps {
  type: WorkoutType;
  date: string; // YYYY-MM-DD
  activityName?: string; // e.g. "Golf", "Badminton"
  activityIcon?: string; // emoji
  onSave: (data: QuickLogData) => void;
  onDelete?: () => void; // for edit mode
  onClose: () => void;
  /** Pre-fill for edit mode */
  existing?: ExistingWorkout;
}

export interface QuickLogData {
  type: WorkoutType;
  // Gym
  notes?: string | null;
  // Run
  runType?: RunType;
  distanceMiles?: number;
  // Activity
  activityType?: string;
  activityTypeId?: string | null;
  durationMinutes?: number | null;
}

export interface ExistingWorkout {
  id: string;
  notes?: string | null;
  runType?: RunType;
  distanceMiles?: number;
  durationMinutes?: number | null;
}

// ── Modal backdrop ──

const backdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const sheet = {
  hidden: { y: "100%" },
  visible: { y: 0, transition: { type: "spring" as const, damping: 30, stiffness: 300 } },
  exit: { y: "100%", transition: { duration: 0.2 } },
};

// ── Component ──

export default function QuickLogModal({
  type,
  date,
  activityName,
  activityIcon,
  onSave,
  onDelete,
  onClose,
  existing,
}: QuickLogModalProps) {
  const isEdit = !!existing;

  // Gym state
  const [notes, setNotes] = useState(existing?.notes ?? "");

  // Run state
  const [runType, setRunType] = useState<RunType>(existing?.runType ?? "outdoor");
  const [distance, setDistance] = useState(existing?.distanceMiles?.toString() ?? "");

  // Activity state
  const [duration, setDuration] = useState(existing?.durationMinutes?.toString() ?? "");

  const [saving, setSaving] = useState(false);

  const formatDate = (d: string) => {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const title = type === "gym" ? "Gym Session" : type === "run" ? "Running" : (activityName || "Activity");
  const icon = type === "gym" ? "🏋️" : type === "run" ? "🏃" : (activityIcon || "⚡");

  const handleSave = async () => {
    setSaving(true);
    const data: QuickLogData = { type, notes: notes.trim() || null };

    if (type === "run") {
      const dist = parseFloat(distance);
      if (!dist || dist <= 0) {
        setSaving(false);
        return;
      }
      data.runType = runType;
      data.distanceMiles = dist;
    }

    if (type === "activity") {
      data.activityType = activityName || "Activity";
      data.durationMinutes = duration ? parseInt(duration, 10) : null;
    }

    onSave(data);
  };

  const canSave = type === "gym"
    ? true // gym just needs a date
    : type === "run"
    ? parseFloat(distance) > 0
    : true; // activity is always saveable

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-end justify-center"
        variants={backdrop}
        initial="hidden"
        animate="visible"
        exit="hidden"
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Sheet */}
        <motion.div
          className="relative w-full max-w-lg rounded-t-3xl bg-card border-t border-border px-6 pt-4 pb-8"
          style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
          variants={sheet}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* Drag handle */}
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {/* Header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{icon}</span>
              <div>
                <h2 className="text-lg font-bold">{isEdit ? `Edit ${title}` : `Log ${title}`}</h2>
                <p className="text-sm text-muted-foreground">{formatDate(date)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* ── Run fields ── */}
          {type === "run" && (
            <div className="space-y-4 mb-4">
              {/* Run type toggle */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["outdoor", "indoor"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setRunType(t)}
                      className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                        runType === t
                          ? "bg-emerald-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {t === "outdoor" ? "Outdoor" : "Indoor"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Distance */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Distance (miles)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="100"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  placeholder="0.0"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          {/* ── Activity fields ── */}
          {type === "activity" && (
            <div className="space-y-4 mb-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Duration (minutes)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          )}

          {/* ── Notes (all types) ── */}
          <div className="mb-5">
            <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              maxLength={500}
              rows={2}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* ── Actions ── */}
          <div className="flex gap-3">
            {isEdit && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="flex-1 rounded-xl bg-red-500/10 px-4 py-3.5 text-sm font-semibold text-red-500 transition-all active:scale-[0.97]"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave || saving}
              className={`flex-[2] rounded-xl px-4 py-3.5 text-sm font-semibold text-white transition-all active:scale-[0.97] disabled:opacity-50 ${
                type === "gym"
                  ? "bg-purple-500"
                  : type === "run"
                  ? "bg-emerald-500"
                  : "bg-sky-500"
              }`}
            >
              {saving ? "Saving..." : isEdit ? "Update" : "Log"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
