-- Weekly goals + Seasons + Badges
-- 1. Weekly rep targets become the primary goal (per exercise, resets every Monday)
-- 2. Seasons: a named, dated "chapter" that rebases pace/streaks after time off
-- 3. Badges: season-scoped milestone achievements

-- Weekly target per exercise (NULL = not set; yearly goal_reps stays as a passive stat)
ALTER TABLE goals ADD COLUMN IF NOT EXISTS weekly_reps INTEGER;
ALTER TABLE goals ADD CONSTRAINT goals_weekly_reps_non_negative CHECK (weekly_reps IS NULL OR weekly_reps >= 0);

-- Season state on the profile (NULL season_start_date = no explicit season yet;
-- the app treats Jan 1 of the current year as the implicit season 1 start)
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS season_number INTEGER NOT NULL DEFAULT 1;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS season_name TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS season_start_date DATE;

-- Milestone badges, one per user+key+season
CREATE TABLE IF NOT EXISTS badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  season_number INTEGER NOT NULL DEFAULT 1,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT badges_user_key_season_unique UNIQUE (user_id, badge_key, season_number)
);

CREATE INDEX IF NOT EXISTS idx_badges_user_season
  ON badges (user_id, season_number);

ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own badges" ON badges;
CREATE POLICY "Users can view own badges"
  ON badges FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own badges" ON badges;
CREATE POLICY "Users can insert own badges"
  ON badges FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own badges" ON badges;
CREATE POLICY "Users can delete own badges"
  ON badges FOR DELETE
  USING (auth.uid() = user_id);
