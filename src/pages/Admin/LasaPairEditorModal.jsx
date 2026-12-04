import WorkshopInfoTip from "./WorkshopInfoTip.jsx";
import { CLASS_CATEGORIES } from "../../services/classZoneService.js";
import { useEffect, useRef, useState } from "react";
import TallManText from "../../components/TallManText/TallManText.jsx";
import { decomposeTallMan } from "../../services/questionGenerator.js";
import { validateLasaPairDraft, upsertCustomLasaPair } from "../../services/cmsService.js";

export default function LasaPairEditorModal({ pair, onClose, onSaved }) {
    const [draft, setDraft] = useState(() => pair ? { id: pair.id, drugA: pair.drugName, drugB: pair.confusedDrugName, tallManA: pair.tallManName, tallManB: pair.confusedTallManName, classA: pair.classA || "", classB: pair.classB || "", level: pair.level, confusionType: pair.confusionType || "lookalike_only", highAlert: Boolean(pair.highAlert), riskSummary: pair.riskSummary, sourceCitation: pair.sourceCitation || "" } : { drugA: "", drugB: "", tallManA: "", tallManB: "", classA: "", classB: "", level: 1, confusionType: "lookalike_only", highAlert: false, riskSummary: "", sourceCitation: "" });
    const [error, setError] = useState("");
    const ref = useRef(null);
    const check = validateLasaPairDraft(draft);
    const mask = decomposeTallMan(draft.tallManA || draft.drugA);
    useEffect(() => {
        const previous = document.activeElement;
        ref.current?.querySelector("input")?.focus();
        const key = event => {
            if (event.key === "Escape") { event.preventDefault(); onClose(); }
            if (event.key === "Tab") {
                const nodes = [...ref.current.querySelectorAll("button:not(:disabled), input, select, textarea")];
                const i = nodes.indexOf(document.activeElement);
                if (i < 0 || (!event.shiftKey && i === nodes.length - 1) || (event.shiftKey && i === 0)) { event.preventDefault(); nodes[event.shiftKey ? nodes.length - 1 : 0]?.focus(); }
            }
        };
        document.addEventListener("keydown", key);
        return () => { document.removeEventListener("keydown", key); if (previous?.isConnected) previous.focus(); };
    }, [onClose]);
    const update = (field, value) => setDraft(previous => ({ ...previous, [field]: value }));
    const input = (field, label) => <label key={field} htmlFor={`pair-${field}`}>{label}<input id={`pair-${field}`} value={draft[field]} onChange={event => update(field, event.target.value)} aria-invalid={Boolean(check.errors[field])} aria-describedby={check.errors[field] ? `error-${field}` : undefined} />{check.errors[field] && <small id={`error-${field}`} className="admin-error">{check.errors[field]}</small>}</label>;
    const save = event => { event.preventDefault(); try { const result = upsertCustomLasaPair(draft); if (!result.ok) { setError(Object.values(result.errors).join(" ")); return; } onSaved(result.id); } catch (err) { setError(err.message); } };
    return <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
        <section className="admin-editor" ref={ref} role="dialog" aria-modal="true" aria-labelledby="pair-editor-title">
            <header className="admin-row"><h2 id="pair-editor-title">{pair ? "Edit LASA Pair" : "New LASA Pair"}</h2><button type="button" onClick={onClose}>Close</button></header>
            <form onSubmit={save}>
                <div className="admin-two-col">{["A", "B"].map(side => <fieldset key={side}><legend>Drug {side}</legend>{input(`drug${side}`, "Standard Name")}{input(`tallMan${side}`, <span>Tall Man Form (Optional) <WorkshopInfoTip label="Tall Man Capitalization" text="Capitalize the letters that distinguish this medication, or leave this blank to use its standard name." /></span>)}{input(`class${side}`, "Therapeutic Class (optional)")}</fieldset>)}</div>
                <div className="admin-two-col"><label>Pharmacy Category<select value={draft.level} onChange={event => update("level", Number(event.target.value))}>{CLASS_CATEGORIES.map((label,i) => <option key={label} value={i+1}>{label}</option>)}</select></label><label>Confusion Mechanism<select value={draft.confusionType} onChange={event => update("confusionType", event.target.value)}><option value="lookalike_only">Look-Alike Only</option><option value="soundalike_lookalike">Look-Alike &amp; Sound-Alike</option></select></label></div>
                <label className="workshop-toggle-row"><input className="workshop-check" type="checkbox" checked={draft.highAlert} onChange={event => update("highAlert", event.target.checked)} />High-Alert Medication <WorkshopInfoTip label="High-Alert Medication" text="Mark medicines that need extra care because an error can cause serious harm." /></label>
                <label htmlFor="pair-risk"><span>Clinical Safety Tip (Optional) <WorkshopInfoTip label="Clinical Safety Tip (Optional)" text="Add one useful safety reminder, or leave this blank to use the standard name-check reminder during play." /></span><textarea id="pair-risk" value={draft.riskSummary} onChange={event => update("riskSummary", event.target.value)} aria-invalid={Boolean(check.errors.riskSummary)} /><small>{draft.riskSummary.trim().length} characters · Optional · leave blank to save immediately</small>{check.errors.riskSummary && <small className="admin-error">{check.errors.riskSummary}</small>}</label>
                {input("sourceCitation", "Source Citation (optional)")}
                <div className={check.valid ? "admin-notice" : "admin-notice admin-error"} role="status">{check.valid ? "Ready to save" : "Complete the fields above to verify this pair."}{check.warnings.map(w => <p key={w}>{w}</p>)}</div>
                <aside className="admin-preview"><h3>Live In-Game Question Preview</h3><p>Tall Man Label Preview</p><TallManText name={draft.tallManA || draft.drugA || "Drug A"} /> ↔ <TallManText name={draft.tallManB || draft.drugB || "Drug B"} /><p>Spotter Choice Preview</p><div className="workshop-actions"><span className="admin-chip"><TallManText name={draft.tallManA || draft.drugA || "Drug A"} /></span><span className="admin-chip"><TallManText name={draft.tallManB || draft.drugB || "Drug B"} /></span></div><p>Tall Man Retrieval Mask Preview</p><code>{mask.prefix}[ {mask.expectedSegment || "…"} ]{mask.suffix}</code></aside>
                {error && <p role="alert" className="admin-error">{error}</p>}
                <footer className="workshop-modal-footer"><button type="button" onClick={onClose}>Cancel</button><div className="workshop-footer-right"><button className="admin-primary" disabled={!check.valid} type="submit">Save Pair</button></div></footer>
            </form>
        </section>
    </div>;
}
