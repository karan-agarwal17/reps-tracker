import { NextRequest, NextResponse } from "next/server";
import webpush from "web-push";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  buildReminderMessage,
  computeRepStreak,
  getLocalDateInTimezone,
  sumDailyTargets,
  sumWeeklyPaceTargets,
} from "@/lib/push/reminderLogic";
import { getMondayWeekStart, daysLeftInWeek } from "@/lib/services/seasonService";

interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth_secret: string;
}

function getDaysLeftInYear(dateString: string): number {
  const [year, month, day] = dateString.split("-").map(Number);
  const now = new Date(year, month - 1, day);
  const endOfYear = new Date(year, 11, 31);
  const diffDays = Math.ceil((endOfYear.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays + 1; // today counts as a day you can work out
}

export async function GET(request: NextRequest) {
  // Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set
  const authHeader = request.headers.get("authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || authHeader !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "Missing VAPID keys (NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)" },
      { status: 500 }
    );
  }
  webpush.setVapidDetails(
    process.env.VAPID_CONTACT ?? "mailto:admin@example.com",
    publicKey,
    privateKey
  );

  const supabase = getSupabaseAdmin();

  // 1. Everyone who opted into reminders
  const { data: settings, error: settingsError } = await supabase
    .from("notification_settings")
    .select("user_id, timezone")
    .eq("reminders_enabled", true);

  if (settingsError) {
    return NextResponse.json({ error: settingsError.message }, { status: 500 });
  }
  if (!settings || settings.length === 0) {
    return NextResponse.json({ sent: 0, skipped: 0, failed: 0 });
  }

  let sent = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (const setting of settings) {
    const timezone = setting.timezone || "UTC";
    const today = getLocalDateInTimezone(timezone);
    const year = today.slice(0, 4);

    // 2. Year-to-date + today's reps, goals, and subscriptions for this user
    const [totalsRes, goalsRes, subsRes] = await Promise.all([
      supabase
        .from("daily_totals")
        .select("exercise_id, log_date, reps")
        .eq("user_id", setting.user_id)
        .gte("log_date", `${year}-01-01`)
        .lte("log_date", today),
      supabase
        .from("goals")
        .select("exercise_id, goal_reps, weekly_reps")
        .eq("user_id", setting.user_id)
        .eq("year", Number(year)),
      supabase
        .from("push_subscriptions")
        .select("id, user_id, endpoint, p256dh, auth_secret")
        .eq("user_id", setting.user_id)
        .returns<PushSubscriptionRow[]>(),
    ]);

    if (totalsRes.error || goalsRes.error || subsRes.error) {
      failures.push(
        `${setting.user_id}: query error — ${totalsRes.error?.message ?? goalsRes.error?.message ?? subsRes.error?.message}`
      );
      continue;
    }

    const totals = totalsRes.data ?? [];
    const goals = goalsRes.data ?? [];
    const subscriptions = subsRes.data ?? [];
    if (subscriptions.length === 0) {
      skipped++;
      continue;
    }

    // 3. Compose the message from today's progress
    const yearTotalsByExercise = new Map<string, number>();
    const repsByDate: Record<string, number> = {};
    let todayReps = 0;
    for (const row of totals) {
      yearTotalsByExercise.set(
        row.exercise_id,
        (yearTotalsByExercise.get(row.exercise_id) ?? 0) + row.reps
      );
      repsByDate[row.log_date] = (repsByDate[row.log_date] ?? 0) + row.reps;
      if (row.log_date === today) todayReps += row.reps;
    }

    // Weekly targets take precedence; fall back to yearly pace
    const weekTotalsByExercise = new Map<string, number>();
    const weekStart = getMondayWeekStart(today);
    for (const row of totals) {
      if (row.log_date >= weekStart) {
        weekTotalsByExercise.set(
          row.exercise_id,
          (weekTotalsByExercise.get(row.exercise_id) ?? 0) + row.reps
        );
      }
    }
    const dailyTarget =
      sumWeeklyPaceTargets(goals, weekTotalsByExercise, daysLeftInWeek(today)) ??
      sumDailyTargets(goals, yearTotalsByExercise, getDaysLeftInYear(today));
    const streak = computeRepStreak(repsByDate, today);
    const message = buildReminderMessage({ todayReps, dailyTarget, streakDays: streak });

    if (!message) {
      skipped++;
      continue; // already on pace — don't nag
    }

    // 4. Send to each device, pruning dead subscriptions
    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_secret } },
          JSON.stringify({ ...message, data: { url: "/focus" } })
        );
        sent++;
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        } else {
          const detail = err instanceof Error ? err.message : String(err);
          failures.push(`${setting.user_id}: send failed — ${detail}`);
        }
      }
    }
  }

  return NextResponse.json({ sent, skipped, failed: failures.length, failures });
}
