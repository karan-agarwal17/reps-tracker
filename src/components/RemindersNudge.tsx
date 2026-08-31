"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { isPushSupported, getPermissionState } from "@/lib/push/client";

const DISMISS_KEY = "reps_tracker_reminders_nudge_dismissed";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): boolean {
  return (
    isPushSupported() &&
    getPermissionState() === "default" &&
    localStorage.getItem(DISMISS_KEY) !== "1"
  );
}

function getServerSnapshot(): boolean {
  return false;
}

export default function RemindersNudge() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [, bump] = useState(0);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    bump((n) => n + 1);
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
      <span aria-hidden="true" className="text-xl">
        🔔
      </span>
      <Link href="/settings" className="flex-1 text-sm">
        <span className="font-medium">Never forget a workout.</span>{" "}
        <span className="text-muted-foreground">Turn on a daily reminder →</span>
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss reminder suggestion"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
