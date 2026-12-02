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
