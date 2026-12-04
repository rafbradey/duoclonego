import AppIcon from "../icons/AppIcon.jsx";
import { useCallback, useState, useEffect } from "react";
import { X, Search, ExternalLink } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { getLasaEntriesByLevel, searchLasaEntries, getSourceMetadata } from "../../services/drugService.js";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import lasaData from "../../data/lasaData.json";
import NpcPortraitArt from "../VNDialogue/NpcPortraitArt.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import "./GuidebookModal.css";

const MENTOR_TIPS = {
    storage: "Compare the capitalized syllables before you pull a carton from the bin.",
    shelving: "Check the key letters before placing a vial beside its look-alike.",
    prescription_counter: "Match the full name, strength, and route before you dispense.",
    counseling_booth: "Read the full name aloud and ask your patient to repeat it."
};
function GuidePair({ pair }) {
    return <article className="guidebook-pair-row"><div className="guidebook-pair-names"><span><TallManText name={pair.tallManName || pair.drugName} /><AudioPronounceButton drug={pair.tallManName || pair.drugName} size={15} /></span><span aria-hidden="true">vs</span><span><TallManText name={pair.confusedTallManName || pair.confusedDrugName} /><AudioPronounceButton drug={pair.confusedTallManName || pair.confusedDrugName} size={15} /></span></div><p>{pair.riskSummary}</p></article>;
}
export default function GuidebookModal({ isOpen, onClose: closeModal, levelId = 1, levelTitle = "Level 1", zone = null, onStartNpcGuide = null }) {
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
        const escape = (event) => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onClose(); } };
        window.addEventListener("keydown", escape);
        return () => window.removeEventListener("keydown", escape);
    }, [isOpen, onClose]);
    useEffect(() => {
        if (!isOpen) return;
        let mounted = true;
        async function load() {
            setLoading(true);
            try {
                const [pairs, metadata] = await Promise.all([searchQuery.trim() ? searchLasaEntries(searchQuery) : getLasaEntriesByLevel(resolvedZone.unitNumber), getSourceMetadata()]);
                if (mounted) { setEntries(pairs); setSource(metadata); }
            } catch (error) { console.error("Could not load field guide:", error); }
            finally { if (mounted) setLoading(false); }
        }
        load();
        return () => { mounted = false; };
    }, [isOpen, resolvedZone.unitNumber, searchQuery]);
    if (!isOpen) return null;
    const spotlight = !loading && !searchQuery && entries.length ? entries.slice(0, 2) : ["lasa_003", "lasa_002"].map((id) => lasaData.entries.find((pair) => pair.id === id));
    return <div className="guidebook-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="field-guide-title"><div className="guidebook-modal" onClick={(event) => event.stopPropagation()} style={{ "--zone-accent": resolvedZone.accentColor }}>
        <header className="guidebook-header"><div className="guidebook-header-title"><NpcPortraitArt npcId={resolvedZone.npcPin.id} alt={resolvedZone.npcPin.name} className="guidebook-mentor-avatar" /><div><h2 id="field-guide-title" className="heading-md">NPC Field Guide</h2><span className="guidebook-subtitle">{npcShortName} · {resolvedZone.zoneName} Lead</span><p className="guidebook-mentor-tip">{MENTOR_TIPS[resolvedZone.zoneKey]}</p><span className="guidebook-reference-label">{levelTitle}</span></div></div><div className="guidebook-header-actions">{onStartNpcGuide && <button type="button" className="guidebook-replay-btn" onClick={() => { playNavTapSound(); onStartNpcGuide(); }}><AppIcon name="briefing" size={14} /><span>Replay Guide &amp; Trial</span></button>}<button type="button" className="guidebook-close-btn" onClick={onClose} aria-label="Close Guidebook"><X size={24} /></button></div></header>
        <div className="guidebook-tabs" role="tablist">{[{ id: "guide", label: "Field Guide", icon: "guidebook" }, { id: "pairs", label: "Drug Pairs", icon: "overview" }].map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} className={`guidebook-tab-btn ${activeTab === tab.id ? "active" : ""}`} onClick={() => { playNavTapSound(); setActiveTab(tab.id); }}><AppIcon name={tab.icon} size={16} />{tab.label}</button>)}</div>
        {activeTab === "guide" ? <div className="guidebook-content guidebook-guide-tab"><section className="guide-module-card"><h3>Tall Man Spotter Spotlight</h3>{spotlight.map((pair) => <GuidePair key={pair.id} pair={pair} />)}</section><section className="guide-module-card"><h3>3-Point Label Check</h3><div className="guidebook-check-grid">{[["Prefixes", "aceta- vs aceto-"], ["Endings", "-zolamide vs -hexamide"], ["Form & Route", "XR / CR / IV vs IM"]].map(([title, example]) => <article key={title}><AppIcon name="check-seal" size={18} /><h4>{title}</h4><p>{example}</p></article>)}</div></section><section className="guide-module-card"><h3>Shift Rules &amp; Safe Practice</h3><div className="guidebook-shift-rules"><p><AppIcon name="heart" size={15} tone="danger" /><strong>Hearts</strong>5 per shift. Recover free in Practice.</p><p><AppIcon name="star" size={15} filled tone="platinum" /><strong>Platinum Stars</strong>Zero errors on every stage unlock the next zone.</p><p><AppIcon name="practice" size={15} /><strong>Spaced Review</strong>Revisit tricky pairs to keep them fresh.</p></div>{onStartNpcGuide && <button type="button" className="duo-button duo-button-secondary guidebook-trial-btn" onClick={() => { playNavTapSound(); onStartNpcGuide(); }}>Launch NPC Guide &amp; Safe Trial</button>}</section></div> : <><div className="guidebook-search-bar"><Search size={18} /><input aria-label="Search drug pairs" placeholder="Search drug or confused name..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="guidebook-search-input" />{searchQuery && <button type="button" className="guidebook-clear-btn" onClick={() => setSearchQuery("")}>Clear</button>}</div><div className="guidebook-content">{loading ? <p>Loading reference pairs...</p> : entries.length ? entries.map((pair) => <GuidePair key={pair.id} pair={pair} />) : <p>No medication pairs matching &quot;{searchQuery}&quot;.</p>}</div></>}
        {source && <footer className="guidebook-footer"><span className="guidebook-citation">Source: {source.citation}</span><a href={source.url} target="_blank" rel="noopener noreferrer" className="guidebook-source-link">ISMP.org<ExternalLink size={14} /></a></footer>}
    </div></div>;
}
