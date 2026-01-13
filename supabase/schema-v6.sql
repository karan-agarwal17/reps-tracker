-- Migration v6: Add scheduled_days column to fitness_goals
-- This enables users to schedule specific days of the week for gym/running activities

ALTER TABLE fitness_goals
ADD COLUMN scheduled_days INTEGER[] DEFAULT NULL;

-- scheduled_days stores day numbers: 0=Sunday, 1=Monday, ..., 6=Saturday
-- Example: {1,3,5} = Monday, Wednesday, Friday

COMMENT ON COLUMN fitness_goals.scheduled_days IS 'Array of day-of-week numbers (0-6, Sunday=0) when activity is scheduled';
