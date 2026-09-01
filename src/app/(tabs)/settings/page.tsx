"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { getUtcCronExpression } from "@/lib/push/reminderLogic";
import {
  isPushSupported,
  isStandalonePWA,
  getPermissionState,
  getDeviceTimezone,
  enablePushReminders,
  disablePushReminders,
  loadReminderSettings,
  saveReminderSettings,
  showTestNotification,
} from "@/lib/push/client";

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${
        checked ? "bg-gradient-to-r from-brand-warm via-brand-hot to-brand-cool" : "bg-muted-foreground/30"
      }`}
    >
      {/* left-1 anchors the knob regardless of the button's text-align */}
      <span
        className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? "translate-x-6" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { showToast } = useToast();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [time, setTime] = useState("19:00");
  const [timezone, setTimezone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadReminderSettings().then((settings) => {
      if (cancelled) return;
      setPermission(getPermissionState());
      setRemindersEnabled(settings?.reminders_enabled ?? false);
      setTime(formatTime(settings?.reminder_hour ?? 19, settings?.reminder_minute ?? 0));
      setTimezone(settings?.timezone ?? getDeviceTimezone());
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const parseTime = useCallback((value: string) => {
    const [h, m] = value.split(":").map(Number);
    return { hour: Number.isFinite(h) ? h : 19, minute: Number.isFinite(m) ? m : 0 };
  }, []);

  const supported = isPushSupported();
  const standalone = isStandalonePWA();
  const cronExpression = useMemo(() => {
    const { hour, minute } = parseTime(time);
    return getUtcCronExpression(hour, minute, timezone);
  }, [parseTime, time, timezone]);

  const handleToggle = async () => {
    if (!supported) return;
    const next = !remindersEnabled;
    setSaving(true);

    if (next) {
      const result = await enablePushReminders();
      if (!result.ok) {
        showToast(result.error ?? "Could not enable reminders", "error");
        setSaving(false);
        if (Notification.permission === "denied") {
          setPermission("denied");
        }
        return;
      }
      setPermission("granted");
    } else {
      const result = await disablePushReminders();
      if (!result.ok) {
        showToast(result.error ?? "Could not fully disable push", "error");
      }
    }

    const { hour, minute } = parseTime(time);
    const saveResult = await saveReminderSettings({
      reminders_enabled: next,
      reminder_hour: hour,
      reminder_minute: minute,
      timezone,
    });
    setSaving(false);

    if (!saveResult.ok) {
      showToast(saveResult.error ?? "Could not save settings", "error");
      return;
    }
    setRemindersEnabled(next);
    showToast(next ? "Daily reminders on 🔔" : "Daily reminders off", "success");
  };

  const handleSaveTime = async () => {
    setSaving(true);
    const { hour, minute } = parseTime(time);
    const result = await saveReminderSettings({
      reminders_enabled: remindersEnabled,
      reminder_hour: hour,
      reminder_minute: minute,
      timezone,
    });
    setSaving(false);
    if (result.ok) {
      showToast("Reminder time saved", "success");
    } else {
      showToast(result.error ?? "Could not save settings", "error");
    }
  };

  const handleTestNotification = async () => {
    const result = await showTestNotification();
    if (result.ok) {
      showToast("Test notification sent", "success");
    } else {
      showToast(result.error ?? "Could not send test notification", "error");
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <div className="h-48 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <GlassPanel className="rounded-2xl p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Daily Reminders</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Get a push notification with your progress if you haven&apos;t finished today.
            </p>
          </div>
          <Toggle
            checked={remindersEnabled}
            disabled={!supported || saving}
            onChange={handleToggle}
            label="Enable daily reminders"
          />
        </div>

        {!supported && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
            {standalone
              ? "This device does not support web push. Requires iOS 16.4 or later."
              : "Open Reps from your Home Screen to enable notifications. In Safari: Share → Add to Home Screen."}
          </div>
        )}

        {supported && permission === "denied" && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
            Notifications are blocked. Allow them for Reps in iOS Settings → Notifications.
          </div>
        )}

        {remindersEnabled && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reminder-time" className="text-sm font-medium text-muted-foreground">
                Reminder time
              </label>
              <input
                type="time"
                id="reminder-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                onBlur={handleSaveTime}
                className="h-12 w-full rounded-[var(--r-md)] border border-[var(--glass-border)] bg-[var(--glass-bg)] px-4 text-base text-foreground outline-none transition-all focus:border-brand-hot focus:ring-2 focus:ring-brand-hot/20"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Timezone: {timezone} (auto-detected)
            </p>
            <p className="text-xs text-muted-foreground">
              Reminder schedule for vercel.json:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                {cronExpression}
              </code>
            </p>
            <Button variant="glass" size="md" onClick={handleTestNotification} className="w-full">
              Send test notification
            </Button>
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
