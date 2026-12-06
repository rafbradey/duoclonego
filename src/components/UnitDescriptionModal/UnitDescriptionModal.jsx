import { PHARMACY_ZONES, getZoneByUnitId } from "../../data/pharmacyZones.js";
import NpcPortraitArt from "../VNDialogue/NpcPortraitArt.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { resolveLasaPairRecord } from "../../data/plainEnglishGlossary.js";
import { useCallback, useEffect, useState } from "react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { X } from "lucide-react";
import "./UnitDescriptionModal.css";

const ZONE_NOTES = {
    storage: "Start with the names on the boxes. Spot the differences before picking one.",
    shelving: "Find similar names on the shelf and give each one a careful second look.",
    prescription_counter: "Compare the order with the label. Check the full name and strength together.",
    counseling_booth: "Listen for similar sounds, then repeat the full drug name to check it."
};
const STAGE_NOTES = ["Spot the different names.", "Build the capital letters.", "Listen and compare.", "Try the names from memory.", "Check the whole label."];

export default function UnitDescriptionModal({ isOpen, onClose: closeModal, unit }) {
    const [tab, setTab] = useState("overview");
    const onClose = useCallback(() => { playNavTapSound(); closeModal?.(); }, [closeModal]);
    useEffect(() => {
        if (!isOpen) return;
        const escape = event => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onClose(); } };
        window.addEventListener("keydown", escape);
        return () => window.removeEventListener("keydown", escape);
    }, [isOpen, onClose]);
    if (!isOpen || !unit) return null;
    const zone = getZoneByUnitId(unit.id) || PHARMACY_ZONES[0];
    const unitNum = unit.unitNumber || unit.unit_number || zone.unitNumber;
    const pairs = unit.lasaPairs || [];
    const levels = unit.levels || [];
    return <div className="unit-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="unit-modal-title">
        <div className="unit-modal-card" onClick={event => event.stopPropagation()}>
            <header className="unit-modal-header"><NpcPortraitArt npcId={zone.npcPin.id} alt={zone.npcPin.name.split(" (")[0]} className="unit-modal-mentor-avatar" /><div className="unit-modal-header-text"><span className="unit-modal-badge">ZONE {unitNum}</span><h2 id="unit-modal-title">{zone.zoneName}</h2><p>A quick look at what comes next.</p></div><button type="button" className="unit-modal-close-btn" onClick={onClose} aria-label="Close Unit Overview"><X size={22} /></button></header>
            <nav className="unit-modal-tabs" role="tablist" aria-label="Zone info sections">{[["overview", "Zone Overview"], ["pairs", "Drug Pairs"], ["habits", "Safety Habits"]].map(([id, label]) => <button type="button" role="tab" id={"zone-info-tab-" + id} aria-controls="unit-info-panel" aria-selected={tab === id} key={id} onClick={() => { playNavTapSound(); setTab(id); }}>{label}</button>)}</nav>
            <div id="unit-info-panel" className="unit-modal-body" role="tabpanel" aria-labelledby={"zone-info-tab-" + tab}>
                {tab === "overview" ? <><p className="unit-modal-description">{ZONE_NOTES[zone.zoneKey]}</p><p className="unit-modal-facts"><strong>{levels.length} stages</strong><span>{pairs.length} drug pairs</span><span>+{levels.reduce((sum, level) => sum + (level.xp || 15), 0)} XP</span></p><h3>Your route through this zone</h3><ol className="unit-modal-levels-list">{levels.map((level, index) => <li key={level.id}><span>{level.isMasteryLevel || level.type === "unit_mastery" ? "Mastery" : "Stage " + (index + 1)}</span><p>{STAGE_NOTES[index] || "Bring it all together, without hints."}</p></li>)}</ol></>
                : tab === "pairs" ? <><h3>The names you’ll meet</h3><p className="unit-modal-description">Read both names. Tall Man capitals <TermInfoBadge term="Tall Man Lettering" label="Explain Tall Man Lettering in plain English" /> point out where they differ.</p><div className="unit-modal-pairs-list">{pairs.map(pair => {
                    const pairRecord = resolveLasaPairRecord(pair.id);
                    const classes = [pairRecord?.drugA?.classOrIndication, pairRecord?.drugB?.classOrIndication].filter(Boolean);
                    return <article key={pair.id} className="unit-modal-pair-chip"><div className="unit-pair-names"><span><TallManText name={pair.primary} /><AudioPronounceButton drug={pair.primary} size={15} /></span><span><TallManText name={pair.counterpart} /><AudioPronounceButton drug={pair.counterpart} size={15} /></span></div>{classes.length > 0 && <div className="unit-pair-classes">{classes.map((cls, idx) => <span key={`${pair.id}:cls:${idx}`} className="unit-pair-class-chip"><span>{cls}</span><TermInfoBadge term={cls} label={`Explain ${cls} in plain English`} /></span>)}</div>}<details><summary>Remember this pair</summary><p>{pair.feature} <TermInfoBadge text={pair.feature} maxTerms={2} /></p></details></article>;
                })}</div></>
                : <><h3>Three small checks</h3><ul className="unit-modal-habits"><li><strong>Read all the letters.</strong> Similar beginnings can have different endings.</li><li><strong>Match the strength and form.</strong> The name alone is only part of the check.</li><li><strong>Pause when unsure.</strong> Listen again or compare both names before choosing.</li></ul><p className="unit-modal-description">A mistake is a chance to learn. Practice helps you revisit tricky pairs and restore Hearts.</p></>}
            </div>
            <footer className="unit-modal-footer"><button type="button" className="unit-modal-btn-primary" onClick={onClose}>Back to Map</button></footer>
        </div>
    </div>;
}
