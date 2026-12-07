-- ==============================================================================
-- LASA-Quest Phase 4: Supabase Database Schema & Row Level Security (RLS)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/itgdqyezvpjbpscvsokx/sql/new
-- ==============================================================================

-- 1. Create Profiles table linked to Supabase Auth
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    username TEXT UNIQUE,
    first_name TEXT NULL,
    last_name TEXT NULL,
    birthday DATE NULL,
    display_name TEXT,
    avatar TEXT DEFAULT 'default_male',
    level INTEGER DEFAULT 1,
    hearts INTEGER DEFAULT 5,
    streak INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    diamonds INTEGER DEFAULT 1200,
    earned_diamonds INTEGER NOT NULL DEFAULT 0,
    completed_lessons JSONB DEFAULT '[]'::jsonb,
    unlocked_badges JSONB DEFAULT '[]'::jsonb,
    mistakes_queue JSONB DEFAULT '[]'::jsonb,
    practice_sessions_completed INTEGER DEFAULT 0,
    srs_records JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast username queries
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- 2. Create Level Attempts Table (Audit log for research analytics)
CREATE TABLE IF NOT EXISTS public.level_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    level_id TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    accuracy NUMERIC(5, 2) DEFAULT 0.0,
    xp_earned INTEGER DEFAULT 0,
    completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_level_attempts_user_id ON public.level_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_level_attempts_level_id ON public.level_attempts(level_id);

-- 3. Automated User Provisioning Trigger
-- Automatically creates a public.profiles row whenever a user registers in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_first_name TEXT;
    v_last_name TEXT;
    v_birthday DATE := NULL;
    v_raw_birthday TEXT;
    v_display_name TEXT;
    v_username TEXT;
BEGIN
    v_first_name := NULLIF(trim(COALESCE(new.raw_user_meta_data->>'first_name', '')), '');
    v_last_name := NULLIF(trim(COALESCE(new.raw_user_meta_data->>'last_name', '')), '');
    v_raw_birthday := NULLIF(trim(COALESCE(new.raw_user_meta_data->>'birthday', '')), '');

    IF v_raw_birthday ~ '^\d{4}-\d{2}-\d{2}$' THEN
        BEGIN
            v_birthday := v_raw_birthday::date;
        EXCEPTION WHEN OTHERS THEN
            v_birthday := NULL;
        END;
    END IF;

    v_username := COALESCE(
        NULLIF(trim(COALESCE(new.raw_user_meta_data->>'username', '')), ''),
        NULLIF(split_part(COALESCE(new.email, ''), '@', 1), ''),
        'learner'
    );

    v_display_name := NULLIF(trim(concat_ws(' ', v_first_name, v_last_name)), '');
    IF v_display_name IS NULL THEN
        v_display_name := COALESCE(
            NULLIF(trim(COALESCE(new.raw_user_meta_data->>'display_name', '')), ''),
            NULLIF(trim(COALESCE(new.raw_user_meta_data->>'full_name', '')), ''),
            NULLIF(trim(COALESCE(new.raw_user_meta_data->>'name', '')), ''),
            v_username,
            'Learner'
        );
    END IF;

    INSERT INTO public.profiles (
        id,
        email,
        username,
        display_name,
        first_name,
        last_name,
        birthday,
        avatar
    )
    VALUES (
        new.id,
        new.email,
        v_username,
        v_display_name,
        v_first_name,
        v_last_name,
        v_birthday,
        COALESCE(NULLIF(trim(COALESCE(new.raw_user_meta_data->>'avatar', '')), ''), 'default_male')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Automatically update 'updated_at' column
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profiles_updated ON public.profiles;
CREATE TRIGGER on_profiles_updated
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Row Level Security (RLS) Configuration
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.level_attempts ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies:
-- Allow users to view profiles (needed for leaderboards/public showcase in Phase 5)
DROP POLICY IF EXISTS "Profiles are readable by authenticated and anon users" ON public.profiles;
CREATE POLICY "Profiles are readable by authenticated and anon users"
    ON public.profiles
    FOR SELECT
    USING (true);

-- Allow authenticated users to insert their own profile
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Allow users to update strictly their own profile
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Level Attempts RLS Policies:
-- Users can only view their own attempts
DROP POLICY IF EXISTS "Users can view own level attempts" ON public.level_attempts;
CREATE POLICY "Users can view own level attempts"
    ON public.level_attempts
    FOR SELECT
    USING (auth.uid() = user_id);

-- Users can only record their own level attempts
DROP POLICY IF EXISTS "Users can insert own level attempts" ON public.level_attempts;
CREATE POLICY "Users can insert own level attempts"
    ON public.level_attempts
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Schema and Table Grants for PostgREST API access
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.profiles TO anon, authenticated;
GRANT ALL ON TABLE public.level_attempts TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated;

-- ==============================================================================
-- 6. Phase 5A: LASA-Quest Shop Extensions & Atomic Purchase RPC Functions
-- ==============================================================================

-- Add inventory and daily tracking columns to public.profiles if not present
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS streak_freeze_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_active_date DATE DEFAULT CURRENT_DATE;

-- Atomic Heart Refill Purchase RPC Function
CREATE OR REPLACE FUNCTION public.buy_heart_refill(cost INTEGER DEFAULT 350)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    current_diamonds INTEGER;
    current_hearts INTEGER;
    uid UUID := auth.uid();
BEGIN
    IF uid IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Unauthenticated');
    END IF;

    SELECT diamonds, hearts INTO current_diamonds, current_hearts
    FROM public.profiles
    WHERE id = uid
    FOR UPDATE;

    IF current_hearts >= 5 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Hearts already full');
    END IF;

    IF current_diamonds < cost THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient gems');
    END IF;

    UPDATE public.profiles
    SET diamonds = diamonds - cost,
        hearts = 5,
        updated_at = NOW()
    WHERE id = uid;

    RETURN jsonb_build_object(
        'success', true,
        'diamonds', current_diamonds - cost,
        'hearts', 5
    );
END;
$$;

-- Atomic Streak Freeze Purchase RPC Function
CREATE OR REPLACE FUNCTION public.buy_streak_freeze(cost INTEGER DEFAULT 400)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    current_diamonds INTEGER;
    current_freezes INTEGER;
    uid UUID := auth.uid();
BEGIN
    IF uid IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Unauthenticated');
    END IF;

    SELECT diamonds, COALESCE(streak_freeze_count, 0) INTO current_diamonds, current_freezes
    FROM public.profiles
    WHERE id = uid
    FOR UPDATE;

    IF current_freezes >= 2 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Maximum streak freezes already equipped (2/2)');
    END IF;

    IF current_diamonds < cost THEN
        RETURN jsonb_build_object('success', false, 'error', 'Insufficient gems');
    END IF;

    UPDATE public.profiles
    SET diamonds = diamonds - cost,
        streak_freeze_count = current_freezes + 1,
        updated_at = NOW()
    WHERE id = uid;

    RETURN jsonb_build_object(
        'success', true,
        'diamonds', current_diamonds - cost,
        'streak_freeze_count', current_freezes + 1
    );
END;
$$;

-- ==============================================================================
-- 7. Phase 1 Thesis Alignment: Mastery Gating, Quests & Reward Ledger
-- ==============================================================================

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS level_stars JSONB NOT NULL DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS level_bounties_claimed JSONB NOT NULL DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS claimed_quests JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS completed_npcs JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS completed_storyboards JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS owned_themes JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS equipped_theme TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS equipped_avatar TEXT DEFAULT 'default_male';

CREATE TABLE IF NOT EXISTS public.reward_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reward_key TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (
        source_type IN (
            'quest_progression',
            'quest_daily',
            'quest_milestone',
            'quest_global',
            'npc_encounter',
            'level_bounty'
        )
    ),
    diamonds_awarded INTEGER NOT NULL DEFAULT 0,
    xp_awarded INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, reward_key)
);

CREATE INDEX IF NOT EXISTS idx_reward_transactions_user_id
    ON public.reward_transactions(user_id);

ALTER TABLE public.reward_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own reward transactions" ON public.reward_transactions;
CREATE POLICY "Users can view own reward transactions"
    ON public.reward_transactions
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own reward transactions" ON public.reward_transactions;
CREATE POLICY "Users can insert own reward transactions"
    ON public.reward_transactions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON TABLE public.reward_transactions TO authenticated;



-- 4. Atomically commit a claim and its rewards. Invoker security preserves RLS.
CREATE OR REPLACE FUNCTION public.claim_quest_reward(
    p_reward_key TEXT, p_source_type TEXT, p_xp INTEGER,
    p_diamonds INTEGER, p_today DATE
) RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
    learner public.profiles%ROWTYPE;
    activity JSONB;
    day_stats JSONB;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF p_reward_key IS NULL OR length(p_reward_key) = 0 OR p_today IS NULL
       OR p_xp IS NULL OR p_diamonds IS NULL OR p_xp < 0 OR p_diamonds < 0 THEN
        RAISE EXCEPTION 'Invalid reward';
    END IF;
    IF p_source_type = 'quest_daily' AND p_reward_key NOT LIKE p_today::text || ':%' THEN
        RAISE EXCEPTION 'Daily quest expired';
    END IF;
    SELECT * INTO learner FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
    IF learner.claimed_quests ? p_reward_key THEN
        RAISE EXCEPTION 'Reward already claimed.' USING ERRCODE = '23505';
    END IF;
    INSERT INTO public.reward_transactions(user_id, reward_key, source_type, diamonds_awarded, xp_awarded)
    VALUES (auth.uid(), p_reward_key, p_source_type, p_diamonds, p_xp);
    activity := COALESCE(learner.daily_activity, '{}'::jsonb);
    day_stats := COALESCE(activity -> p_today::text, '{}'::jsonb);
    day_stats := day_stats || jsonb_build_object('xpEarned', COALESCE((day_stats ->> 'xpEarned')::integer, 0) + p_xp);
    activity := jsonb_set(activity, ARRAY[p_today::text], day_stats);
    SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb) INTO activity
    FROM (SELECT key, value FROM jsonb_each(activity) ORDER BY key DESC LIMIT 14) recent;
    UPDATE public.profiles SET
        xp = COALESCE(xp, 0) + p_xp,
        diamonds = COALESCE(diamonds, 0) + p_diamonds,
        claimed_quests = COALESCE(claimed_quests, '[]'::jsonb) || jsonb_build_array(p_reward_key),
        daily_activity = activity,
        updated_at = NOW()
    WHERE id = auth.uid()
    RETURNING * INTO learner;
    RETURN jsonb_build_object('xp', learner.xp, 'diamonds', learner.diamonds,
        'claimed_quests', learner.claimed_quests, 'daily_activity', learner.daily_activity);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_quest_reward(TEXT, TEXT, INTEGER, INTEGER, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_quest_reward(TEXT, TEXT, INTEGER, INTEGER, DATE) TO authenticated;

-- Phase 3: atomic NPC rewards, completion, and assistance counters.
-- Apply after 01_phase1_mastery_quests.sql. Existing quest RPC arguments are unchanged.
CREATE OR REPLACE FUNCTION public.claim_quest_reward(
    p_reward_key TEXT, p_source_type TEXT, p_xp INTEGER,
    p_diamonds INTEGER, p_today DATE
) RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
    learner public.profiles%ROWTYPE;
    activity JSONB;
    day_stats JSONB;
    npc_id TEXT;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF p_reward_key IS NULL OR length(p_reward_key) = 0 OR p_today IS NULL
       OR p_xp IS NULL OR p_diamonds IS NULL OR p_xp < 0 OR p_diamonds < 0 THEN
        RAISE EXCEPTION 'Invalid reward';
    END IF;
    IF p_source_type = 'quest_daily' AND p_reward_key NOT LIKE p_today::text || ':%' THEN
        RAISE EXCEPTION 'Daily quest expired';
    END IF;
    SELECT * INTO learner FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
    IF learner.claimed_quests ? p_reward_key THEN
        RAISE EXCEPTION 'Reward already claimed.' USING ERRCODE = '23505';
    END IF;
    IF p_source_type = 'npc_encounter' THEN
        npc_id := substring(p_reward_key FROM 5);
        IF p_reward_key <> 'npc:' || npc_id OR npc_id NOT IN (
            'npc_storage_assistant', 'npc_shelving_nurse', 'npc_counter_pharmacist', 'npc_booth_patient'
        ) THEN RAISE EXCEPTION 'Unknown NPC encounter'; END IF;
        IF COALESCE(learner.completed_npcs, '[]'::jsonb) ? npc_id THEN
            RAISE EXCEPTION 'Reward already claimed.' USING ERRCODE = '23505';
        END IF;
    END IF;
    INSERT INTO public.reward_transactions(user_id, reward_key, source_type, diamonds_awarded, xp_awarded)
    VALUES (auth.uid(), p_reward_key, p_source_type, p_diamonds, p_xp);
    activity := COALESCE(learner.daily_activity, '{}'::jsonb);
    day_stats := COALESCE(activity -> p_today::text, '{}'::jsonb);
    day_stats := day_stats || jsonb_build_object('xpEarned', COALESCE((day_stats ->> 'xpEarned')::integer, 0) + p_xp);
    IF npc_id IS NOT NULL THEN
        day_stats := day_stats || jsonb_build_object('npcsAssisted', COALESCE((day_stats ->> 'npcsAssisted')::integer, 0) + 1);
    END IF;
    activity := jsonb_set(activity, ARRAY[p_today::text], day_stats);
    SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb) INTO activity
    FROM (SELECT key, value FROM jsonb_each(activity) ORDER BY key DESC LIMIT 14) recent;
    UPDATE public.profiles SET
        xp = COALESCE(xp, 0) + p_xp,
        diamonds = COALESCE(diamonds, 0) + p_diamonds,
        claimed_quests = COALESCE(claimed_quests, '[]'::jsonb) || jsonb_build_array(p_reward_key),
        daily_activity = activity,
        completed_npcs = CASE WHEN npc_id IS NULL THEN completed_npcs
            ELSE COALESCE(completed_npcs, '[]'::jsonb) || jsonb_build_array(npc_id) END,
        updated_at = NOW()
    WHERE id = auth.uid()
    RETURNING * INTO learner;
    RETURN jsonb_build_object('xp', learner.xp, 'diamonds', learner.diamonds,
        'claimed_quests', learner.claimed_quests, 'daily_activity', learner.daily_activity,
        'completed_npcs', learner.completed_npcs);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_quest_reward(TEXT, TEXT, INTEGER, INTEGER, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_quest_reward(TEXT, TEXT, INTEGER, INTEGER, DATE) TO authenticated;

-- Phase 4: profile cosmetics and longitudinal performance telemetry.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS owned_avatars JSONB NOT NULL DEFAULT '["default_male","default_female"]'::jsonb,
ADD COLUMN IF NOT EXISTS owned_emblems JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS equipped_emblem TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS performance_stats JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.purchase_cosmetic_item(p_category TEXT, p_item_id TEXT, p_cost INTEGER)
RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
    learner public.profiles%ROWTYPE;
    inventory JSONB;
    catalog_cost INTEGER;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF p_category IS NULL OR p_category NOT IN ('avatar', 'emblem') OR p_item_id IS NULL
       OR length(trim(p_item_id)) = 0 OR p_cost IS NULL OR p_cost < 0 THEN
        RAISE EXCEPTION 'Invalid cosmetic purchase';
    END IF;
    -- Mirror the canonical catalog; never trust a client-supplied discounted price.
    catalog_cost := CASE p_category || ':' || p_item_id
        WHEN 'avatar:default_male' THEN 0 WHEN 'avatar:default_female' THEN 0
        WHEN 'avatar:avatar_rx_coat' THEN 150 WHEN 'avatar:avatar_mortar' THEN 250
        WHEN 'avatar:avatar_stethoscope' THEN 300 WHEN 'avatar:avatar_shield' THEN 450
        WHEN 'avatar:avatar_platinum_rx' THEN 650
        WHEN 'emblem:emblem_tallman' THEN 100 WHEN 'emblem:emblem_acoustic' THEN 200
        WHEN 'emblem:emblem_dispense' THEN 350 WHEN 'emblem:emblem_caduceus' THEN 400
        WHEN 'emblem:emblem_platinum_crown' THEN 600 ELSE NULL END;
    IF catalog_cost IS NULL OR catalog_cost <> p_cost THEN RAISE EXCEPTION 'Invalid cosmetic price or item'; END IF;
    SELECT * INTO learner FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
    inventory := CASE WHEN p_category = 'avatar' THEN learner.owned_avatars ELSE learner.owned_emblems END;
    IF inventory ? p_item_id THEN RAISE EXCEPTION 'Cosmetic already owned'; END IF;
    IF COALESCE(learner.diamonds, 0) < p_cost THEN RAISE EXCEPTION 'Insufficient diamonds'; END IF;
    UPDATE public.profiles SET
        diamonds = COALESCE(diamonds, 0) - p_cost,
        owned_avatars = CASE WHEN p_category = 'avatar' THEN COALESCE(owned_avatars, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_avatars END,
        equipped_avatar = CASE WHEN p_category = 'avatar' THEN p_item_id ELSE equipped_avatar END,
        owned_emblems = CASE WHEN p_category = 'emblem' THEN COALESCE(owned_emblems, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_emblems END,
        equipped_emblem = CASE WHEN p_category = 'emblem' THEN p_item_id ELSE equipped_emblem END,
        updated_at = NOW()
    WHERE id = auth.uid() RETURNING * INTO learner;
    RETURN jsonb_build_object('diamonds', learner.diamonds, 'owned_avatars', learner.owned_avatars,
        'equipped_avatar', learner.equipped_avatar, 'owned_emblems', learner.owned_emblems, 'equipped_emblem', learner.equipped_emblem);
END;
$$;
REVOKE ALL ON FUNCTION public.purchase_cosmetic_item(TEXT, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_cosmetic_item(TEXT, TEXT, INTEGER) TO authenticated;

-- Phase 4.5 (Adviser Revision): Pilly first-time onboarding & lightweight zone narrative state.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS seen_narrative_beats JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Phase 4.6 (UX Polish & Contextual Guidance): per-page and per-challenge-mode seen_guides map.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS seen_guides JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Phase 4.15: XP-gated costumes, frames, and atomic purchases.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS owned_pilly_costumes JSONB NOT NULL DEFAULT '["costume_intern"]'::jsonb,
ADD COLUMN IF NOT EXISTS equipped_pilly_costume TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS owned_borders JSONB NOT NULL DEFAULT '["border_none"]'::jsonb,
ADD COLUMN IF NOT EXISTS equipped_border TEXT DEFAULT NULL;

CREATE OR REPLACE FUNCTION public.purchase_cosmetic_item(p_category TEXT, p_item_id TEXT, p_cost INTEGER)
RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
    learner public.profiles%ROWTYPE;
    inventory JSONB;
    catalog_cost INTEGER;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF p_category IS NULL OR p_category NOT IN ('avatar', 'emblem', 'pilly_costume', 'border') OR p_item_id IS NULL
       OR length(trim(p_item_id)) = 0 OR p_cost IS NULL OR p_cost < 0 THEN
        RAISE EXCEPTION 'Invalid cosmetic purchase';
    END IF;
    IF p_item_id IN ('costume_platinum', 'border_emerald_pulse', 'border_platinum_shimmer', 'border_clinical_halo') THEN
        RAISE EXCEPTION 'Milestone exclusive item cannot be purchased';
    END IF;
    -- Mirror the canonical catalog; never trust a client-supplied discounted price.
    catalog_cost := CASE p_category || ':' || p_item_id
        WHEN 'avatar:default_male' THEN 0 WHEN 'avatar:default_female' THEN 0
        WHEN 'avatar:avatar_rx_coat' THEN 150 WHEN 'avatar:avatar_mortar' THEN 250
        WHEN 'avatar:avatar_stethoscope' THEN 300 WHEN 'avatar:avatar_shield' THEN 450
        WHEN 'avatar:avatar_platinum_rx' THEN 650
        WHEN 'emblem:emblem_tallman' THEN 100 WHEN 'emblem:emblem_acoustic' THEN 200
        WHEN 'emblem:emblem_dispense' THEN 350 WHEN 'emblem:emblem_caduceus' THEN 400
        WHEN 'emblem:emblem_platinum_crown' THEN 600
        WHEN 'pilly_costume:costume_doctor' THEN 300 WHEN 'pilly_costume:costume_apothecary' THEN 550
        WHEN 'border:border_apothecary_gold' THEN 280 ELSE NULL END;
    IF catalog_cost IS NULL OR catalog_cost <> p_cost THEN RAISE EXCEPTION 'Invalid cosmetic price or item'; END IF;
    SELECT * INTO learner FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
    IF (p_item_id IN ('costume_doctor', 'border_apothecary_gold') AND COALESCE(learner.xp, 0) < 300)
       OR (p_item_id = 'costume_apothecary' AND COALESCE(learner.xp, 0) < 1125) THEN
        RAISE EXCEPTION 'Required player level not reached';
    END IF;
    inventory := CASE p_category WHEN 'avatar' THEN learner.owned_avatars WHEN 'emblem' THEN learner.owned_emblems
        WHEN 'pilly_costume' THEN learner.owned_pilly_costumes ELSE learner.owned_borders END;
    IF inventory ? p_item_id THEN RAISE EXCEPTION 'Cosmetic already owned'; END IF;
    IF COALESCE(learner.diamonds, 0) < p_cost THEN RAISE EXCEPTION 'Insufficient diamonds'; END IF;
    UPDATE public.profiles SET
        diamonds = COALESCE(diamonds, 0) - p_cost,
        owned_avatars = CASE WHEN p_category = 'avatar' THEN COALESCE(owned_avatars, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_avatars END,
        equipped_avatar = CASE WHEN p_category = 'avatar' THEN p_item_id ELSE equipped_avatar END,
        owned_emblems = CASE WHEN p_category = 'emblem' THEN COALESCE(owned_emblems, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_emblems END,
        equipped_emblem = CASE WHEN p_category = 'emblem' THEN p_item_id ELSE equipped_emblem END,
        owned_pilly_costumes = CASE WHEN p_category = 'pilly_costume' THEN COALESCE(owned_pilly_costumes, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_pilly_costumes END,
        equipped_pilly_costume = CASE WHEN p_category = 'pilly_costume' THEN p_item_id ELSE equipped_pilly_costume END,
        owned_borders = CASE WHEN p_category = 'border' THEN COALESCE(owned_borders, '[]'::jsonb) || jsonb_build_array(p_item_id) ELSE owned_borders END,
        equipped_border = CASE WHEN p_category = 'border' THEN p_item_id ELSE equipped_border END,
        updated_at = NOW()
    WHERE id = auth.uid() RETURNING * INTO learner;
    RETURN jsonb_build_object('diamonds', learner.diamonds, 'owned_avatars', learner.owned_avatars,
        'equipped_avatar', learner.equipped_avatar, 'owned_emblems', learner.owned_emblems, 'equipped_emblem', learner.equipped_emblem,
        'owned_pilly_costumes', learner.owned_pilly_costumes, 'equipped_pilly_costume', learner.equipped_pilly_costume,
        'owned_borders', learner.owned_borders, 'equipped_border', learner.equipped_border);
END;
$$;
REVOKE ALL ON FUNCTION public.purchase_cosmetic_item(TEXT, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_cosmetic_item(TEXT, TEXT, INTEGER) TO authenticated;
