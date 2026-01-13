-- Migration v7: Add annual_target column to fitness_goals
-- Separates the annual goal from scheduled days

ALTER TABLE fitness_goals
ADD COLUMN annual_target INTEGER DEFAULT NULL;

-- annual_target: Total gym/run days target for the year (e.g., 150)
-- This is independent from scheduled_days which just controls Focus page display

COMMENT ON COLUMN fitness_goals.annual_target IS 'Target number of gym/run days for the year';
