-- ==============================================================================
-- LASA-Quest Phase 8: Psychometric Pre/Post/Retention Assessments & Admin Analytics
-- ==============================================================================
-- Apply manually in Supabase SQL Editor after 10_phase7_profile_registration_fields.sql.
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

-- 2. Extend public.profiles with counterbalanced form assignment & cohort code
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS assigned_form TEXT NULL CHECK (assigned_form IN ('A', 'B')),
ADD COLUMN IF NOT EXISTS pre_form TEXT NULL CHECK (pre_form IN ('A', 'B', 'C')),
ADD COLUMN IF NOT EXISTS post_form TEXT NULL CHECK (post_form IN ('A', 'B', 'C')),
ADD COLUMN IF NOT EXISTS class_code TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_class_code ON public.profiles(class_code);

-- 3. Create public.assessment_attempts table (Pre-Test, Post-Test, Retention)
CREATE TABLE IF NOT EXISTS public.assessment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    wave TEXT NOT NULL CHECK (wave IN ('pre', 'post', 'retention')),
    form_id TEXT NOT NULL CHECK (form_id IN ('A', 'B', 'C')),
    assigned_form TEXT NULL CHECK (assigned_form IN ('A', 'B')),
    class_code TEXT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    max_score INTEGER NOT NULL CHECK (max_score > 0),
    percentage NUMERIC(5, 2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
    mean_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (mean_rt_ms >= 0),
    median_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (median_rt_ms >= 0),
    focus_loss_count INTEGER NOT NULL DEFAULT 0 CHECK (focus_loss_count >= 0),
    focus_lost_ms INTEGER NOT NULL DEFAULT 0 CHECK (focus_lost_ms >= 0),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    item_responses JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT assessment_attempts_user_wave_unique UNIQUE (user_id, wave)
);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_id ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_wave ON public.assessment_attempts(wave);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_class_code ON public.assessment_attempts(class_code);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_completed_at ON public.assessment_attempts(completed_at DESC);

ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.assessment_attempts FROM anon;
GRANT SELECT, INSERT ON TABLE public.assessment_attempts TO authenticated;

DROP POLICY IF EXISTS "Learners read own assessments and admins read all" ON public.assessment_attempts;
CREATE POLICY "Learners read own assessments and admins read all"
    ON public.assessment_attempts
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Learners insert own assessment attempts" ON public.assessment_attempts;
CREATE POLICY "Learners insert own assessment attempts"
    ON public.assessment_attempts
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- 4. Create public.assessment_settings singleton table for longitudinal protocol rules
CREATE TABLE IF NOT EXISTS public.assessment_settings (
    id TEXT PRIMARY KEY DEFAULT 'global',
    require_pretest_before_stage1 BOOLEAN NOT NULL DEFAULT false,
    post_test_milestone_stages INTEGER NOT NULL DEFAULT 24 CHECK (post_test_milestone_stages BETWEEN 0 AND 24),
    retention_delay_days INTEGER NOT NULL DEFAULT 7 CHECK (retention_delay_days BETWEEN 0 AND 90),
    retention_form_mode TEXT NOT NULL DEFAULT 'C' CHECK (retention_form_mode IN ('C', 'baseline')),
    timed_mode_enabled BOOLEAN NOT NULL DEFAULT false,
    timed_mode_minutes INTEGER NOT NULL DEFAULT 15 CHECK (timed_mode_minutes BETWEEN 5 AND 60),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.assessment_settings (id)
VALUES ('global')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.assessment_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.assessment_settings FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.assessment_settings TO authenticated;

DROP POLICY IF EXISTS "Authenticated users read assessment settings" ON public.assessment_settings;
CREATE POLICY "Authenticated users read assessment settings"
    ON public.assessment_settings
    FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admins insert assessment settings" ON public.assessment_settings;
CREATE POLICY "Admins insert assessment settings"
    ON public.assessment_settings
    FOR INSERT TO authenticated
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update assessment settings" ON public.assessment_settings;
CREATE POLICY "Admins update assessment settings"
    ON public.assessment_settings
    FOR UPDATE TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 5. Ensure Admins can inspect cohort telemetry tables safely
DO $$
BEGIN
    IF to_regclass('public.level_attempts') IS NOT NULL THEN
        EXECUTE 'DROP POLICY IF EXISTS "Users or admins view level attempts" ON public.level_attempts';
        EXECUTE 'DROP POLICY IF EXISTS "Users can view own level attempts" ON public.level_attempts';
        EXECUTE 'CREATE POLICY "Users or admins view level attempts" ON public.level_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin())';
    END IF;

    IF to_regclass('public.reward_transactions') IS NOT NULL THEN
        EXECUTE 'DROP POLICY IF EXISTS "Users or admins view reward transactions" ON public.reward_transactions';
        EXECUTE 'CREATE POLICY "Users or admins view reward transactions" ON public.reward_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin())';
    END IF;

    IF to_regclass('public.user_progress') IS NOT NULL THEN
        EXECUTE 'DROP POLICY IF EXISTS "Users or admins view user progress" ON public.user_progress';
        EXECUTE 'CREATE POLICY "Users or admins view user progress" ON public.user_progress FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin())';
    END IF;
END $$;

COMMIT;
