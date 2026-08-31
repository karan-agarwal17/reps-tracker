-- Personal Fitness Tracker Schema v2
-- Run this in Supabase SQL Editor AFTER the initial schema

-- ============================================
-- NEW TABLES
-- ============================================

-- Gym Sessions: Track workout days with notes
CREATE TABLE IF NOT EXISTS gym_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT gym_sessions_user_date_unique UNIQUE (user_id, session_date)
);

-- Runs: Track running with distance and type
CREATE TABLE IF NOT EXISTS runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_date DATE NOT NULL,
  run_type TEXT NOT NULL CHECK (run_type IN ('indoor', 'outdoor')),
  distance_miles DECIMAL(6,2) NOT NULL CHECK (distance_miles >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activities: Track other activities (sports, hikes, etc.)
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  activity_type TEXT NOT NULL,
  duration_minutes INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_gym_sessions_user_date
  ON gym_sessions (user_id, session_date);

CREATE INDEX IF NOT EXISTS idx_runs_user_date
  ON runs (user_id, run_date);

CREATE INDEX IF NOT EXISTS idx_activities_user_date
  ON activities (user_id, activity_date);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE gym_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Gym Sessions policies
CREATE POLICY "Users can view own gym_sessions"
  ON gym_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own gym_sessions"
  ON gym_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own gym_sessions"
  ON gym_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own gym_sessions"
  ON gym_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Runs policies
CREATE POLICY "Users can view own runs"
  ON runs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own runs"
  ON runs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own runs"
  ON runs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own runs"
  ON runs FOR DELETE
  USING (auth.uid() = user_id);

-- Activities policies
CREATE POLICY "Users can view own activities"
  ON activities FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activities"
  ON activities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own activities"
  ON activities FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own activities"
  ON activities FOR DELETE
  USING (auth.uid() = user_id);
