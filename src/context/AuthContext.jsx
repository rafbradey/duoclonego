/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured, IS_DEMO_MODE } from "../services/supabaseClient.js";
import { getCurrentUser, setUserProfileCache } from "../services/userService.js";
import { findDemoAccountByEmail } from "../services/accountService.js";
import { setAdminZonePreviewEnabled } from "../services/adminPreviewService.js";
import { signIn as apiSignIn, signUp as apiSignUp, signOut as apiSignOut } from "../services/authService.js";
import { resetInitialAppPreload } from "../services/assetPreloadService.js";
import { AUTH_STATUS } from "./authConstants.js";
export { AUTH_STATUS };
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [status, setStatus] = useState(AUTH_STATUS.INITIALIZING);
    const [authUser, setAuthUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
    useEffect(() => {
        let mounted = true, generation = 0;
        const refresh = async session => {
            const token = ++generation;
            try {
                let next = await getCurrentUser();
                if (isSupabaseConfigured) {
                    if (!session?.user) { if (mounted && token === generation) { setAuthUser(null); setProfile(null); setStatus(AUTH_STATUS.UNAUTHENTICATED); } return; }
                    let { data, error } = await supabase
                        .from("profiles")
                        .select("id, role, is_active, display_name, username, email, first_name, last_name, birthday")
                        .eq("id", session.user.id)
                        .maybeSingle();
                    if (error && (["42703", "PGRST204"].includes(error.code) || /column|schema cache/i.test(error.message || ""))) {
                        const fallback = await supabase
                            .from("profiles")
                            .select("id, role, is_active, display_name, username, email")
                            .eq("id", session.user.id)
                            .maybeSingle();
                        data = fallback.data;
                        error = fallback.error;
                    }
                    if (error || !data) throw error || new Error("Account profile unavailable.");
                    if (!mounted || token !== generation) return;
                    const meta = session.user.user_metadata || {};
                    next = setUserProfileCache({
                        ...data,
                        first_name: data.first_name ?? meta.first_name ?? null,
                        last_name: data.last_name ?? meta.last_name ?? null,
                        birthday: data.birthday ?? meta.birthday ?? null
                    });
                } else {
                    const account = findDemoAccountByEmail(next?.email);
                    if (account && (next.role !== account.role || next.is_active !== account.is_active)) next = setUserProfileCache({ role: account.role, is_active: account.is_active });
                }
                if (mounted && token === generation) { setAuthUser(session?.user || (IS_DEMO_MODE ? { id: next.id, email: next.email } : null)); setProfile(next); setStatus(AUTH_STATUS.AUTHENTICATED); }
            } catch {
                if (mounted && token === generation) { setAuthUser(null); setProfile(null); setStatus(AUTH_STATUS.UNAUTHENTICATED); }
            }
        };
        const discover = async () => {
            try { const result = isSupabaseConfigured ? await supabase.auth.getSession() : null; await refresh(result?.data?.session); }
            catch { if (mounted) { setProfile(null); setStatus(AUTH_STATUS.UNAUTHENTICATED); } }
        };
        discover();
        let timer;
        const subscription = isSupabaseConfigured ? supabase.auth.onAuthStateChange((event, session) => {
            if (event === "PASSWORD_RECOVERY" && mounted) setIsPasswordRecovery(true);
            if (event === "SIGNED_OUT" && mounted) setIsPasswordRecovery(false);
            if (!session?.user) setAdminZonePreviewEnabled(false);
            clearTimeout(timer);
            timer = setTimeout(() => refresh(session), 0);
        }).data.subscription : null;
        const userUpdated = event => { if (mounted) setProfile(event.detail?.user || null); };
        const directoryUpdated = () => discover();
        const storageUpdated = event => { if (event.key === "lasa_quest_admin_accounts_v1") discover(); };
        window.addEventListener("duoclongo:user-updated", userUpdated);
        window.addEventListener("duoclongo:accounts-updated", directoryUpdated);
        window.addEventListener("storage", storageUpdated);
        window.addEventListener("focus", directoryUpdated);
        return () => { mounted = false; generation++; clearTimeout(timer); subscription?.unsubscribe(); window.removeEventListener("duoclongo:user-updated", userUpdated); window.removeEventListener("duoclongo:accounts-updated", directoryUpdated); window.removeEventListener("storage", storageUpdated); window.removeEventListener("focus", directoryUpdated); };
    }, []);
    const authenticate = async (api, params) => {
        const result = await api(params);
        if (result.error) throw result.error;
        if (!result.needsConfirmation) resetInitialAppPreload();
        if (IS_DEMO_MODE) { setAuthUser(result.user); setProfile(await getCurrentUser()); setStatus(AUTH_STATUS.AUTHENTICATED); }
        return result;
    };
    const signOut = async () => {
        setAdminZonePreviewEnabled(false);
        resetInitialAppPreload();
        const result = await apiSignOut();
        if (result.error) throw result.error;
        setAuthUser(null); setProfile(IS_DEMO_MODE ? await getCurrentUser() : null);
        setStatus(IS_DEMO_MODE ? AUTH_STATUS.AUTHENTICATED : AUTH_STATUS.UNAUTHENTICATED);
    };
    const value = { status, isLoading: status === AUTH_STATUS.INITIALIZING, isAuthenticated: status === AUTH_STATUS.AUTHENTICATED, isDeactivated: Boolean(profile && profile.is_active === false), isDemoMode: IS_DEMO_MODE, isPasswordRecovery, clearPasswordRecovery: () => setIsPasswordRecovery(false), authUser, profile, user: profile, signIn: params => authenticate(apiSignIn, params), signUp: params => authenticate(apiSignUp, params), signOut };
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within an AuthProvider");
    return context;
}
