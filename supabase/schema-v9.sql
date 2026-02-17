-- Migration v9: Add weekly_plans table for full weekly workout planning
-- and weekly_template column to fitness_goals for default schedule

-- Create weekly_plans table to store custom weekly workout plans
CREATE TABLE IF NOT EXISTS weekly_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  -- Array of 7 days (Sun-Sat), each can be: 'gym', 'run', 'activity', 'double', 'rest'
  day_plans TEXT[] NOT NULL DEFAULT ARRAY['rest','rest','rest','rest','rest','rest','rest'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_weekly_plan UNIQUE (user_id, week_start)
);

-- RLS for weekly_plans
ALTER TABLE weekly_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own weekly plans"
  ON weekly_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own weekly plans"
  ON weekly_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own weekly plans"
  ON weekly_plans FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own weekly plans"
  ON weekly_plans FOR DELETE
  USING (auth.uid() = user_id);

-- Index for quick lookups by user and week
CREATE INDEX IF NOT EXISTS idx_weekly_plans_user_week
  ON weekly_plans (user_id, week_start);

-- Add weekly_template column to fitness_goals for default weekly schedule
-- This is a 7-element array representing the default workout type for each day
ALTER TABLE fitness_goals
ADD COLUMN IF NOT EXISTS weekly_template TEXT[] DEFAULT NULL;

COMMENT ON COLUMN fitness_goals.weekly_template IS 'Default 7-day weekly template (Sun-Sat): gym, run, activity, double, rest';
COMMENT ON TABLE weekly_plans IS 'Custom weekly workout plans that override the default template';
