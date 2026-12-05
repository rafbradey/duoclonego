-- Phase 6: Allow all 12 NPC checkpoint IDs (_a, _b, _c) as well as legacy base NPC IDs
-- in public.claim_quest_reward so production NPC checkpoint completions credit diamonds atomically.
-- Safe to apply on top of 02_phase3_npc_completion.sql.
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
    day_key TEXT := to_char(p_today, 'YYYY-MM-DD');
    npc_id TEXT := NULL;
    base_npc_id TEXT := NULL;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF p_reward_key IS NULL OR btrim(p_reward_key) = '' THEN RAISE EXCEPTION 'Missing reward key'; END IF;
    IF p_xp < 0 OR p_diamonds < 0 OR p_xp > 500 OR p_diamonds > 500 THEN RAISE EXCEPTION 'Invalid reward amount'; END IF;
    IF p_source_type = 'quest_daily' AND left(p_reward_key, 11) <> day_key || ':' THEN
        RAISE EXCEPTION 'Daily quest key must match current date';
    END IF;
    SELECT * INTO learner FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
    IF learner.claimed_quests ? p_reward_key THEN
        RAISE EXCEPTION 'Reward already claimed.' USING ERRCODE = '23505';
    END IF;
    IF p_source_type = 'npc_encounter' THEN
        npc_id := substring(p_reward_key FROM 5);
        base_npc_id := regexp_replace(npc_id, '_[abc]$', '');
        IF p_reward_key <> 'npc:' || npc_id OR base_npc_id NOT IN (
            'npc_storage_assistant', 'npc_shelving_nurse', 'npc_counter_pharmacist', 'npc_booth_patient'
        ) THEN RAISE EXCEPTION 'Unknown NPC encounter'; END IF;
        IF COALESCE(learner.completed_npcs, '[]'::jsonb) ? npc_id THEN
            RAISE EXCEPTION 'Reward already claimed.' USING ERRCODE = '23505';
        END IF;
    END IF;
    INSERT INTO public.reward_transactions(user_id, reward_key, source_type, diamonds_awarded, xp_awarded)
    VALUES (auth.uid(), p_reward_key, p_source_type, p_diamonds, p_xp);
    activity := COALESCE(learner.daily_activity, '{}'::jsonb);
    IF p_xp > 0 OR npc_id IS NOT NULL THEN
        day_stats := COALESCE(activity -> day_key, jsonb_build_object('lessonsCompleted', 0, 'practiceSessions', 0, 'xpEarned', 0, 'npcsAssisted', 0));
        activity := jsonb_set(activity, ARRAY[day_key], day_stats || jsonb_build_object(
            'xpEarned', COALESCE((day_stats ->> 'xpEarned')::INTEGER, 0) + p_xp,
            'npcsAssisted', COALESCE((day_stats ->> 'npcsAssisted')::INTEGER, 0) + CASE WHEN npc_id IS NULL THEN 0 ELSE 1 END
        ), true);
    END IF;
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
