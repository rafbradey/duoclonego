import AppIcon from "../icons/AppIcon.jsx";
import { useCallback, useState, useEffect } from "react";
import { X, Search, ExternalLink, RotateCcw } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { getAllLasaEntries, getSourceMetadata } from "../../services/drugService.js";
import { allUnits } from "../../data/levels/index.js";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import lasaData from "../../data/lasaData.json";
import { decomposeTallManSegments } from "../../services/cmsService.js";
import NpcPortraitArt from "../VNDialogue/NpcPortraitArt.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { resolveLasaPairRecord } from "../../data/plainEnglishGlossary.js";
import "./GuidebookModal.css";

const MENTOR_TIPS = {
    storage: "Read the whole name before picking a box.",
    shelving: "Similar names need a second look, even on a familiar shelf.",
    prescription_counter: "Match the name and strength to the order.",
    counseling_booth: "Listen, then repeat the whole name to check it."
};
function GuidePair({ pair }) {
    const [revealed, setRevealed] = useState(true);
    const names = [pair.tallManName || pair.drugName, pair.confusedTallManName || pair.confusedDrugName];
    const segments = names.map(name => decomposeTallManSegments(name).expectedSegment);
    const pairRecord = resolveLasaPairRecord(pair.id);
    const drugClasses = [
        { name: names[0], label: pairRecord?.drugA?.classOrIndication || "" },
        { name: names[1], label: pairRecord?.drugB?.classOrIndication || "" }
    ].filter((item) => item.label);
    return <article className="guidebook-pair-row guidebook-pair-card">
        <div className="guidebook-compare-grid">
            <div className="guidebook-compare-col">
                <span className="guidebook-compare-badge">PLAIN SPELLING</span>
                <div className="guidebook-before">{names.map(name => name.toLowerCase()).join(" ↔ ")}</div>
            </div>
            <div className="guidebook-compare-col is-after">
                <span className="guidebook-compare-badge is-after">TALL MAN CONTRAST</span>
                <div className="guidebook-pair-names">{names.map(name => <span key={name}>{revealed ? <TallManText name={name} /> : name.toLowerCase()}<AudioPronounceButton drug={name} size={15} /></span>)}</div>
            </div>
        </div>
        {drugClasses.length > 0 && (
            <div className="guidebook-pair-classes">
                {drugClasses.map((item) => (
                    <span key={item.name} className="guidebook-pair-class-chip">
                        <span>{item.label}</span>
                        <TermInfoBadge term={item.label} label={`Explain ${item.label} in plain English`} />
                    </span>
                ))}
            </div>
        )}
        <div className="guidebook-pair-takeaway"><p>Look for <strong>{segments.join(" / ")}</strong> to tell these names apart.</p><button type="button" aria-pressed={revealed} onClick={() => setRevealed(value => !value)}>{revealed ? "Hide capitals" : "Show capitals"}</button></div>
        <details>
            <summary>Why it matters</summary>
            <p>
                {pair.riskSummary}
                <TermInfoBadge text={pair.riskSummary} maxTerms={2} />
            </p>
        </details>
    </article>;
}
export default function GuidebookModal({ isOpen, onClose: closeModal, levelId = 1, zone = null, onStartNpcGuide = null, onReplayTutorial = null }) {
    const onClose = useCallback(() => { playNavTapSound(); closeModal?.(); }, [closeModal]);
    const [activeTab, setActiveTab] = useState("guide");
    const [entries, setEntries] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [source, setSource] = useState(null);
    const [loading, setLoading] = useState(true);
    const resolvedZone = zone || PHARMACY_ZONES[(Number(levelId) || 1) - 1] || PHARMACY_ZONES[0];
    const npcShortName = resolvedZone.npcPin.name.split(" (")[0];
    useEffect(() => {
        if (!isOpen) return;
        const escape = event => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onClose(); } };
        window.addEventListener("keydown", escape);
        return () => window.removeEventListener("keydown", escape);
    }, [isOpen, onClose]);
    useEffect(() => {
        if (!isOpen) return;
        let mounted = true;
        async function load() {
            setLoading(true);
            try {
                const [pairs, metadata] = await Promise.all([getAllLasaEntries(), getSourceMetadata()]);
                const ids = new Set((allUnits.find(unit => unit.id === resolvedZone.unitId)?.lasaPairs || []).map(pair => pair.id));
                const query = searchQuery.trim().toLowerCase();
                const visible = pairs.filter(pair => ids.has(pair.id) && (!query || [pair.drugName, pair.confusedDrugName, pair.tallManName, pair.confusedTallManName, pair.riskSummary].join(" ").toLowerCase().includes(query)));
                if (mounted) { setEntries(visible); setSource(metadata); }
            } catch (error) { console.error("Could not load field guide:", error); }
            finally { if (mounted) setLoading(false); }
        }
        load();
        return () => { mounted = false; };
    }, [isOpen, resolvedZone.unitId, searchQuery]);
    if (!isOpen) return null;
    const zoneIds = new Set((allUnits.find(unit => unit.id === resolvedZone.unitId)?.lasaPairs || []).map(pair => pair.id));
    const spotlight = !loading && !searchQuery && entries.length ? entries.slice(0, 2) : lasaData.entries.filter(pair => zoneIds.has(pair.id)).slice(0, 2);
    const hasReplayActions = Boolean(onReplayTutorial || onStartNpcGuide);
    return <div className="guidebook-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="field-guide-title"><div className="guidebook-modal" onClick={event => event.stopPropagation()} style={{ "--zone-accent": resolvedZone.accentColor }}>
        <header className="guidebook-header"><div className="guidebook-header-title"><NpcPortraitArt npcId={resolvedZone.npcPin.id} alt={npcShortName} className="guidebook-mentor-avatar" /><div><span className="guidebook-subtitle">{resolvedZone.zoneName} · with {npcShortName}</span><h2 id="field-guide-title">Field Guide</h2><p className="guidebook-mentor-tip">{MENTOR_TIPS[resolvedZone.zoneKey]}</p></div></div><button type="button" className="guidebook-close-btn" onClick={onClose} aria-label="Close Guidebook"><X size={22} /></button></header>
        {hasReplayActions && (
            <div className="guidebook-replay-banner">
                <div className="guidebook-replay-copy">
                    <strong>Need a quick walkthrough?</strong>
                    <span>Revisit map controls, Zone Info, and Safe Trial anytime.</span>
                </div>
                <div className="guidebook-replay-actions">
                    <button
                        type="button"
                        className="guidebook-replay-cta"
                        onClick={() => {
                            playNavTapSound();
                            if (onReplayTutorial) onReplayTutorial();
                            else onStartNpcGuide?.();
                        }}
                    >
                        <RotateCcw size={15} />
                        <span>Replay Interactive Tutorial</span>
                    </button>
                    {onStartNpcGuide && onReplayTutorial && (
                        <button
                            type="button"
                            className="guidebook-trial-cta"
                            onClick={() => { playNavTapSound(); onStartNpcGuide(); }}
                        >
                            <AppIcon name="briefing" size={14} />
                            <span>Safe Trial</span>
                        </button>
                    )}
                </div>
            </div>
        )}
        <div className="guidebook-tabs" role="tablist" aria-label="Field guide sections">{[{ id: "guide", label: "Tall Man Rules" }, { id: "pairs", label: "Drug Pairs" }, { id: "safety", label: "Safety Habits" }].map(tab => <button key={tab.id} id={"guide-tab-" + tab.id} aria-controls="guidebook-panel" type="button" role="tab" aria-selected={activeTab === tab.id} className={"guidebook-tab-btn " + (activeTab === tab.id ? "active" : "")} onClick={() => { playNavTapSound(); setActiveTab(tab.id); }}>{tab.label}</button>)}</div>
        {activeTab === "pairs" && <div className="guidebook-search-bar"><Search size={16} /><input aria-label="Search drug pairs" placeholder="Find a drug name…" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} className="guidebook-search-input" />{searchQuery && <button type="button" className="guidebook-clear-btn" onClick={() => setSearchQuery("")}>Clear</button>}</div>}
        <div id="guidebook-panel" className="guidebook-content" role="tabpanel" aria-labelledby={"guide-tab-" + activeTab}>
            {activeTab === "guide" ? <><h3>Small letters. Big difference.</h3><p className="guidebook-intro">Tall Man lettering <TermInfoBadge term="Tall Man Lettering" label="Explain Tall Man Lettering in plain English" /> makes the different parts of similar drug names stand out. Compare plain spelling with Tall Man capitals, then hear both names.</p><div className="guidebook-pairs-list">{spotlight.filter(Boolean).map(pair => <GuidePair key={pair.id} pair={pair} />)}</div></>
            : activeTab === "pairs" ? loading ? <p>Loading pairs…</p> : entries.length ? <div className="guidebook-pairs-list">{entries.map(pair => <GuidePair key={pair.id} pair={pair} />)}</div> : <p>No matching pairs. Try another name.</p>
            : <><h3>Pause. Compare. Check.</h3><ul className="guidebook-habits"><li><AppIcon name="check-seal" size={20} /><div><strong>Read the whole name.</strong><p>A familiar beginning can hide a different ending.</p></div></li><li><AppIcon name="overview" size={20} /><div><strong>Check the strength and form.</strong><p>Make sure the amount and type match the order.</p></div></li><li><AppIcon name="sound-on" size={20} /><div><strong>Say it back when unsure.</strong><p>Listen again and repeat the full name before choosing.</p></div></li></ul><div className="guidebook-shift-rules"><p><strong>Hearts</strong>Start with 5. Restore them for free in Practice.</p><p><strong>Platinum</strong>Finish with no mistakes to earn 3 Platinum stars.</p><p><strong>Keep it fresh</strong>Return to tricky pairs for a short review.</p></div></>}
        </div>
        {source && <footer className="guidebook-footer"><span>Drug-name reference</span><a href={source.url} target="_blank" rel="noopener noreferrer" className="guidebook-source-link" title={source.citation}>ISMP.org<ExternalLink size={14} /></a></footer>}
    </div></div>;
}
