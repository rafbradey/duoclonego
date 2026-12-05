import { supabase, isSupabaseConfigured } from "./supabaseClient.js";

const KEY = "lasa_quest_admin_accounts_v1";
const live = () => Boolean(isSupabaseConfigured && supabase);
let memory = null;
const clean = value => typeof value === "string" ? value.trim() : "";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const seeds = () => [
    ["reyes", "Dr. M. Reyes", "mreyes_pharmd", "m.reyes@lasa-demo.edu", "admin", true],
    ["clara", "Clara Santos", "csantos_rx", "clara.santos@lasa-demo.edu", "student", true],
    ["paolo", "Paolo Mendoza", "pmendoza_rx", "paolo.mendoza@lasa-demo.edu", "student", true],
    ["bianca", "Bianca Cruz", "bcruz_rx", "bianca.cruz@lasa-demo.edu", "student", false]
].map(([id, display_name, username, email, role, is_active]) => ({ id: `acct_demo_${id}`, display_name, username, email, role, is_active, xp: 0, created_at: "2026-01-01T00:00:00.000Z", lastResetRequestedAt: null }));
function read() {
    if (typeof window === "undefined") return structuredClone(memory || seeds());
    const raw = window.localStorage.getItem(KEY);
    const accounts = raw ? JSON.parse(raw) : seeds();
    if (!Array.isArray(accounts)) throw Error("The demo account directory could not be read. Restore the demo roster to continue.");
    return accounts;
}
function write(accounts, notify = true) {
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(accounts));
    memory = structuredClone(accounts);
    if (notify && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("duoclongo:accounts-updated"));
}
export function validateAccountDraft(draft = {}, { existingAccounts = [], editingId = null } = {}) {
    const errors = {}, displayName = clean(draft.displayName), username = clean(draft.username), email = clean(draft.email);
    if (displayName.length < 2 || displayName.length > 60) errors.displayName = "Use a display name between 2 and 60 characters.";
    if (!/^[a-z0-9._-]{3,32}$/i.test(username)) errors.username = "Use 3–32 letters, numbers, dots, underscores or hyphens.";
    if (!emailPattern.test(email)) errors.email = "Enter a valid email address.";
    for (const [key, value] of [["username", username], ["email", email]]) if (existingAccounts.some(a => a.id !== editingId && clean(a[key]).toLowerCase() === value.toLowerCase())) errors[key] = `An account already uses this ${key === "email" ? "email address" : "username"}.`;
    if (!["student", "admin"].includes(draft.role)) errors.role = "Choose Learner or Admin.";
    return { valid: !Object.keys(errors).length, errors };
}
export async function listAccounts(currentUser = null) {
    try {
        if (live()) {
            const { data, error } = await supabase.from("profiles").select("id, username, display_name, email, role, is_active, xp, created_at, updated_at").order("created_at", { ascending: false });
            if (error) throw error;
            return { ok: true, accounts: data || [], mode: "live" };
        }
        const current = currentUser || await (await import("./userService.js")).getCurrentUser();
        const accounts = read();
        if (current?.id) {
            const index = accounts.findIndex(a => a.id === current.id || (current.email && a.email.toLowerCase() === current.email.toLowerCase()));
            const record = { ...(accounts[index] || {}), id: current.id, display_name: current.display_name, username: current.username, email: current.email, role: current.role, is_active: current.is_active !== false, xp: current.xp || 0, created_at: current.created_at, lastResetRequestedAt: accounts[index]?.lastResetRequestedAt || null };
            if (index < 0) accounts.push(record); else accounts[index] = record;
        }
        write(accounts, false);
        return { ok: true, accounts: accounts.sort((a,b) => (b.created_at || "").localeCompare(a.created_at || "")), mode: "demo" };
    } catch (error) { return { ok: false, accounts: [], mode: live() ? "live" : "demo", error: error.message }; }
}
export function findDemoAccountByEmail(email) {
    if (live()) return null;
    return read().find(a => a.email.toLowerCase() === clean(email).toLowerCase()) || null;
}
export function resetDemoAccounts() { if (!live()) write(seeds()); }
export async function createAccount(draft, currentUser = null) {
    try {
        const current = currentUser || await (await import("./userService.js")).getCurrentUser();
        if (current?.role !== "admin" || current.is_active === false) throw Error("Admin access required.");
        const directory = await listAccounts(current);
        if (!directory.ok) return directory;
        const check = validateAccountDraft(draft, { existingAccounts: directory.accounts });
        if (!check.valid) return { ok: false, errors: check.errors };
        if (live()) return { ok: false, notice: "New learners create their account on the Sign In page. They will then appear here for role and access management." };
        const account = { id: `acct_${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`, display_name: clean(draft.displayName), username: clean(draft.username).toLowerCase(), email: clean(draft.email).toLowerCase(), role: draft.role, is_active: true, xp: 0, created_at: new Date().toISOString(), lastResetRequestedAt: null };
        write([...directory.accounts, account]);
        return { ok: true, account };
    } catch (error) { return { ok: false, error: error.message }; }
}
export function accountChangeGuard(account, updates, accounts, currentUser) {
    if (account?.id === currentUser?.id && updates.is_active === false) return "You cannot deactivate your own active account.";
    if (account?.role === "admin" && account.is_active && (updates.role === "student" || updates.is_active === false) && !accounts.some(a => a.id !== account.id && a.role === "admin" && a.is_active)) return "Keep at least one active Admin account so you aren't locked out.";
    return "";
}
export async function updateAccount(accountId, updates, currentUser = null) {
    try {
        const current = currentUser || await (await import("./userService.js")).getCurrentUser();
        if (current?.role !== "admin" || current.is_active === false) throw Error("Admin access required.");
        const directory = await listAccounts(current);
        if (!directory.ok) return directory;
        const target = directory.accounts.find(a => a.id === accountId);
        if (!target) throw Error("Account not found.");
        const next = { ...target, ...updates, id: target.id };
        const guard = accountChangeGuard(target, next, directory.accounts, current);
        if (guard) throw Error(guard);
        const check = validateAccountDraft({ displayName: next.display_name, ...next }, { existingAccounts: directory.accounts, editingId: accountId });
        if (!check.valid) return { ok: false, errors: check.errors };
        if (typeof next.is_active !== "boolean") throw Error("Choose Active or Deactivated.");
        const fields = { display_name: clean(next.displayName ?? next.display_name), username: clean(next.username).toLowerCase(), email: clean(next.email).toLowerCase(), role: next.role, is_active: next.is_active, updated_at: new Date().toISOString() };
        let account;
        if (live()) {
            if (fields.email !== target.email.toLowerCase()) throw Error("Keep the account's existing sign-in email address.");
            const { data, error } = await supabase.rpc("admin_update_account", { p_target_id: accountId, p_display_name: fields.display_name, p_username: fields.username, p_role: fields.role, p_is_active: fields.is_active });
            if (error) {
                const isMissingRpc = error.code === "PGRST202" || error.code === "42883"
                    || /could not find the function|schema cache/i.test(error.message || "");
                if (isMissingRpc) {
                    throw Error("Database update required: run supabase/migrations/07_phase5c_admin_accounts.sql in Supabase SQL Editor to enable admin account updates.");
                }
                throw error;
            }
            account = data;
        } else {
            account = { ...target, ...fields };
            write(directory.accounts.map(a => a.id === accountId ? account : a), false);
        }
        if (accountId === current?.id) {
            const service = await import("./userService.js");
            service.setUserProfileCache({ display_name: account.display_name, username: account.username, email: account.email, role: account.role, is_active: account.is_active });
        }
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("duoclongo:accounts-updated"));
        return { ok: true, account };
    } catch (error) { return { ok: false, error: error.message }; }
}
export const setAccountRole = (id, role, user) => updateAccount(id, { role }, user);
export const setAccountActive = (id, isActive, user) => updateAccount(id, { is_active: isActive }, user);
export async function requestPasswordReset(accountIdOrEmail) {
    try {
        const accounts = live() ? (await listAccounts()).accounts : read();
        const account = accounts.find(a => a.id === accountIdOrEmail || a.email.toLowerCase() === clean(accountIdOrEmail).toLowerCase());
        const email = account?.email || clean(accountIdOrEmail);
        if (!emailPattern.test(email)) throw Error("Enter a valid email address.");
        if (live()) {
            const result = await (await import("./authService.js")).sendPasswordResetEmail(email);
            return result.ok ? { ok: true, message: `Password reset instructions sent to ${email}.` } : result;
        }
        if (!account) throw Error("No matching demo account was found.");
        write(accounts.map(a => a.id === account.id ? { ...a, lastResetRequestedAt: new Date().toISOString() } : a));
        return { ok: true, demo: true, message: `Password reset link queued for ${email} (Demo Mode).` };
    } catch (error) { return { ok: false, error: error.message }; }
}
