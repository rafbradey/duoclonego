-- ==============================================================================
-- LASA-Quest: 12-item assessments, fixed 48-hour follow-up and Admin analytics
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
    protocol_version INTEGER NOT NULL DEFAULT 3 CHECK (protocol_version > 0),
    form_id TEXT NOT NULL CHECK (form_id IN ('A', 'B', 'C')),
    assigned_form TEXT NULL CHECK (assigned_form IN ('A', 'B')),
    class_code TEXT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    max_score INTEGER NOT NULL CHECK (max_score > 0),
    percentage NUMERIC(5, 2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
    trained_pct NUMERIC(5, 2) NULL CHECK (trained_pct >= 0 AND trained_pct <= 100),
    transfer_pct NUMERIC(5, 2) NULL CHECK (transfer_pct >= 0 AND transfer_pct <= 100),
    mean_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (mean_rt_ms >= 0),
    median_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (median_rt_ms >= 0),
    focus_loss_count INTEGER NOT NULL DEFAULT 0 CHECK (focus_loss_count >= 0),
    focus_lost_ms INTEGER NOT NULL DEFAULT 0 CHECK (focus_lost_ms >= 0),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    item_responses JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_id ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_wave ON public.assessment_attempts(wave);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_class_code ON public.assessment_attempts(class_code);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_completed_at ON public.assessment_attempts(completed_at DESC);

ALTER TABLE public.assessment_attempts
ADD COLUMN IF NOT EXISTS protocol_version INTEGER NOT NULL DEFAULT 1 CHECK (protocol_version > 0),
ADD COLUMN IF NOT EXISTS trained_pct NUMERIC(5, 2) NULL CHECK (trained_pct >= 0 AND trained_pct <= 100),
ADD COLUMN IF NOT EXISTS transfer_pct NUMERIC(5, 2) NULL CHECK (transfer_pct >= 0 AND transfer_pct <= 100),
ADD COLUMN IF NOT EXISTS mean_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (mean_rt_ms >= 0),
ADD COLUMN IF NOT EXISTS median_rt_ms INTEGER NOT NULL DEFAULT 0 CHECK (median_rt_ms >= 0),
ADD COLUMN IF NOT EXISTS focus_loss_count INTEGER NOT NULL DEFAULT 0 CHECK (focus_loss_count >= 0),
ADD COLUMN IF NOT EXISTS focus_lost_ms INTEGER NOT NULL DEFAULT 0 CHECK (focus_lost_ms >= 0),
ADD COLUMN IF NOT EXISTS item_responses JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Retain historical attempts; a revised instrument must not overwrite or mix them.
UPDATE public.assessment_attempts SET protocol_version = 2
WHERE protocol_version = 1 AND left(item_responses->0->>'item_id', 3) = 'v2_';
ALTER TABLE public.assessment_attempts ALTER COLUMN protocol_version SET DEFAULT 3;
ALTER TABLE public.assessment_attempts DROP CONSTRAINT IF EXISTS assessment_attempts_user_wave_unique;
CREATE UNIQUE INDEX IF NOT EXISTS idx_assessment_attempts_user_wave_protocol ON public.assessment_attempts(user_id, wave, protocol_version);
ALTER TABLE public.assessment_attempts DROP CONSTRAINT IF EXISTS assessment_current_protocol_shape;
ALTER TABLE public.assessment_attempts ADD CONSTRAINT assessment_current_protocol_shape CHECK (
    protocol_version <> 3 OR (form_id IN ('A', 'B') AND max_score = 12 AND score BETWEEN 0 AND 12
        AND jsonb_typeof(item_responses) = 'array' AND jsonb_array_length(item_responses) = 12)
);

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
    WITH CHECK (auth.uid() = user_id AND protocol_version = 3 AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active = true));

-- 4. Canonical public.app_study_settings singleton table for longitudinal protocol gates
CREATE TABLE IF NOT EXISTS public.app_study_settings (
    id TEXT PRIMARY KEY DEFAULT 'global',
    post_test_stage_threshold INTEGER NOT NULL DEFAULT 12 CHECK (post_test_stage_threshold BETWEEN 0 AND 24),
    pre_test_gate_mode TEXT NOT NULL DEFAULT 'recommended' CHECK (pre_test_gate_mode IN ('recommended', 'required')),
    retention_delay_days INTEGER NOT NULL DEFAULT 2 CHECK (retention_delay_days = 2),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Preserve existing threshold/gate choices; this protocol replaces all old delay choices.
ALTER TABLE public.app_study_settings
    ADD COLUMN IF NOT EXISTS post_test_stage_threshold INTEGER NOT NULL DEFAULT 12 CHECK (post_test_stage_threshold BETWEEN 0 AND 24),
    ADD COLUMN IF NOT EXISTS pre_test_gate_mode TEXT NOT NULL DEFAULT 'recommended',
    ADD COLUMN IF NOT EXISTS retention_delay_days INTEGER NOT NULL DEFAULT 2,
    ADD COLUMN IF NOT EXISTS counterbalance_next_form TEXT NOT NULL DEFAULT 'A' CHECK (counterbalance_next_form IN ('A', 'B'));
ALTER TABLE public.app_study_settings DROP CONSTRAINT IF EXISTS app_study_settings_pre_test_gate_mode_check;
UPDATE public.app_study_settings SET pre_test_gate_mode = CASE WHEN pre_test_gate_mode IN ('hard_gate', 'required') THEN 'required' ELSE 'recommended' END;
ALTER TABLE public.app_study_settings ADD CONSTRAINT app_study_settings_pre_test_gate_mode_check CHECK (pre_test_gate_mode IN ('recommended', 'required'));
ALTER TABLE public.app_study_settings ALTER COLUMN pre_test_gate_mode SET DEFAULT 'recommended';
ALTER TABLE public.app_study_settings ALTER COLUMN post_test_stage_threshold SET DEFAULT 12;

ALTER TABLE public.app_study_settings DROP CONSTRAINT IF EXISTS app_study_settings_retention_delay_days_check;
UPDATE public.app_study_settings SET retention_delay_days = 2;
ALTER TABLE public.app_study_settings ALTER COLUMN retention_delay_days SET DEFAULT 2;
ALTER TABLE public.app_study_settings ADD CONSTRAINT app_study_settings_retention_delay_days_check CHECK (retention_delay_days = 2);

-- One-time compatibility import. Do not create or write a competing settings table.
-- If a legacy table exists, preserve its data but revoke app access after migration.
DO $$
BEGIN
    IF to_regclass('public.assessment_settings') IS NOT NULL THEN
        EXECUTE 'INSERT INTO public.app_study_settings (id, post_test_stage_threshold, pre_test_gate_mode, retention_delay_days)
            SELECT ''global'', LEAST(24, GREATEST(0, post_test_milestone_stages)),
                CASE WHEN require_pretest_before_stage1 THEN ''required'' ELSE ''recommended'' END, 2
            FROM public.assessment_settings WHERE id = ''global'' ON CONFLICT (id) DO NOTHING';
        EXECUTE 'REVOKE ALL ON TABLE public.assessment_settings FROM PUBLIC, anon, authenticated';
    END IF;
END $$;

INSERT INTO public.app_study_settings (id)
VALUES ('global')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.app_study_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_study_settings FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.app_study_settings TO authenticated;

DROP POLICY IF EXISTS "Authenticated users read app study settings" ON public.app_study_settings;
CREATE POLICY "Authenticated users read app study settings"
    ON public.app_study_settings
    FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Admins insert app study settings" ON public.app_study_settings;
CREATE POLICY "Admins insert app study settings"
    ON public.app_study_settings
    FOR INSERT TO authenticated
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update app study settings" ON public.app_study_settings;
CREATE POLICY "Admins update app study settings"
    ON public.app_study_settings
    FOR UPDATE TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Atomic cohort-wide assignment, stable across browsers/devices. No client emulation.
CREATE OR REPLACE FUNCTION public.assign_assessment_form() RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE chosen TEXT;
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active = true) THEN
        RAISE EXCEPTION 'Active authenticated profile required' USING ERRCODE = '42501';
    END IF;
    -- Lock the singleton before checking the profile, including concurrent calls by the same learner.
    SELECT counterbalance_next_form INTO chosen FROM public.app_study_settings WHERE id = 'global' FOR UPDATE;
    IF chosen IS NULL THEN RAISE EXCEPTION 'Study settings unavailable'; END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND assigned_form IN ('A', 'B')) THEN
        RETURN (SELECT assigned_form FROM public.profiles WHERE id = auth.uid());
    END IF;
    UPDATE public.profiles SET assigned_form = chosen, pre_form = chosen,
        post_form = CASE WHEN chosen = 'A' THEN 'B' ELSE 'A' END WHERE id = auth.uid();
    UPDATE public.app_study_settings SET counterbalance_next_form = CASE WHEN chosen = 'A' THEN 'B' ELSE 'A' END WHERE id = 'global';
    RETURN chosen;
END;
$$;
REVOKE ALL ON FUNCTION public.assign_assessment_form() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assign_assessment_form() TO authenticated;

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
