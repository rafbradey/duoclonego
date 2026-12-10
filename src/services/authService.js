import { supabase, isSupabaseConfigured } from "./supabaseClient.js";
import { findDemoAccountByEmail, listAccounts, requestPasswordReset } from "./accountService.js";
import { setAdminZonePreviewEnabled } from "./adminPreviewService.js";
import { getLocalTodayDate } from "./streakService.js";
import { validatePasswordChange } from "./profileValidation.js";

const failed = error => ({ user: null, session: null, error: error instanceof Error ? error : new Error(error?.message || "Could not sign in. Please try again.") });
const paused = () => failed(new Error("This account has been deactivated by an Admin. Contact an administrator to reactivate it."));
async function acceptLive(data, error) {
    if (error) return failed(error);
    if (!data?.user || !data?.session) return failed(new Error("Check your email to confirm your account before signing in."));
    const { data: profile, error: profileError } = await supabase.from("profiles").select("is_active").eq("id", data.user.id).maybeSingle();
    if (profileError || !profile) { await supabase.auth.signOut(); return failed(profileError || new Error("Your account profile is not ready. Please contact your instructor.")); }
    if (profile.is_active === false) { await supabase.auth.signOut(); return paused(); }
    return { user: data.user, session: data.session, error: null };
}
async function acceptDemo(account) {
    setAdminZonePreviewEnabled(false);
    const service = await import("./userService.js");
    service.activateDemoAccount(account);
    const user = {
        id: account.id,
        email: account.email,
        user_metadata: {
            username: account.username,
            display_name: account.display_name,
            first_name: account.first_name ?? null,
            last_name: account.last_name ?? null,
            birthday: account.birthday ?? null,
            avatar: "default_male"
        }
    };
    return { user, session: { user }, error: null };
}
export async function signIn({ email, password }) {
    const cleanEmail = (email || "").trim().toLowerCase();
    try {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
            return await acceptLive(data, error);
        }
        const matching = findDemoAccountByEmail(cleanEmail);
        if (matching?.is_active === false) return paused();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return failed(new Error("Enter a valid email address."));
        const account = matching || { id: `demo_${globalThis.crypto?.randomUUID?.() || Date.now()}`, email: cleanEmail, username: cleanEmail.split("@")[0], display_name: cleanEmail.split("@")[0], role: "student", is_active: true };
        const result = await acceptDemo(account);
        await listAccounts(await (await import("./userService.js")).getCurrentUser());
        return result;
    } catch (error) { return failed(error); }
}
const confirmRedirectUrl = () => typeof window !== "undefined" ? `${window.location.origin}/auth/confirm` : undefined;
function parseOptionalBirthday(rawBirthday) {
    if (typeof rawBirthday !== "string" || !rawBirthday.trim()) return { value: null, valid: true };
    const clean = rawBirthday.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return { value: null, valid: false };
    const [y, m, d] = clean.split("-").map(Number);
    const utcCheck = new Date(Date.UTC(y, m - 1, d));
    const isRealDate = utcCheck.getUTCFullYear() === y && utcCheck.getUTCMonth() === m - 1 && utcCheck.getUTCDate() === d;
    if (!isRealDate || clean > getLocalTodayDate()) return { value: null, valid: false };
    return { value: clean, valid: true };
}
export async function signUp({ email, password, username, firstName, lastName, birthday, displayName }) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanUsername = (username || cleanEmail.split("@")[0] || "learner").trim().toLowerCase();
    const cleanFirstName = typeof firstName === "string" && firstName.trim() ? firstName.trim() : null;
    const cleanLastName = typeof lastName === "string" && lastName.trim() ? lastName.trim() : null;
    const parsedBirthday = parseOptionalBirthday(birthday);
    if (!parsedBirthday.valid) return failed(new Error("Please enter a valid birthday."));
    const cleanBirthday = parsedBirthday.value;
    const combinedName = [cleanFirstName, cleanLastName].filter(Boolean).join(" ").trim();
    const cleanName = (combinedName || displayName || username || cleanEmail.split("@")[0] || "Learner").trim();
    const metaPayload = {
        username: cleanUsername,
        display_name: cleanName,
        first_name: cleanFirstName,
        last_name: cleanLastName,
        birthday: cleanBirthday,
        avatar: "default_male"
    };
    try {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase.auth.signUp({
                email: cleanEmail,
                password,
                options: {
                    emailRedirectTo: confirmRedirectUrl(),
                    data: metaPayload
                }
            });
            if (error) return failed(error);
            if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
                return failed(new Error("This email is already registered. Please sign in or continue with Google."));
            }
            if (data?.user && !data?.session) {
                return { user: data.user, session: null, needsConfirmation: true, error: null };
            }
            return await acceptLive(data, error);
        }
        if (findDemoAccountByEmail(cleanEmail)) return failed(new Error("This email already has an account. Please sign in."));
        const result = await signIn({ email: cleanEmail, password });
        if (result.error) return result;
        const service = await import("./userService.js");
        service.setUserProfileCache({
            username: cleanUsername,
            display_name: cleanName,
            first_name: cleanFirstName,
            last_name: cleanLastName,
            birthday: cleanBirthday
        });
        await listAccounts(await service.getCurrentUser());
        return { ...result, user: { ...result.user, user_metadata: { ...result.user.user_metadata, ...metaPayload } } };
    } catch (error) { return failed(error); }
}
export async function signInWithGoogle({ redirectPath = "/learn" } = {}) {
    if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: new Error("Google sign-in requires live Supabase configuration. Use Email & Password in Demo Mode.") };
    }
    try {
        const safeNext = typeof redirectPath === "string" && redirectPath.startsWith("/") && !redirectPath.startsWith("//")
            ? redirectPath
            : "/learn";
        if (typeof window !== "undefined") {
            try {
                window.sessionStorage?.setItem(
                    "lasa_oauth_pending",
                    JSON.stringify({ provider: "google", next: safeNext, ts: Date.now() })
                );
            } catch {
                // Ignore storage restrictions
            }
        }
        const redirectTo = typeof window !== "undefined"
            ? `${window.location.origin}/auth/confirm?provider=google&next=${encodeURIComponent(safeNext)}`
            : undefined;
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo }
        });
        return error ? { ok: false, error } : { ok: true, error: null };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error : new Error(error?.message || "Could not start Google sign-in.") };
    }
}
export async function resendConfirmationEmail(email) {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: "Enter a valid email address." };
    if (!isSupabaseConfigured || !supabase) {
        return { ok: true, demo: true, error: null, message: "Demo Mode: email confirmation is not required — you can sign in right away." };
    }
    try {
        const { error } = await supabase.auth.resend({
            type: "signup",
            email: cleanEmail,
            options: { emailRedirectTo: confirmRedirectUrl() }
        });
        return error ? { ok: false, error: error.message } : { ok: true, error: null, message: `Confirmation link resent to ${cleanEmail}.` };
    } catch (error) { return { ok: false, error: error.message }; }
}
export function hasPasswordProvider(authUser) {
    if (!authUser) return true;
    const providers = Array.isArray(authUser?.app_metadata?.providers)
        ? authUser.app_metadata.providers
        : [];
    const identityProviders = Array.isArray(authUser?.identities)
        ? authUser.identities.map((id) => id?.provider).filter(Boolean)
        : [];
    const all = [...providers, ...identityProviders];
    if (all.length === 0) return true;
    return all.includes("email");
}
export async function sendPasswordResetEmail(email) {
    const cleanEmail = (email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: "Enter a valid email address." };
    if (!isSupabaseConfigured || !supabase) {
        const account = findDemoAccountByEmail(cleanEmail);
        return account ? requestPasswordReset(cleanEmail) : { ok: true, demo: true, error: null, message: "Demo Mode: no email is sent; known accounts record a reset request locally." };
    }
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
            redirectTo: typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined
        });
        return error ? { ok: false, error: error.message } : { ok: true, error: null };
    } catch (error) { return { ok: false, error: error.message }; }
}
export async function changePassword({ email, currentPassword = "", newPassword = "", confirmPassword = "", requireCurrentPassword = true }) {
    const check = validatePasswordChange({ currentPassword, newPassword, confirmPassword, requireCurrentPassword });
    if (!check.valid) {
        return { ok: false, errors: check.errors, error: Object.values(check.errors)[0] };
    }
    if (!isSupabaseConfigured || !supabase) {
        return { ok: true, demo: true, error: null, message: "Password updated locally (Demo Mode)." };
    }
    try {
        if (requireCurrentPassword) {
            const cleanEmail = (email || "").trim().toLowerCase();
            if (!cleanEmail) return { ok: false, error: "Account email unavailable. Please sign in again." };
            const { error: verifyError } = await supabase.auth.signInWithPassword({
                email: cleanEmail,
                password: currentPassword
            });
            if (verifyError) {
                return {
                    ok: false,
                    errors: { currentPassword: "Current password is incorrect." },
                    error: "Current password is incorrect."
                };
            }
        }
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) {
            return { ok: false, error: updateError.message || "Could not update your password." };
        }
        return { ok: true, error: null, message: "Your password has been updated." };
    } catch (error) {
        return { ok: false, error: error?.message || "Could not update your password." };
    }
}
export async function completePasswordRecovery({ newPassword = "", confirmPassword = "" }) {
    const check = validatePasswordChange({
        newPassword,
        confirmPassword,
        requireCurrentPassword: false
    });
    if (!check.valid) {
        return { ok: false, errors: check.errors, error: Object.values(check.errors)[0] };
    }
    if (!isSupabaseConfigured || !supabase) {
        return { ok: true, demo: true, error: null, message: "Password reset completed locally (Demo Mode)." };
    }
    try {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) return { ok: false, error: error.message || "Could not save your new password." };
        return { ok: true, error: null, message: "Your password has been reset. You're ready to continue." };
    } catch (error) {
        return { ok: false, error: error?.message || "Could not save your new password." };
    }
}
export async function signOut() {
    setAdminZonePreviewEnabled(false);
    if (!isSupabaseConfigured || !supabase) { (await import("./userService.js")).activateDemoAccount(null); return { error: null }; }
    try { return await supabase.auth.signOut(); } catch (error) { return { error }; }
}
export async function getCurrentSession() {
    if (!isSupabaseConfigured || !supabase) return null;
    try { const { data, error } = await supabase.auth.getSession(); return error ? null : data.session; } catch { return null; }
}
export async function getCurrentAuthUser() {
    if (!isSupabaseConfigured || !supabase) return null;
    try { const { data, error } = await supabase.auth.getUser(); return error ? null : data.user; } catch { return null; }
}
export function onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) return { unsubscribe() {} };
    return supabase.auth.onAuthStateChange((event, session) => { callback?.(event, session); }).data.subscription;
}