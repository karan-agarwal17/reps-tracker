-- Migration v8: Change fitness goals from annual targets to weekly days per week
-- Also adds offline sync support tables

-- Modify fitness_goals: replace annual_target concept with days_per_week
-- The scheduled_days array should have exactly days_per_week entries
-- days_per_week is the target number of gym/run sessions per week

-- Add days_per_week column if not exists (we'll keep annual_target for backward compatibility)
ALTER TABLE fitness_goals
ADD COLUMN IF NOT EXISTS days_per_week INTEGER DEFAULT NULL;

COMMENT ON COLUMN fitness_goals.days_per_week IS 'Target number of gym/run days per week (1-7)';

-- Add weekly_reschedules table to track when user reschedules a gym/run day within a week
CREATE TABLE IF NOT EXISTS weekly_reschedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_type VARCHAR(10) NOT NULL CHECK (goal_type IN ('gym', 'run')),
  week_start DATE NOT NULL,
  original_day INTEGER NOT NULL CHECK (original_day >= 0 AND original_day <= 6),
  new_day INTEGER NOT NULL CHECK (new_day >= 0 AND new_day <= 6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_reschedule UNIQUE (user_id, goal_type, week_start, original_day)
);

-- RLS for weekly_reschedules
ALTER TABLE weekly_reschedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reschedules"
  ON weekly_reschedules FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reschedules"
  ON weekly_reschedules FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reschedules"
  ON weekly_reschedules FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reschedules"
  ON weekly_reschedules FOR DELETE
  USING (auth.uid() = user_id);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_weekly_reschedules_user_week
  ON weekly_reschedules (user_id, week_start);

-- Offline sync queue table - stores pending operations when offline
CREATE TABLE IF NOT EXISTS offline_sync_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation_type VARCHAR(20) NOT NULL CHECK (operation_type IN ('INSERT', 'UPDATE', 'DELETE', 'UPSERT')),
  table_name VARCHAR(50) NOT NULL,
  record_id UUID,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  synced_at TIMESTAMPTZ DEFAULT NULL,
  sync_error TEXT DEFAULT NULL,
  retry_count INTEGER DEFAULT 0
);

-- RLS for offline_sync_queue
ALTER TABLE offline_sync_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sync queue"
  ON offline_sync_queue FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sync queue"
  ON offline_sync_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sync queue"
  ON offline_sync_queue FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sync queue"
  ON offline_sync_queue FOR DELETE
  USING (auth.uid() = user_id);

-- Index for quick lookups of pending syncs
CREATE INDEX IF NOT EXISTS idx_offline_sync_pending
  ON offline_sync_queue (user_id, synced_at)
  WHERE synced_at IS NULL;
