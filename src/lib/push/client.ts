"use client";

import { supabase } from "@/lib/supabase/client";

export interface ReminderSettings {
  reminders_enabled: boolean;
  reminder_hour: number;
  reminder_minute: number;
  timezone: string;
}

export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** iOS only allows web push inside the installed PWA, not in Safari tabs. */
export function isStandalonePWA(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function getPermissionState(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.ready;
  return reg;
}

/**
 * Requests notification permission, creates the browser push subscription,
 * and persists it to Supabase for the signed-in user.
 */
export async function enablePushReminders(): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) return { ok: false, error: "Push not supported on this device" };

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publicKey) return { ok: false, error: "Server is missing VAPID configuration" };

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { ok: false, error: "Notification permission was not granted" };
    }

    const registration = await getRegistration();
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      }));

    const json = subscription.toJSON();
    const endpoint = json.endpoint;
    const keys = (json.keys ?? {}) as { p256dh?: string; auth?: string };
    if (!endpoint || !keys.p256dh || !keys.auth) {
      return { ok: false, error: "Invalid push subscription payload" };
    }

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return { ok: false, error: "Not signed in" };

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: userId,
        endpoint,
        p256dh: keys.p256dh,
        auth_secret: keys.auth,
        expiration_time: subscription.expirationTime
          ? new Date(subscription.expirationTime).toISOString()
          : null,
      },
      { onConflict: "user_id,endpoint" }
    );
    if (error) return { ok: false, error: error.message };

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to enable push reminders",
    };
  }
}

/** Removes the browser subscription and its database row. */
export async function disablePushReminders(): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) return { ok: true };

  try {
    const registration = await getRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return { ok: true };

    const { error: dbError } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", subscription.endpoint);
    if (dbError) return { ok: false, error: dbError.message };

    await subscription.unsubscribe();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to disable push reminders",
    };
  }
}

export async function loadReminderSettings(): Promise<ReminderSettings | null> {
  const { data, error } = await supabase
    .from("notification_settings")
    .select("reminders_enabled, reminder_hour, reminder_minute, timezone")
    .maybeSingle();

  if (error || !data) return null;
  return {
    reminders_enabled: data.reminders_enabled,
    reminder_hour: data.reminder_hour ?? 19,
    reminder_minute: data.reminder_minute ?? 0,
    timezone: data.timezone ?? getDeviceTimezone(),
  };
}

export async function saveReminderSettings(
  settings: ReminderSettings
): Promise<{ ok: boolean; error?: string }> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return { ok: false, error: "Not signed in" };

  const { error } = await supabase.from("notification_settings").upsert(
    {
      user_id: userId,
      reminders_enabled: settings.reminders_enabled,
      reminder_hour: settings.reminder_hour,
      reminder_minute: settings.reminder_minute,
      timezone: settings.timezone,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Local test notification (verifies permission + SW without the server). */
export async function showTestNotification(): Promise<{ ok: boolean; error?: string }> {
  if (!isPushSupported()) return { ok: false, error: "Push not supported on this device" };
  if (Notification.permission !== "granted") {
    return { ok: false, error: "Notifications are not enabled" };
  }

  try {
    const registration = await getRegistration();
    await registration.showNotification("Reps Tracker", {
      body: "Test reminder — you're all set! ✅",
      icon: "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      data: { url: "/focus" },
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to show test notification",
    };
  }
}
