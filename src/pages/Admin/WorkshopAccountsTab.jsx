import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { listAccounts, setAccountRole, setAccountActive, requestPasswordReset, accountChangeGuard } from "../../services/accountService.js";
import AccountEditorModal from "./AccountEditorModal.jsx";
import WorkshopInfoTip from "./WorkshopInfoTip.jsx";

export default function WorkshopAccountsTab({ onNotice }) {
    const { user } = useAuth();
    const [directory, setDirectory] = useState({ accounts: [], mode: "demo", loading: true });
    const [search, setSearch] = useState(""), [role, setRole] = useState("all"), [status, setStatus] = useState("all");
    const [editor, setEditor] = useState(null), [busy, setBusy] = useState(false);
    const close = useCallback(() => setEditor(null), []);
    useEffect(() => {
        let current = true;
        const refresh = async () => { const result = await listAccounts(user); if (current) setDirectory({ ...result, loading: false }); };
        refresh();
        window.addEventListener("duoclongo:accounts-updated",refresh);
        window.addEventListener("storage",refresh);
        return () => { current = false; window.removeEventListener("duoclongo:accounts-updated",refresh); window.removeEventListener("storage",refresh); };
    }, [user]);
    const accounts = directory.accounts;
    const visible = accounts.filter(a => (role === "all" || a.role === role) && (status === "all" || (status === "active") === a.is_active) && `${a.display_name} ${a.username} ${a.email}`.toLowerCase().includes(search.trim().toLowerCase()));
    const act = async (fn, message) => { if (busy) return; setBusy(true); try { const result = await fn(); if (!result.ok) throw Error(result.error || Object.values(result.errors || {}).join(" ")); onNotice(result.message || message); const next = await listAccounts(result.account?.id === user?.id ? { ...user, ...result.account } : user); setDirectory({ ...next, loading: false }); } catch (error) { onNotice(error.message); } finally { setBusy(false); } };
    return <section aria-label="Account directory"><div className="admin-kpis">{[["Total Accounts",accounts.length],["Students",accounts.filter(a=>a.role==="student").length],["Educators",accounts.filter(a=>a.role==="admin").length],["Deactivated",accounts.filter(a=>!a.is_active).length]].map(([label,count])=><article key={label} className="admin-panel"><span>{label}</span><strong>{count}</strong></article>)}</div>
        <header className="admin-row"><div><h2>Accounts <WorkshopInfoTip label="Accounts" text="View student and educator accounts, assign roles, pause access, or send password resets." /></h2><span className="admin-chip">{directory.mode === "live" ? "Live Supabase Directory" : "Local Demo Roster"}</span></div><button className="admin-primary" onClick={() => directory.mode === "live" ? onNotice("New students register through Sign In → Create Account, then appear here for access management.") : setEditor({})}>+ Add Account</button></header>
        <div className="admin-filters"><label>Search by name, username, or email<input type="search" value={search} onChange={e=>setSearch(e.target.value)} /></label><label>Role<select value={role} onChange={e=>setRole(e.target.value)}><option value="all">All Roles</option><option value="student">Student</option><option value="admin">Educator</option></select></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All Statuses</option><option value="active">Active</option><option value="inactive">Deactivated</option></select></label></div>
        {directory.loading && <p role="status">Loading accounts…</p>}{directory.error && <p className="admin-error" role="alert">{directory.error}</p>}
        {visible.map(account => {
            const nextRole = account.role === "admin" ? "student" : "admin";
            const roleGuard = accountChangeGuard(account,{role:nextRole},accounts,user), activeGuard = accountChangeGuard(account,{is_active:!account.is_active},accounts,user);
            return <article className="admin-panel" key={account.id} data-account-email={account.email}><h2>{account.display_name}</h2><p className="workshop-account-meta">@{account.username} · {account.email}</p><div className="workshop-actions"><span className="admin-chip">{account.role === "admin" ? "Educator" : "Student"}</span><span className={`admin-chip${account.is_active ? "" : " workshop-status-deactivated"}`}>{account.is_active ? "Active" : "Deactivated"}</span>{account.id === user?.id && <span className="admin-chip">Current Session</span>}{account.lastResetRequestedAt && <span className="admin-chip">Reset requested · {new Date(account.lastResetRequestedAt).toLocaleString()}</span>}</div><div className="workshop-actions"><button disabled={busy} onClick={()=>setEditor(account)}>Edit</button><button title={roleGuard || undefined} disabled={busy || Boolean(roleGuard)} onClick={()=>act(()=>setAccountRole(account.id,nextRole,user),"Account role updated.")}>{nextRole === "admin" ? "Make Educator" : "Make Student"}</button><button title={activeGuard || undefined} disabled={busy || Boolean(activeGuard)} onClick={()=>act(()=>setAccountActive(account.id,!account.is_active,user),"Account access updated.")}>{account.is_active ? "Deactivate" : "Reactivate"}</button><button disabled={busy} onClick={()=>act(()=>requestPasswordReset(account.id),"Password reset requested.")}>Reset Password</button></div>{activeGuard && <small className="workshop-account-meta">{activeGuard}</small>}</article>;
        })}
        {!directory.loading && !visible.length && <div className="admin-panel workshop-empty-inline"><p>No accounts match these filters.</p><button onClick={()=>{setSearch("");setRole("all");setStatus("all");}}>Clear filters</button></div>}
        {editor && <AccountEditorModal account={editor.id ? editor : null} accounts={accounts} currentUser={user} mode={directory.mode} onClose={close} onSaved={account=>{close();onNotice("Account saved.");listAccounts(account?.id === user?.id ? {...user,...account} : user).then(result=>setDirectory({...result,loading:false}));}} />}
    </section>;
}
