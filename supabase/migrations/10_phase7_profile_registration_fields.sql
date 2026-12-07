-- Phase 7 (Phase 2 Registration & Shop Unlock Fields):
-- Apply manually in Supabase SQL Editor. Never replay src/data/supabase_schema.sql on an established database.

BEGIN;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS first_name TEXT NULL,
ADD COLUMN IF NOT EXISTS last_name TEXT NULL,
ADD COLUMN IF NOT EXISTS birthday DATE NULL,
ADD COLUMN IF NOT EXISTS earned_diamonds INTEGER NOT NULL DEFAULT 0;

-- Backfill earned_diamonds from claimed stage bounties and reward ledger for existing accounts.
UPDATE public.profiles p
SET earned_diamonds = GREATEST(
    COALESCE(p.earned_diamonds, 0),
    COALESCE((
        SELECT SUM(CASE WHEN t.val ~ '^\d+$' THEN t.val::integer ELSE 0 END)
        FROM jsonb_each_text(COALESCE(p.level_bounties_claimed, '{}'::jsonb)) AS t(k, val)
    ), 0)
    + COALESCE((
        SELECT SUM(GREATEST(0, COALESCE(rt.diamonds_awarded, 0)))
        FROM public.reward_transactions rt
        WHERE rt.user_id = p.id
    ), 0)
);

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
    v_first_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'first_name', '')), '');
    v_last_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'last_name', '')), '');
    v_raw_birthday := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'birthday', '')), '');

    IF v_raw_birthday ~ '^\d{4}-\d{2}-\d{2}$' THEN
        BEGIN
            v_birthday := v_raw_birthday::date;
        EXCEPTION WHEN OTHERS THEN
            v_birthday := NULL;
        END;
    END IF;

    v_username := COALESCE(
        NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'username', '')), ''),
        NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
        'learner'
    );

    v_display_name := NULLIF(trim(concat_ws(' ', v_first_name, v_last_name)), '');
    IF v_display_name IS NULL THEN
        v_display_name := COALESCE(
            NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'display_name', '')), ''),
            NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
            NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'name', '')), ''),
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
        NEW.id,
        NEW.email,
        v_username,
        v_display_name,
        v_first_name,
        v_last_name,
        v_birthday,
        COALESCE(NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'avatar', '')), ''), 'default_male')
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

COMMIT;
