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
