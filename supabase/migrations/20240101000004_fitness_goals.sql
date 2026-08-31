-- Personal Fitness Tracker Schema v4
-- Run this in Supabase SQL Editor AFTER schema-v3

-- ============================================
-- FITNESS GOALS TABLE (Gym/Run frequency goals)
-- ============================================

CREATE TABLE IF NOT EXISTS fitness_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_type TEXT NOT NULL CHECK (goal_type IN ('gym', 'run')),
  period TEXT NOT NULL CHECK (period IN ('weekly', 'monthly', 'yearly')),
  target_days INTEGER NOT NULL CHECK (target_days > 0),
  year INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One goal per type/period/year combination per user
  CONSTRAINT fitness_goals_unique UNIQUE (user_id, goal_type, period, year)
);

-- Index for fitness_goals
CREATE INDEX IF NOT EXISTS idx_fitness_goals_user_year
  ON fitness_goals (user_id, year);

-- RLS for fitness_goals
ALTER TABLE fitness_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own fitness_goals"
  ON fitness_goals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own fitness_goals"
  ON fitness_goals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own fitness_goals"
  ON fitness_goals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own fitness_goals"
  ON fitness_goals FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_fitness_goals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS fitness_goals_updated_at ON fitness_goals;
CREATE TRIGGER fitness_goals_updated_at
  BEFORE UPDATE ON fitness_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_fitness_goals_updated_at();
