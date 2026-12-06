import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Info, Search, Volume2, X } from "lucide-react";
import lasaPairsData from "../../data/lasaPairs.json";
import TallManText from "../../components/TallManText/TallManText.jsx";
import TermInfoBadge from "../../components/TermInfoBadge/TermInfoBadge.jsx";
import { playMedicationAudio } from "../../services/audioService.js";
import { getLasaCurriculumZones, getPairZoneStageMeta } from "../../services/drugService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./MasteredPairsModal.css";

function getPairTier(srsRecord) {
    if (srsRecord && Number(srsRecord.stage) >= 3) return "mastered";
    if (srsRecord && Number(srsRecord.stage) >= 1) return "practicing";
    return "learning";
}

const TIER_META = {
    mastered: { label: "Mastered", hint: "Consistently remembered over time." },
    practicing: { label: "Practicing", hint: "Answered right once or twice — keep reviewing to lock it in." },
    learning: { label: "Learning", hint: "New or recently missed — appears more often in practice." }
};

export default function MasteredPairsModal({ isOpen, onClose, user, initialFilter = "all" }) {
    const [activeFilter, setActiveFilter] = useState(initialFilter);
    const [selectedZone, setSelectedZone] = useState("all");
    const [search, setSearch] = useState("");
    const [expandedId, setExpandedId] = useState(null);
    const [showTierHelp, setShowTierHelp] = useState(false);
    const [speakingDrug, setSpeakingDrug] = useState(null);
    const curriculumZones = useMemo(() => getLasaCurriculumZones(), []);

    const [prevOpen, setPrevOpen] = useState(isOpen);
    const [prevInitialFilter, setPrevInitialFilter] = useState(initialFilter);
    if (isOpen !== prevOpen || initialFilter !== prevInitialFilter) {
        setPrevOpen(isOpen);
        setPrevInitialFilter(initialFilter);
        if (isOpen) {
            setActiveFilter(initialFilter || "all");
            setSelectedZone("all");
            setSearch("");
            setExpandedId(null);
            setShowTierHelp(false);
        }
    }

    useEffect(() => {
        if (!isOpen) return undefined;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const handleKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onClose();
            }
        };
        window.addEventListener("keydown", handleKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKey);
        };
    }, [isOpen, onClose]);

    const enrichedPairs = useMemo(() => {
        const srsMap = user?.srs_records || {};
        return (lasaPairsData.pairs || []).map((pair) => {
            const record = srsMap[pair.id] || srsMap[pair.id.replace("_", "-")] || null;
            return { ...pair, tier: getPairTier(record), zoneMeta: getPairZoneStageMeta(pair.id) };
        });
    }, [user]);

    const counts = useMemo(() => {
        const tally = { all: enrichedPairs.length, mastered: 0, practicing: 0, learning: 0 };
        for (const pair of enrichedPairs) tally[pair.tier] += 1;
        return tally;
    }, [enrichedPairs]);

    const filteredPairs = useMemo(() => {
        const query = search.trim().toLowerCase();
        return enrichedPairs.filter((pair) => {
            if (activeFilter !== "all" && pair.tier !== activeFilter) return false;
            if (selectedZone !== "all" && String(pair.zoneMeta?.zoneNumber || "") !== String(selectedZone)) return false;
            if (!query) return true;
            return [
                pair.drugA?.tallManName,
                pair.drugA?.genericName,
                pair.drugA?.classOrIndication,
                pair.drugB?.tallManName,
                pair.drugB?.genericName,
                pair.drugB?.classOrIndication,
                pair.riskSummary,
                pair.zoneMeta ? `zone ${pair.zoneMeta.zoneNumber} ${pair.zoneMeta.zoneName}` : ""
            ].join(" ").toLowerCase().includes(query);
        });
    }, [enrichedPairs, activeFilter, selectedZone, search]);

    if (!isOpen) return null;

    const handleSpeak = (event, drugName) => {
        event.stopPropagation();
        if (!drugName) return;
        setSpeakingDrug(drugName);
        playMedicationAudio(drugName, {
            rate: 1.0,
            onStart: () => setSpeakingDrug(drugName),
            onEnd: () => setSpeakingDrug(null),
            onError: () => setSpeakingDrug(null)
        });
    };

    return (
        <div
            className="pairs-modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    playNavTapSound();
                    onClose();
                }
            }}
        >
            <section
                className="pairs-modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pairs-modal-title"
            >
                <header className="pairs-modal-header">
                    <div className="pairs-modal-title-group">
                        <h2 id="pairs-modal-title">LASA Drug Pairs</h2>
                        <button
                            type="button"
                            className={`pairs-info-btn ${showTierHelp ? "is-open" : ""}`}
                            aria-expanded={showTierHelp}
                            aria-label="What do Learning, Practicing, and Mastered mean?"
                            onClick={() => setShowTierHelp((prev) => !prev)}
                        >
                            <Info size={14} aria-hidden="true" />
                        </button>
                    </div>
                    <button
                        type="button"
                        className="pairs-modal-close"
                        aria-label="Close LASA Drug Pairs"
                        onClick={() => { playNavTapSound(); onClose(); }}
                    >
                        <X size={20} />
                    </button>
                </header>

                {showTierHelp && (
                    <div className="pairs-tier-help" role="note">
                        <p><strong>Mastered:</strong> {TIER_META.mastered.hint}</p>
                        <p><strong>Practicing:</strong> {TIER_META.practicing.hint}</p>
                        <p><strong>Learning:</strong> {TIER_META.learning.hint}</p>
                    </div>
                )}

                <div className="pairs-modal-controls">
                    <div className="pairs-filter-tabs" role="tablist" aria-label="Filter drug pairs by mastery status">
                        {[
                            ["all", `All (${counts.all})`],
                            ["mastered", `Mastered (${counts.mastered})`],
                            ["practicing", `Practicing (${counts.practicing})`],
                            ["learning", `Learning (${counts.learning})`]
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={activeFilter === key}
                                className={`pairs-filter-tab tier-${key} ${activeFilter === key ? "active" : ""}`}
                                onClick={() => { playNavTapSound(); setActiveFilter(key); }}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="pairs-zone-filter-tabs" role="tablist" aria-label="Filter drug pairs by zone">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={selectedZone === "all"}
                            className={`pairs-zone-tab ${selectedZone === "all" ? "active" : ""}`}
                            onClick={() => { playNavTapSound(); setSelectedZone("all"); }}
                        >
                            All Zones
                        </button>
                        {curriculumZones.map((zone) => {
                            const zoneVal = String(zone.zoneNumber);
                            return (
                                <button
                                    key={zone.unitId}
                                    type="button"
                                    role="tab"
                                    aria-selected={selectedZone === zoneVal}
                                    className={`pairs-zone-tab ${selectedZone === zoneVal ? "active" : ""}`}
                                    onClick={() => { playNavTapSound(); setSelectedZone(zoneVal); }}
                                >
                                    {`Zone ${zone.zoneNumber}: ${zone.zoneName}`}
                                </button>
                            );
                        })}
                    </div>

                    <div className="pairs-search-box">
                        <Search size={15} aria-hidden="true" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search a medication or use…"
                            aria-label="Search LASA drug pairs"
                        />
                        {search && (
                            <button type="button" className="pairs-search-clear" aria-label="Clear search" onClick={() => setSearch("")}>
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>

                <div className="pairs-modal-list" role="list">
                    {filteredPairs.length === 0 ? (
                        <p className="pairs-empty-note">No drug pairs match this filter yet.</p>
                    ) : (
                        filteredPairs.map((pair) => {
                            const expanded = expandedId === pair.id;
                            return (
                                <article
                                    key={pair.id}
                                    role="listitem"
                                    className={`pairs-list-item ${expanded ? "is-expanded" : ""}`}
                                >
                                    <button
                                        type="button"
                                        className="pairs-item-trigger"
                                        aria-expanded={expanded}
                                        onClick={() => {
                                            playNavTapSound();
                                            setExpandedId((prev) => (prev === pair.id ? null : pair.id));
                                        }}
                                    >
                                        <span className="pairs-item-main">
                                            <span className="pairs-item-names">
                                                <TallManText name={pair.drugA?.tallManName} />
                                                <span className="pairs-swap-arrow" aria-hidden="true">↔</span>
                                                <TallManText name={pair.drugB?.tallManName} />
                                            </span>
                                            {pair.zoneMeta && (
                                                <span className="pairs-zone-subtag">{pair.zoneMeta.badgeLabel}</span>
                                            )}
                                        </span>
                                        <span className="pairs-item-right">
                                            <span className={`pairs-tier-pill tier-${pair.tier}`}>{TIER_META[pair.tier].label}</span>
                                            <ChevronDown size={16} className={`pairs-chevron ${expanded ? "is-open" : ""}`} aria-hidden="true" />
                                        </span>
                                    </button>

                                    {expanded && (
                                        <div className="pairs-item-detail">
                                            {pair.zoneMeta && (
                                                <span className="pairs-detail-location">{pair.zoneMeta.detailLabel}</span>
                                            )}
                                            <div className="pairs-drug-uses">
                                                <div className="pairs-drug-chip">
                                                    <div>
                                                        <strong><TallManText name={pair.drugA?.tallManName} /></strong>
                                                        <span className="pairs-chip-class-row">
                                                            <span>{pair.drugA?.classOrIndication || "Medication"}</span>
                                                            {pair.drugA?.classOrIndication && (
                                                                <TermInfoBadge term={pair.drugA.classOrIndication} />
                                                            )}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={`pairs-speak-btn ${speakingDrug === pair.drugA?.tallManName ? "speaking" : ""}`}
                                                        aria-label={`Pronounce ${pair.drugA?.tallManName}`}
                                                        onClick={(event) => handleSpeak(event, pair.drugA?.tallManName)}
                                                    >
                                                        <Volume2 size={14} />
                                                    </button>
                                                </div>
                                                <div className="pairs-drug-chip">
                                                    <div>
                                                        <strong><TallManText name={pair.drugB?.tallManName} /></strong>
                                                        <span className="pairs-chip-class-row">
                                                            <span>{pair.drugB?.classOrIndication || "Medication"}</span>
                                                            {pair.drugB?.classOrIndication && (
                                                                <TermInfoBadge term={pair.drugB.classOrIndication} />
                                                            )}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={`pairs-speak-btn ${speakingDrug === pair.drugB?.tallManName ? "speaking" : ""}`}
                                                        aria-label={`Pronounce ${pair.drugB?.tallManName}`}
                                                        onClick={(event) => handleSpeak(event, pair.drugB?.tallManName)}
                                                    >
                                                        <Volume2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="pairs-detail-summary">
                                                {pair.riskSummary}
                                                <TermInfoBadge text={pair.riskSummary} maxTerms={2} />
                                            </p>
                                        </div>
                                    )}
                                </article>
                            );
                        })
                    )}
                </div>
            </section>
        </div>
    );
}
