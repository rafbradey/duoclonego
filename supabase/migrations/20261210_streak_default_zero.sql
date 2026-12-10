-- Streak Default Zero & Nullable First-Activity Date Migration
-- Apply manually in Supabase SQL Editor. Never replay src/data/supabase_schema.sql on an established database.
--
-- Purpose:
-- 1. Ensure newly registered learners start at streak = 0 (not 1) and last_active_date = NULL
--    until they actually complete their first stage or practice drill.
-- 2. Reset completely untouched legacy rows (streak = 1 with zero XP, zero lessons, and zero practice)
--    to streak = 0 / last_active_date = NULL without modifying any active learner's progress.

BEGIN;

ALTER TABLE public.profiles
    ALTER COLUMN streak SET DEFAULT 0;

ALTER TABLE public.profiles
    ALTER COLUMN last_active_date DROP DEFAULT;

UPDATE public.profiles
SET
    streak = 0,
    last_active_date = NULL
WHERE COALESCE(streak, 0) = 1
  AND COALESCE(xp, 0) = 0
  AND COALESCE(practice_sessions_completed, 0) = 0
  AND jsonb_array_length(COALESCE(completed_lessons, '[]'::jsonb)) = 0
  AND COALESCE(daily_activity, '{}'::jsonb) = '{}'::jsonb;

COMMIT;
