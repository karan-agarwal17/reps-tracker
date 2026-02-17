-- Migration v10: Convert weekly_plans and fitness_goals to support multiple items per day
-- Changes day_plans from TEXT[] (single value per day) to JSONB (array of items per day)

-- Step 1: Add new JSONB column to weekly_plans
ALTER TABLE weekly_plans
ADD COLUMN IF NOT EXISTS day_plans_v2 JSONB;

-- Step 2: Migrate existing data from TEXT[] to JSONB format
-- Old format: ['gym', 'run', 'rest', ...]
-- New format: [[{type: 'gym', id: uuid}], [{type: 'run', id: uuid}], [], ...]
UPDATE weekly_plans
SET day_plans_v2 = (
  SELECT jsonb_agg(
    CASE
      WHEN elem = 'rest' THEN '[]'::jsonb
      WHEN elem = 'double' THEN jsonb_build_array(
        jsonb_build_object('type', 'gym', 'id', gen_random_uuid()::text),
        jsonb_build_object('type', 'run', 'id', gen_random_uuid()::text)
      )
      ELSE jsonb_build_array(
        jsonb_build_object('type', elem, 'id', gen_random_uuid()::text)
      )
    END
  )
  FROM unnest(day_plans) WITH ORDINALITY AS t(elem, ord)
)
WHERE day_plans_v2 IS NULL;

-- Step 3: Set default for new rows
ALTER TABLE weekly_plans
ALTER COLUMN day_plans_v2 SET DEFAULT '[[],[],[],[],[],[],[]]'::jsonb;

-- Step 4: Drop old column and rename new one
ALTER TABLE weekly_plans DROP COLUMN day_plans;
ALTER TABLE weekly_plans RENAME COLUMN day_plans_v2 TO day_plans;

-- Step 5: Add NOT NULL constraint
ALTER TABLE weekly_plans
ALTER COLUMN day_plans SET NOT NULL;

-- Step 6: Same migration for fitness_goals.weekly_template
ALTER TABLE fitness_goals
ADD COLUMN IF NOT EXISTS weekly_template_v2 JSONB;

-- Migrate existing weekly_template data
UPDATE fitness_goals
SET weekly_template_v2 = (
  SELECT jsonb_agg(
    CASE
      WHEN elem = 'rest' THEN '[]'::jsonb
      WHEN elem = 'double' THEN jsonb_build_array(
        jsonb_build_object('type', 'gym', 'id', gen_random_uuid()::text),
        jsonb_build_object('type', 'run', 'id', gen_random_uuid()::text)
      )
      ELSE jsonb_build_array(
        jsonb_build_object('type', elem, 'id', gen_random_uuid()::text)
      )
    END
  )
  FROM unnest(weekly_template) WITH ORDINALITY AS t(elem, ord)
)
WHERE weekly_template IS NOT NULL AND weekly_template_v2 IS NULL;

-- Drop old column and rename
ALTER TABLE fitness_goals DROP COLUMN IF EXISTS weekly_template;
ALTER TABLE fitness_goals RENAME COLUMN weekly_template_v2 TO weekly_template;

-- Update comments
COMMENT ON COLUMN weekly_plans.day_plans IS 'JSONB array of 7 days (Sun-Sat), each day is array of plan items: {type, id, activity_type_id?, name?}';
COMMENT ON COLUMN fitness_goals.weekly_template IS 'Default 7-day weekly template as JSONB array of plan item arrays';
