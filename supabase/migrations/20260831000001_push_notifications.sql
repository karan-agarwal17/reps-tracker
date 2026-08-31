-- Push notification reminders
-- notification_settings: one row per user (reminder preferences)
-- push_subscriptions: one row per device/browser push subscription
--
-- Idempotent: safe to run more than once.
-- Uses gen_random_uuid() (built-in since Postgres 13) because newer Supabase
-- projects install uuid-ossp into the `extensions` schema, where the
-- unqualified uuid_generate_v4() is not on the search_path.

CREATE TABLE IF NOT EXISTS notification_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reminders_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_hour INTEGER CHECK (reminder_hour >= 0 AND reminder_hour <= 23),
  reminder_minute INTEGER CHECK (reminder_minute >= 0 AND reminder_minute <= 59),
  timezone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth_secret TEXT NOT NULL,
  expiration_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT push_subscriptions_user_endpoint_unique UNIQUE (user_id, endpoint)
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user
  ON push_subscriptions (user_id);

ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies are recreated (drop-if-exists) so reruns never fail
DROP POLICY IF EXISTS "Users can view own notification_settings" ON notification_settings;
CREATE POLICY "Users can view own notification_settings"
  ON notification_settings FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own notification_settings" ON notification_settings;
CREATE POLICY "Users can insert own notification_settings"
  ON notification_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notification_settings" ON notification_settings;
CREATE POLICY "Users can update own notification_settings"
  ON notification_settings FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notification_settings" ON notification_settings;
CREATE POLICY "Users can delete own notification_settings"
  ON notification_settings FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own push_subscriptions" ON push_subscriptions;
CREATE POLICY "Users can view own push_subscriptions"
  ON push_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own push_subscriptions" ON push_subscriptions;
CREATE POLICY "Users can insert own push_subscriptions"
  ON push_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own push_subscriptions" ON push_subscriptions;
CREATE POLICY "Users can update own push_subscriptions"
  ON push_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own push_subscriptions" ON push_subscriptions;
CREATE POLICY "Users can delete own push_subscriptions"
  ON push_subscriptions FOR DELETE
  USING (auth.uid() = user_id);
