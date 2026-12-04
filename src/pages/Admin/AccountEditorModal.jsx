import { useState } from "react";
import { WorkshopModalFrame } from "./StageQuestionEditorModal.jsx";
import WorkshopInfoTip from "./WorkshopInfoTip.jsx";
import { validateAccountDraft, createAccount, updateAccount } from "../../services/accountService.js";

export default function AccountEditorModal({ account, accounts, currentUser, mode, onClose, onSaved }) {
    const [draft, setDraft] = useState(() => ({ displayName: account?.display_name || "", username: account?.username || "", email: account?.email || "", role: account?.role || "student" }));
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const check = validateAccountDraft(draft, { existingAccounts: accounts, editingId: account?.id });
    const update = (key, value) => setDraft(d => ({ ...d, [key]: value }));
    return <WorkshopModalFrame title={account ? "Edit Account" : "Add Account"} onClose={onClose}><form onSubmit={async e => {
        e.preventDefault(); if (saving) return; setSaving(true); setError("");
        try {
            const result = account ? await updateAccount(account.id, { ...draft, display_name: draft.displayName }, currentUser) : await createAccount(draft, currentUser);
            if (!result.ok) { setError(result.error || result.notice || Object.values(result.errors || {}).join(" ")); return; }
            onSaved(result.account);
        } catch (err) { setError(err.message); } finally { setSaving(false); }
    }}>
        {[["displayName", "Display Name"], ["username", "Username"], ["email", "Email Address"]].map(([key,label]) => <label key={key} htmlFor={`account-${key}`}>{label}<input id={`account-${key}`} type={key === "email" ? "email" : "text"} value={draft[key]} readOnly={key === "email" && mode === "live" && Boolean(account)} aria-invalid={Boolean(check.errors[key])} aria-describedby={check.errors[key] ? `account-error-${key}` : undefined} onChange={e => update(key,e.target.value)} />{check.errors[key] && <small id={`account-error-${key}`} className="admin-error">{check.errors[key]}</small>}</label>)}
        <fieldset><legend>Account Role <WorkshopInfoTip label="Account Role" text="Students learn through the map; Educators can manage the Workshop and account access." /></legend>{[["student","Student"],["admin","Educator"]].map(([value,label]) => <label className="workshop-toggle-row" key={value}><input className="workshop-radio" type="radio" name="account-role" value={value} checked={draft.role === value} onChange={() => update("role",value)} />{label}</label>)}</fieldset>
        {error && <p role="alert" className="admin-error">{error}</p>}
        <footer className="workshop-modal-footer"><button type="button" onClick={onClose}>Cancel</button><div className="workshop-footer-right"><button className="admin-primary" disabled={!check.valid || saving}>{saving ? "Saving…" : account ? "Save Account" : "Create Account"}</button></div></footer>
    </form></WorkshopModalFrame>;
}
