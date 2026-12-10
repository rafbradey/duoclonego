-- ==============================================================================
-- LASA-Quest: Cross-Device Personal History & Telemetry for Tall Man Rapid Reflex
-- ==============================================================================
-- Apply manually in Supabase SQL Editor after 20261207_assessments_and_admin_analytics.sql.
-- Never replay src/data/supabase_schema.sql on an established database.
-- ==============================================================================

BEGIN;

-- 1. Idempotently ensure public.is_admin() exists for RLS checks
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'admin'
          AND is_active = true
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Create public.rapid_reflex_runs table (Personal Run History, Speed & Missed Pairs)
CREATE TABLE IF NOT EXISTS public.rapid_reflex_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    duration_seconds INTEGER NOT NULL DEFAULT 60 CHECK (duration_seconds IN (30, 60, 90)),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
    total_answered INTEGER NOT NULL DEFAULT 0 CHECK (total_answered >= 0),
    total_correct INTEGER NOT NULL DEFAULT 0 CHECK (total_correct >= 0),
    accuracy INTEGER NOT NULL DEFAULT 0 CHECK (accuracy >= 0 AND accuracy <= 100),
    best_combo INTEGER NOT NULL DEFAULT 1 CHECK (best_combo >= 1 AND best_combo <= 4),
    avg_response_ms INTEGER NULL CHECK (avg_response_ms IS NULL OR avg_response_ms >= 0),
    scope_label TEXT NOT NULL DEFAULT 'All Unlocked Pairs',
    challenge_types JSONB NOT NULL DEFAULT '[]'::jsonb,
    missed_pairs JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rapid_reflex_runs_user_created
    ON public.rapid_reflex_runs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rapid_reflex_runs_user_duration_score
    ON public.rapid_reflex_runs (user_id, duration_seconds, score DESC);

-- 3. Strict Row-Level Security (Personal History Only — No Public Leaderboard Exposure)
ALTER TABLE public.rapid_reflex_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own rapid reflex runs" ON public.rapid_reflex_runs;
CREATE POLICY "Users can view own rapid reflex runs"
    ON public.rapid_reflex_runs
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own rapid reflex runs" ON public.rapid_reflex_runs;
CREATE POLICY "Users can insert own rapid reflex runs"
    ON public.rapid_reflex_runs
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON public.rapid_reflex_runs TO authenticated;

COMMIT;
