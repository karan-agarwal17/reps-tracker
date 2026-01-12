-- Personal Fitness Tracker Schema v3
-- Run this in Supabase SQL Editor AFTER schema-v2

-- ============================================
-- ACTIVITY TYPES TABLE (User-specific)
-- ============================================

CREATE TABLE IF NOT EXISTS activity_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'star',
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT activity_types_user_name_unique UNIQUE (user_id, name)
);

-- Index for activity types
CREATE INDEX IF NOT EXISTS idx_activity_types_user
  ON activity_types (user_id, sort_order);

-- RLS for activity_types
ALTER TABLE activity_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own activity_types"
  ON activity_types FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activity_types"
  ON activity_types FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own activity_types"
  ON activity_types FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own activity_types"
  ON activity_types FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- UPDATE ACTIVITIES TABLE
-- Add new columns for activity-specific data
-- ============================================

-- Add subtype column (e.g., simulator/range/course for golf, singles/doubles/mix for badminton)
ALTER TABLE activities ADD COLUMN IF NOT EXISTS subtype TEXT;

-- Add distance column for hiking
ALTER TABLE activities ADD COLUMN IF NOT EXISTS distance_miles DECIMAL(6,2);

-- Add holes column for golf
ALTER TABLE activities ADD COLUMN IF NOT EXISTS holes INTEGER;

-- Add activity_type_id to reference the activity_types table
ALTER TABLE activities ADD COLUMN IF NOT EXISTS activity_type_id UUID REFERENCES activity_types(id) ON DELETE SET NULL;
