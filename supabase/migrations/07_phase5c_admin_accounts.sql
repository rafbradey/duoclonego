-- Phase 5C: apply through the trusted Supabase SQL editor / migration runner.
BEGIN;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active = true); $$;

-- Query the old role/status outside RLS to avoid recursive policies on profiles.
CREATE OR REPLACE FUNCTION public.profile_access_unchanged(p_role TEXT, p_is_active BOOLEAN) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = p_role AND is_active = p_is_active); $$;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.profile_access_unchanged(TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(), public.profile_access_unchanged(TEXT, BOOLEAN) TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM anon;
-- Remove legacy permissive policies as they would otherwise OR with the new rules.
DO $$ DECLARE p RECORD; BEGIN
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' LOOP
        EXECUTE format('DROP POLICY %I ON public.profiles', p.policyname);
    END LOOP;
END $$;
CREATE POLICY "Users or admins can view profiles" ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users can update own active profile" ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id AND is_active = true)
WITH CHECK (auth.uid() = id AND public.profile_access_unchanged(role, is_active));
CREATE POLICY "Users can create own student profile" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id AND role = 'student' AND is_active = true);
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_account(
    p_target_id UUID, p_display_name TEXT, p_username TEXT, p_role TEXT, p_is_active BOOLEAN
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE target public.profiles%ROWTYPE; BEGIN
    -- Serialize role/status changes so concurrent demotions cannot remove both final admins.
    PERFORM pg_advisory_xact_lock(hashtext('lasa_quest_admin_accounts'));
    IF NOT public.is_admin() THEN RAISE EXCEPTION 'Educator access required'; END IF;
    IF p_role IS NULL OR p_role NOT IN ('student', 'admin') OR p_is_active IS NULL
       OR p_display_name IS NULL OR length(trim(p_display_name)) NOT BETWEEN 2 AND 60
       OR p_username IS NULL OR trim(p_username) !~* '^[a-z0-9._-]{3,32}$' THEN
        RAISE EXCEPTION 'Enter a valid name, username, role and account status.';
    END IF;
    SELECT * INTO target FROM public.profiles WHERE id = p_target_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Account not found.'; END IF;
    IF p_target_id = auth.uid() AND NOT p_is_active THEN
        RAISE EXCEPTION 'You cannot deactivate your own active account.';
    END IF;
    IF target.role = 'admin' AND target.is_active AND (p_role <> 'admin' OR NOT p_is_active)
       AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id <> p_target_id AND role = 'admin' AND is_active) THEN
        RAISE EXCEPTION 'Keep at least one active Educator account so you aren''t locked out.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE id <> p_target_id AND lower(username) = lower(trim(p_username))) THEN
        RAISE EXCEPTION 'An account already uses this username.';
    END IF;
    UPDATE public.profiles SET display_name = trim(p_display_name), username = lower(trim(p_username)),
        role = p_role, is_active = p_is_active, updated_at = NOW()
    WHERE id = p_target_id RETURNING * INTO target;
    RETURN to_jsonb(target);
END $$;
REVOKE ALL ON FUNCTION public.admin_update_account(UUID, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_account(UUID, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;
COMMIT;
