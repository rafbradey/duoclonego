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
