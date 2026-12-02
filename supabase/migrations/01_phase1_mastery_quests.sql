-- ==============================================================================
-- LASA-Quest Migration 01: Phase 1 Mastery Gating, Quests & Reward Ledger
-- ==============================================================================
-- Safe, idempotent migration for Supabase PostgreSQL.
-- Run this in your Supabase SQL Editor before testing Phase 1 in Cloud Mode.
-- ==============================================================================

-- 1. Extend public.profiles with Phase 1 progression, quest, role, and customization fields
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

-- 2. Create reward_transactions ledger to prevent duplicate one-time reward claims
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

-- 3. Row Level Security (RLS) for reward_transactions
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
