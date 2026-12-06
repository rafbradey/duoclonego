import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { getClinicalPropAsset } from "../../config/propAssets.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowDown, ArrowRight, RotateCcw, Search, X, Zap } from "lucide-react";
import HubHero from "../../components/HubHero/HubHero.jsx";
import LasaPairCard from "../../components/LasaPairCard/LasaPairCard.jsx";
import RapidReflexDrill from "../../components/PracticeArena/RapidReflexDrill.jsx";
import EarTrainingDrill from "../../components/PracticeArena/EarTrainingDrill.jsx";
import TermInfoBadge from "../../components/TermInfoBadge/TermInfoBadge.jsx";
import { getCurrentUser, getDueSrsPairs, getMasteredPairsCount } from "../../services/userService.js";
import {
    getAllLasaEntries,
    getLasaCurriculumZones,
    getLasaStageFilters,
    getPairZoneStageMeta,
    filterLasaEntriesByZone
} from "../../services/drugService.js";
import "./Practice.css";

function readReflexBest(userId) {
    try {
        return Math.max(0, Number(localStorage.getItem(`lasa_rapid_reflex_best_${userId || "guest"}`) || 0) || 0);
    } catch {
        return 0;
    }
}

function Practice() {
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const [lasaPairs, setLasaPairs] = useState([]);
    const [arenaZone, setArenaZone] = useState("all");
    const [arenaStage, setArenaStage] = useState("all");
    const [selectedZone, setSelectedZone] = useState("all");
    const [selectedStage, setSelectedStage] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeDrill, setActiveDrill] = useState(null); // "reflex" | "ear" | null
    const [loading, setLoading] = useState(true);
    const referenceDeckRef = useRef(null);
    const searchInputRef = useRef(null);
    const curriculumZones = getLasaCurriculumZones();

    useEffect(() => {
        let isMounted = true;
        async function loadHubData() {
            setLoading(true);
            try {
                const [userData, entries] = await Promise.all([
                    getCurrentUser(),
                    getAllLasaEntries()
                ]);
                if (isMounted) {
                    setUser(userData);
                    setLasaPairs(entries || []);
                    setLoading(false);
                }
            } catch (err) {
                console.error("Failed to load practice hub data:", err);
                if (isMounted) setLoading(false);
            }
        }
        const handleUpdate = (event) => { if (isMounted) setUser(event.detail?.user || null); };
        window.addEventListener("duoclongo:user-updated", handleUpdate);
        loadHubData();
        return () => { isMounted = false; window.removeEventListener("duoclongo:user-updated", handleUpdate); };
    }, []);

    const arenaStages = useMemo(() => getLasaStageFilters(arenaZone), [arenaZone]);
    const refStageFilters = useMemo(() => getLasaStageFilters(selectedZone), [selectedZone]);

    const scopedArenaPairs = useMemo(
        () => filterLasaEntriesByZone(lasaPairs, "", arenaZone, arenaStage),
        [lasaPairs, arenaZone, arenaStage]
    );
    const filteredPairs = useMemo(
        () => filterLasaEntriesByZone(lasaPairs, searchQuery, selectedZone, selectedStage),
        [lasaPairs, searchQuery, selectedZone, selectedStage]
    );

    const activeZone = curriculumZones.find((zone) => String(zone.zoneNumber) === String(selectedZone)) || null;
    const activeStageObj = selectedStage === "all"
        ? null
        : refStageFilters.find((s) => String(s.stageNumber) === String(selectedStage)) || null;

    const activeArenaZoneObj = curriculumZones.find((zone) => String(zone.zoneNumber) === String(arenaZone)) || null;
    const activeArenaStageObj = arenaStage === "all"
        ? null
        : arenaStages.find((s) => String(s.stageNumber) === String(arenaStage)) || null;
    const arenaScopeLabel = [
        activeArenaZoneObj ? `Zone ${activeArenaZoneObj.zoneNumber}: ${activeArenaZoneObj.zoneName}` : "All Zones",
        activeArenaStageObj ? activeArenaStageObj.label : null
    ].filter(Boolean).join(" · ");

    const duePairs = getDueSrsPairs(user);
    const dueLasaIds = new Set(duePairs.map((p) => p.lasaId));
    const dueCount = duePairs.length;
    const masteredCount = getMasteredPairsCount(user);
    const mistakesCount = user?.mistakes_queue?.length || 0;
    const practiceCompletedCount = user?.practice_sessions_completed || 0;
    const reflexBestScore = readReflexBest(user?.id);

    const smartRouteParams = new URLSearchParams({ mode: "smart" });
    if (arenaZone !== "all") smartRouteParams.set("zone", arenaZone);
    if (arenaStage !== "all") smartRouteParams.set("stage", arenaStage);
    const smartLaunchRoute = `/lesson/practice?${smartRouteParams.toString()}`;

    const handleCloseDrill = useCallback(() => setActiveDrill(null), []);
    const handleDrillUserUpdate = useCallback((updated) => {
        if (updated) setUser(updated);
    }, []);

    const handleBrowseDeckClick = () => {
        playNavTapSound();
        referenceDeckRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => {
            searchInputRef.current?.focus();
        }, 320);
    };

    if (loading) {
        return (
            <div className="practice-hub-container">
                <div className="body-text-muted" style={{ padding: "3rem 0", textAlign: "center" }}>
                    Loading Practice Hub...
                </div>
            </div>
        );
    }

    return (
        <div className="practice-hub-container">
            {shouldShowGuide({ user, guideId: "practice_hub", modalOpen: guideModalOpen || Boolean(activeDrill), loading }) && (
                <ContextualGuide key={user.id} guideId="practice_hub" steps={CONTEXTUAL_GUIDES.practice_hub} />
            )}

            {/* Header Section */}
            <HubHero zoneKey="shelving" eyebrow="PRACTICE ARENA" title="Practice Hub" subtitle="Build rapid recognition and ear precision across Look-Alike and Sound-Alike pairs—zero Hearts lost." iconName="practice" pillyExpression="thinking" accentColor="#488bd6">
                <span className="hub-kpi-chip">Due Today <strong>{dueCount}</strong></span>
                <span className="hub-kpi-chip">Mistakes <strong>{mistakesCount}</strong></span>
                <span className="hub-kpi-chip">Mastered <strong>{masteredCount}</strong></span>
                <span className="hub-kpi-chip">Reviews Finished <strong>{practiceCompletedCount}</strong></span>
            </HubHero>

            {/* Stamina Recovery Banner when hearts === 0 */}
            {(user?.hearts ?? 5) === 0 && (
                <section className="practice-remediation-alert-banner" aria-label="Stamina Recovery Notice">
                    <div className="remediation-alert-icon-box">
                        <RotateCcw size={26} />
                    </div>
                    <div className="remediation-alert-content">
                        <h3 className="remediation-alert-title">Stamina Depleted (0/5 Hearts) — Remediation Unlocks Progression</h3>
                        <p className="remediation-alert-desc">
                            Finish any drill below to restore <strong>+1 Heart</strong> (unlimited). Your first 5 reviews each day also award <strong>+10 Diamonds!</strong>
                        </p>
                    </div>
                    <Link
                        to={mistakesCount > 0 ? "/lesson/practice?mode=mistakes" : smartLaunchRoute}
                        className="duo-button duo-button-primary remediation-alert-action-btn"
                    >
                        <span>START REMEDIATION</span>
                        <ArrowRight size={16} />
                    </Link>
                </section>
            )}

            {/* Practice Arena Section */}
            <section data-guide-target="practice-modes" className="practice-modes-section">
                <div className="practice-arena-header-row">
                    <h2 className="practice-section-heading">
                        <span className="practice-arena-heading-badge" aria-hidden="true">
                            <Zap size={17} strokeWidth={2.5} />
                        </span>
                        <span>Training Arena · 4 Modes</span>
                    </h2>

                    <div className="practice-arena-scope" aria-label="Scope practice drills by Zone and Stage">
                        <label className="practice-scope-field">
                            <span>Zone</span>
                            <select
                                value={arenaZone}
                                onChange={(event) => {
                                    playNavTapSound();
                                    setArenaZone(event.target.value);
                                    setArenaStage("all");
                                }}
                                aria-label="Filter training modes by Zone"
                            >
                                <option value="all">All Zones (50 Pairs)</option>
                                {curriculumZones.map((zone) => (
                                    <option key={zone.unitId} value={String(zone.zoneNumber)}>
                                        {`Zone ${zone.zoneNumber}: ${zone.zoneName}`}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="practice-scope-field">
                            <span>Stage</span>
                            <select
                                value={arenaStage}
                                onChange={(event) => {
                                    playNavTapSound();
                                    setArenaStage(event.target.value);
                                }}
                                aria-label="Filter training modes by Stage"
                            >
                                <option value="all">All Stages</option>
                                {arenaStages.map((st) => (
                                    <option key={st.levelId} value={String(st.stageNumber)}>
                                        {st.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <span className="practice-scope-count-pill">{scopedArenaPairs.length} pairs ready</span>
                    </div>
                </div>

                <div className="practice-modes-grid">
                    {/* Mode 1: Smart Weakness Repair */}
                    <div className={`practice-mode-card due-mode duo-card ${dueCount > 0 || mistakesCount > 0 ? "mode-recommended" : ""}`}>
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-dual">
                                    <div className="practice-mode-icon-pill">
                                        <img src={getClinicalPropAsset("memory_vial")} alt="" className="practice-prop-icon" />
                                    </div>
                                    <img src={getClinicalPropAsset("quarantine_tray")} alt="" className="practice-prop-mini" />
                                </div>
                                <span className={`practice-mode-badge ${dueCount > 0 || mistakesCount > 0 ? "badge-due" : "badge-clean"}`}>
                                    <span>{mistakesCount > 0 ? `${mistakesCount} Mistakes · ${dueCount} Due` : dueCount > 0 ? `${dueCount} Due Today` : "Adaptive SRS · +10 💎"}</span>
                                    {mistakesCount === 0 && dueCount === 0 && (
                                        <TermInfoBadge term="Adaptive SRS" label="Explain Adaptive Spaced Repetition in plain English" />
                                    )}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Smart Weakness Repair</h3>
                                <p className="practice-mode-desc">
                                    Targets your lowest-accuracy and due LASA pairs first using interleaved Look-Alike, Sound-Alike, and Tall Man checks.
                                </p>
                            </div>
                        </div>

                        <Link
                            to={smartLaunchRoute}
                            onClick={() => playNavTapSound()}
                            className="duo-button duo-button-primary practice-mode-action-btn"
                        >
                            <span>START SMART REPAIR</span>
                            <ArrowRight size={18} />
                        </Link>
                    </div>

                    {/* Mode 2: Tall Man Rapid Reflex */}
                    <div className="practice-mode-card reflex-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill reflex-pill">
                                    <Zap size={24} />
                                </div>
                                <span className="practice-mode-badge badge-reflex">
                                    {reflexBestScore > 0 ? `60s Challenge · Best ${reflexBestScore}` : "60s Streak · 2x–4x Combo"}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Tall Man Rapid Reflex</h3>
                                <p className="practice-mode-desc">
                                    Race the 60-second clock! Spot distinguishing capitals, pick official Tall Man spellings, and match look-alike partners to stack combo chimes.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            data-testid="launch-rapid-reflex-btn"
                            onClick={() => {
                                playNavTapSound();
                                setActiveDrill("reflex");
                            }}
                            className="duo-button duo-button-secondary practice-mode-action-btn"
                        >
                            <span>START 60S CHALLENGE</span>
                            <Zap size={17} />
                        </button>
                    </div>

                    {/* Mode 3: Sound-Alike Ear Training */}
                    <div className="practice-mode-card audio-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill audio-pill">
                                    <AppIcon name="audio-wave" size={24} />
                                </div>
                                <span className="practice-mode-badge badge-audio">
                                    <span>HVPT · 4 Neural Voices</span>
                                    <TermInfoBadge term="HVPT" label="Explain HVPT multi-voice ear training in plain English" />
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Sound-Alike Ear Training</h3>
                                <p className="practice-mode-desc">
                                    Hear a spoken medication across rotating voices, pick the exact spelling, and inspect the Tall Man diff reveal.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            data-testid="launch-ear-training-btn"
                            onClick={() => {
                                playNavTapSound();
                                setActiveDrill("ear");
                            }}
                            className="duo-button duo-button-secondary practice-mode-action-btn"
                        >
                            <span>TRAIN YOUR EAR</span>
                            <ArrowRight size={18} />
                        </button>
                    </div>

                    {/* Mode 4: Confusable Pairs Reference */}
                    <div className="practice-mode-card reference-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <div className="practice-mode-icon-pill ref-pill">
                                    <AppIcon name="guidebook" size={24} />
                                </div>
                                <span className="practice-mode-badge badge-ref">{lasaPairs.length} Pairs · 4 Zones</span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Confusable Pairs Reference</h3>
                                <p className="practice-mode-desc">
                                    Browse every Zone and Stage, track mastery tiers, and compare side-by-side medication pronunciations.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleBrowseDeckClick}
                            className="duo-button duo-button-secondary practice-mode-action-btn"
                        >
                            <span>BROWSE REFERENCE DECK</span>
                            <ArrowDown size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {/* LASA Pair Flashcards Reference Browser */}
            <section id="practice-reference-deck" ref={referenceDeckRef} className="practice-reference-section">
                <div className="practice-ref-header-row">
                    <h2 className="practice-section-heading">
                        <AppIcon name="guidebook" size={20} className="text-accent" />
                        <span>Confusable Medication Pairs Reference</span>
                        <TermInfoBadge term="Look-Alike Sound-Alike (LASA)" label="Explain Look-Alike Sound-Alike pairs in plain English" />
                    </h2>

                    <div className="practice-ref-filter-tabs" role="tablist" aria-label="Zone filters">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={selectedZone === "all"}
                            className={`practice-ref-tab ${selectedZone === "all" ? "active" : ""}`}
                            onClick={() => {
                                playNavTapSound();
                                setSelectedZone("all");
                                setSelectedStage("all");
                            }}
                        >
                            All Zones
                        </button>
                        {curriculumZones.map((zone) => {
                            const zoneValue = String(zone.zoneNumber);
                            return (
                                <button
                                    key={zone.unitId}
                                    type="button"
                                    role="tab"
                                    aria-selected={selectedZone === zoneValue}
                                    className={`practice-ref-tab ${selectedZone === zoneValue ? "active" : ""}`}
                                    onClick={() => {
                                        playNavTapSound();
                                        setSelectedZone(zoneValue);
                                        setSelectedStage("all");
                                    }}
                                >
                                    {`Zone ${zone.zoneNumber}: ${zone.zoneName}`}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div data-guide-target="practice-reference-search" className="practice-reference-search" role="search" aria-label="Search medication pairs">
                    <Search size={18} aria-hidden="true" />
                    <input
                        ref={searchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        aria-label="Search LASA pairs by medication or keyword"
                        placeholder="Medication, therapeutic keyword, or citation…"
                    />
                    {searchQuery && <button type="button" onClick={() => { playNavTapSound(); setSearchQuery(""); }} aria-label="Clear search"><X size={18} /></button>}
                </div>

                {/* Coupled Stage Filter Pills */}
                <div className="practice-stage-filter-tabs" role="tablist" aria-label="Stage filters" data-testid="practice-stage-filters">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={selectedStage === "all"}
                        className={`practice-stage-tab ${selectedStage === "all" ? "active" : ""}`}
                        onClick={() => { playNavTapSound(); setSelectedStage("all"); }}
                    >
                        All Stages
                    </button>
                    {refStageFilters.map((st) => {
                        const stageVal = String(st.stageNumber);
                        return (
                            <button
                                key={st.levelId}
                                type="button"
                                role="tab"
                                aria-selected={selectedStage === stageVal}
                                title={st.title}
                                className={`practice-stage-tab ${selectedStage === stageVal ? "active" : ""}`}
                                onClick={() => { playNavTapSound(); setSelectedStage(stageVal); }}
                            >
                                {st.label}
                            </button>
                        );
                    })}
                </div>

                <p className="practice-search-count" role="status" data-testid="practice-search-count">
                    Showing {filteredPairs.length} of {lasaPairs.length} pairs
                    {activeZone ? ` · Zone ${activeZone.zoneNumber}: ${activeZone.zoneName}` : ""}
                    {activeStageObj ? ` · ${activeStageObj.label}` : ""}
                </p>
                {filteredPairs.length === 0 && (
                    <div className="practice-search-empty">
                        <p>No LASA pairs match this filter.</p>
                        <button
                            type="button"
                            className="duo-button duo-button-secondary"
                            onClick={() => {
                                playNavTapSound();
                                setSearchQuery("");
                                setSelectedZone("all");
                                setSelectedStage("all");
                            }}
                        >
                            Clear Search &amp; Filters
                        </button>
                    </div>
                )}
                <div className="practice-pairs-grid">
                    {filteredPairs.map((pair) => {
                        const normalizedId = String(pair.id).replace("-", "_");
                        const srsRecord = user?.srs_records?.[normalizedId] || user?.srs_records?.[pair.id] || null;
                        const isDue = srsRecord ? dueLasaIds.has(srsRecord.lasaId) : false;
                        return (
                            <LasaPairCard
                                key={pair.id}
                                pair={pair}
                                srsRecord={srsRecord}
                                isDue={isDue}
                                zoneMeta={getPairZoneStageMeta(pair.id)}
                                activeStageLabel={activeStageObj ? activeStageObj.label : null}
                            />
                        );
                    })}
                </div>
            </section>

            {activeDrill === "reflex" && (
                <RapidReflexDrill
                    pairs={scopedArenaPairs}
                    scopeLabel={arenaScopeLabel}
                    user={user}
                    onClose={handleCloseDrill}
                    onCompleteUpdate={handleDrillUserUpdate}
                />
            )}

            {activeDrill === "ear" && (
                <EarTrainingDrill
                    pairs={scopedArenaPairs}
                    scopeLabel={arenaScopeLabel}
                    user={user}
                    onClose={handleCloseDrill}
                    onCompleteUpdate={handleDrillUserUpdate}
                />
            )}
        </div>
    );
}

export default Practice;
