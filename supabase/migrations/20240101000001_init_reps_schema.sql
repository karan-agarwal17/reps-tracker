-- Reps Tracker Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension (usually already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Exercises table
CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Daily totals: one row per user + exercise + date
CREATE TABLE daily_totals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  reps INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT reps_non_negative CHECK (reps >= 0)
);

-- Yearly goals per exercise
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  goal_reps INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT goal_reps_non_negative CHECK (goal_reps >= 0),
  CONSTRAINT year_reasonable CHECK (year >= 2000 AND year <= 2100)
);

-- ============================================
-- UNIQUE CONSTRAINTS
-- ============================================

ALTER TABLE daily_totals
  ADD CONSTRAINT daily_totals_user_exercise_date_unique
  UNIQUE (user_id, exercise_id, log_date);

ALTER TABLE goals
  ADD CONSTRAINT goals_user_exercise_year_unique
  UNIQUE (user_id, exercise_id, year);

-- ============================================
-- INDEXES (for aggregation queries)
-- ============================================

-- Fast lookups for daily totals by user + exercise + date range
CREATE INDEX idx_daily_totals_user_exercise_date
  ON daily_totals (user_id, exercise_id, log_date);

-- Fast year-to-date aggregations
CREATE INDEX idx_daily_totals_user_exercise
  ON daily_totals (user_id, exercise_id);

-- Goals lookup by user + exercise + year
CREATE INDEX idx_goals_user_exercise_year
  ON goals (user_id, exercise_id, year);

-- Exercises by user
CREATE INDEX idx_exercises_user
  ON exercises (user_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_totals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

-- Exercises policies
CREATE POLICY "Users can view own exercises"
  ON exercises FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercises"
  ON exercises FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own exercises"
  ON exercises FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own exercises"
  ON exercises FOR DELETE
  USING (auth.uid() = user_id);

-- Daily totals policies
CREATE POLICY "Users can view own daily_totals"
  ON daily_totals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily_totals"
  ON daily_totals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own daily_totals"
  ON daily_totals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own daily_totals"
  ON daily_totals FOR DELETE
  USING (auth.uid() = user_id);

-- Goals policies
CREATE POLICY "Users can view own goals"
  ON goals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
  ON goals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
  ON goals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
  ON goals FOR DELETE
  USING (auth.uid() = user_id);
