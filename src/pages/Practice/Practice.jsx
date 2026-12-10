import AppIcon from "../../components/icons/AppIcon.jsx";
import dailyReviewIcon from "../../assets/practice-icons/daily-review.png";
import weaknessRepairIcon from "../../assets/practice-icons/weakness-repair.png";
import rapidReflexIcon from "../../assets/practice-icons/rapid-reflex.png";
import earTrainingIcon from "../../assets/practice-icons/ear-training.png";
import pairsReferenceIcon from "../../assets/practice-icons/pairs-reference.png";
import { playNavTapSound } from "../../utils/uiSfx.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowDown, ArrowRight, Check, Clock, RotateCcw, Search, ShieldCheck, X, Zap } from "lucide-react";
import HubHero from "../../components/HubHero/HubHero.jsx";
import LasaPairCard from "../../components/LasaPairCard/LasaPairCard.jsx";
import RapidReflexDrill from "../../components/PracticeArena/RapidReflexDrill.jsx";
import EarTrainingDrill from "../../components/PracticeArena/EarTrainingDrill.jsx";
import PracticeScopeSelector from "../../components/PracticeArena/PracticeScopeSelector.jsx";
import PracticeModalDialog from "../../components/PracticeArena/PracticeModalDialog.jsx";
import { filterUnlockedPairsByScope } from "../../components/PracticeArena/practiceScopeUtils.js";
import TermInfoBadge from "../../components/TermInfoBadge/TermInfoBadge.jsx";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { allLevels } from "../../data/levels/index.js";
import { getCurrentUser, getMasteredPairsCount, isDailyReviewCompletedToday } from "../../services/userService.js";
import {
    buildDailyReviewCopy,
    buildPracticeLaunchRoute,
    buildRapidReflexCopy,
    buildSmartRepairBadgeLabel,
    buildSmartRepairInfoTerms,
    computePracticeScheduleSnapshot,
    computeScopedSmartRepairStats,
    normalizePairId
} from "../../utils/practiceScheduleUtils.js";
import {
    getAllLasaEntries,
    getLasaCurriculumZones,
    getLasaStageFilters,
    getPairZoneStageMeta,
    filterLasaEntriesByZone
} from "../../services/drugService.js";
import "./Practice.css";

const QUESTION_TO_LASA_MAP = (() => {
    const map = new Map();
    for (const lvl of allLevels || []) {
        for (const q of lvl?.questions || []) {
            if (q?.id && q?.lasaId) {
                map.set(q.id, q.lasaId);
            }
        }
    }
    return map;
})();

function readReflexBest(userId) {
    try {
        return Math.max(0, Number(localStorage.getItem(`lasa_rapid_reflex_best_${userId || "guest"}`) || 0) || 0);
    } catch {
        return 0;
    }
}

function Practice() {
    const navigate = useNavigate();
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const [lasaPairs, setLasaPairs] = useState([]);
    const [smartZone, setSmartZone] = useState("all");
    const [smartStage, setSmartStage] = useState("all");
    const [selectedZone, setSelectedZone] = useState("all");
    const [selectedStage, setSelectedStage] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeDrill, setActiveDrill] = useState(null); // "daily" | "smart" | "reflex" | "ear" | null
    const [dailyPairPreview, setDailyPairPreview] = useState(false);
    const [smartPairPreview, setSmartPairPreview] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());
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
        const handleUpdate = (event) => {
            if (isMounted) {
                setUser(event.detail?.user || null);
                setNowMs(Date.now());
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUpdate);
        loadHubData();
        return () => { isMounted = false; window.removeEventListener("duoclongo:user-updated", handleUpdate); };
    }, []);

    const refStageFilters = useMemo(() => getLasaStageFilters(selectedZone), [selectedZone]);

    const { pairs: smartScopedPairs, scopeLabel: smartScopeLabel, scope: smartPracticeScope } = useMemo(
        () => filterUnlockedPairsByScope(lasaPairs, user, smartZone, smartStage),
        [lasaPairs, user, smartZone, smartStage]
    );
    const filteredPairs = useMemo(
        () => filterLasaEntriesByZone(lasaPairs, searchQuery, selectedZone, selectedStage),
        [lasaPairs, searchQuery, selectedZone, selectedStage]
    );

    const activeZone = curriculumZones.find((zone) => String(zone.zoneNumber) === String(selectedZone)) || null;
    const activeStageObj = selectedStage === "all"
        ? null
        : refStageFilters.find((s) => String(s.stageNumber) === String(selectedStage)) || null;

    const today = useLocalToday();
    const scheduleSnapshot = useMemo(
        () => computePracticeScheduleSnapshot(user, nowMs),
        [user, nowMs]
    );
    const {
        dueLasaIds,
        dueCount,
        mistakesCount,
        totalTrackedPairs
    } = scheduleSnapshot;

    useEffect(() => {
        if (scheduleSnapshot.nextUpcomingDueAt === null) return undefined;
        const intervalMs = scheduleSnapshot.needsFastTick ? 1000 : 30_000;
        const timerId = window.setInterval(() => {
            setNowMs(Date.now());
        }, intervalMs);
        return () => window.clearInterval(timerId);
    }, [scheduleSnapshot.nextUpcomingDueAt, scheduleSnapshot.needsFastTick]);

    const masteredCount = getMasteredPairsCount(user);
    const practiceCompletedCount = user?.practice_sessions_completed || 0;
    const reflexBestScore = readReflexBest(user?.id);
    const dailyReviewCompletedToday = isDailyReviewCompletedToday(user, today);
    const currentHearts = user?.hearts ?? 5;
    const needsHeartRecovery = currentHearts < 5;

    const dailyCopy = useMemo(
        () => buildDailyReviewCopy({ dueCount, completedToday: dailyReviewCompletedToday }),
        [dueCount, dailyReviewCompletedToday]
    );
    const reflexCopy = useMemo(
        () => buildRapidReflexCopy(reflexBestScore),
        [reflexBestScore]
    );
    const smartRepairBadgeLabel = useMemo(
        () => buildSmartRepairBadgeLabel({ mistakesCount, dueCount, totalTrackedPairs }),
        [mistakesCount, dueCount, totalTrackedPairs]
    );
    const smartRepairInfoTerms = useMemo(
        () => buildSmartRepairInfoTerms(scheduleSnapshot),
        [scheduleSnapshot]
    );
    const smartScopedStats = useMemo(
        () => computeScopedSmartRepairStats({
            scopedPairs: smartScopedPairs,
            user,
            questionToLasaMap: QUESTION_TO_LASA_MAP,
            isAllUnlocked: smartZone === "all" && smartStage === "all",
            now: nowMs
        }),
        [smartScopedPairs, user, smartZone, smartStage, nowMs]
    );

    const smartLaunchRoute = buildPracticeLaunchRoute({
        mode: "smart",
        zone: smartZone,
        stage: smartStage,
        pairPreview: smartPairPreview
    });
    const dailyLaunchRoute = buildPracticeLaunchRoute({
        mode: "daily",
        pairPreview: dailyPairPreview
    });

    const handleCloseDrill = useCallback(() => setActiveDrill(null), []);
    const handleDrillUserUpdate = useCallback((updated) => {
        if (updated) {
            setUser(updated);
            setNowMs(Date.now());
        }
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
                <span className="hub-kpi-chip">Ready to Review <strong>{dueCount}</strong></span>
                <span className="hub-kpi-chip">Missed <strong>{mistakesCount}</strong></span>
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
                        <h3 className="remediation-alert-title">Out of Hearts (0/5)</h3>
                        <p className="remediation-alert-desc">
                            Finish any drill below to restore <strong>+1 Heart</strong> (plus <strong>+10 Diamonds</strong> on your first 5 drills today).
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
                </div>

                <div
                    className={`practice-daily-review-card duo-card${dailyReviewCompletedToday ? " is-completed" : ""}`}
                    data-testid="short-daily-review-card"
                >
                    <div className="practice-daily-review-main">
                        <img
                            src={dailyReviewIcon}
                            alt=""
                            aria-hidden="true"
                            width={56}
                            height={56}
                            draggable="false"
                            className="practice-mode-cartoon-icon is-daily"
                        />
                        <div className="practice-daily-review-copy">
                            <div className="practice-daily-review-top">
                                <span
                                    className={`practice-mode-badge ${dailyReviewCompletedToday ? "badge-daily-done" : "badge-daily"}`}
                                    data-testid={dailyReviewCompletedToday ? "daily-review-completed-badge" : "daily-review-ready-badge"}
                                >
                                    {dailyReviewCompletedToday ? (
                                        <>
                                            <Check size={13} strokeWidth={2.8} aria-hidden="true" />
                                            <span>{dailyCopy.badgeText}</span>
                                        </>
                                    ) : (
                                        <span>{dailyCopy.badgeText}</span>
                                    )}
                                </span>
                            </div>
                            <h3 className="practice-mode-title">Short Daily Review</h3>
                            <p className="practice-mode-desc">
                                {dailyCopy.descriptionText}
                            </p>
                        </div>
                    </div>

                    {dailyReviewCompletedToday ? (
                        <button
                            type="button"
                            disabled
                            data-testid="daily-review-completed-btn"
                            className="duo-button duo-button-secondary practice-daily-review-cta is-completed"
                        >
                            <Check size={16} strokeWidth={2.8} />
                            <span>Completed for Today</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            data-testid="start-daily-review-btn"
                            onClick={() => {
                                playNavTapSound();
                                setDailyPairPreview(false);
                                setActiveDrill("daily");
                            }}
                            className="duo-button duo-button-primary practice-daily-review-cta"
                        >
                            <span>START SHORT DAILY REVIEW</span>
                            <ArrowRight size={17} />
                        </button>
                    )}
                </div>

                <div className="practice-modes-grid">
                    {/* Mode 1: Smart Weakness Repair */}
                    <div className={`practice-mode-card due-mode duo-card ${dueCount > 0 || mistakesCount > 0 ? "mode-recommended" : ""}`}>
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <img
                                    src={weaknessRepairIcon}
                                    alt=""
                                    aria-hidden="true"
                                    width={60}
                                    height={60}
                                    draggable="false"
                                    className="practice-mode-cartoon-icon"
                                />
                                <span
                                    className={`practice-mode-badge ${dueCount > 0 || mistakesCount > 0 ? "badge-due" : "badge-clean"}`}
                                    data-testid="smart-repair-status-badge"
                                >
                                    <span>{smartRepairBadgeLabel}</span>
                                    <TermInfoBadge
                                        terms={smartRepairInfoTerms}
                                        heading="How It Works"
                                        maxTerms={3}
                                        label="Explain Missed Questions, Ready to Review, and your live schedule"
                                    />
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Smart Weakness Repair</h3>
                                <p className="practice-mode-desc">
                                    Focuses on missed questions and ready pairs across Look-Alike, Sound-Alike, and Tall Man checks (6 questions).
                                </p>
                                <div
                                    className={`practice-schedule-strip is-${scheduleSnapshot.statusKind}`}
                                    data-testid="smart-repair-schedule-strip"
                                >
                                    <Clock size={14} aria-hidden="true" />
                                    <span>{scheduleSnapshot.scheduleSummaryLine}</span>
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            data-testid="launch-smart-repair-btn"
                            onClick={() => {
                                playNavTapSound();
                                setSmartPairPreview(false);
                                setActiveDrill("smart");
                            }}
                            className="duo-button duo-button-primary practice-mode-action-btn"
                        >
                            <span>START SMART REPAIR</span>
                            <ArrowRight size={18} />
                        </button>
                    </div>

                    {/* Mode 2: Tall Man Rapid Reflex */}
                    <div className="practice-mode-card reflex-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <img
                                    src={rapidReflexIcon}
                                    alt=""
                                    aria-hidden="true"
                                    width={60}
                                    height={60}
                                    draggable="false"
                                    className="practice-mode-cartoon-icon"
                                />
                                <span className="practice-mode-badge badge-reflex" data-testid="rapid-reflex-badge">
                                    {reflexCopy.badgeText}
                                </span>
                            </div>
                            <div className="practice-mode-info">
                                <h3 className="practice-mode-title">Tall Man Rapid Reflex</h3>
                                <p className="practice-mode-desc">
                                    {reflexCopy.descriptionText}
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
                            <span>{reflexCopy.ctaText}</span>
                            <Zap size={17} />
                        </button>
                    </div>

                    {/* Mode 3: Sound-Alike Ear Training */}
                    <div className="practice-mode-card audio-mode duo-card">
                        <div className="practice-card-top">
                            <div className="practice-card-header-row">
                                <img
                                    src={earTrainingIcon}
                                    alt=""
                                    aria-hidden="true"
                                    width={60}
                                    height={60}
                                    draggable="false"
                                    className="practice-mode-cartoon-icon"
                                />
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
                                <img
                                    src={pairsReferenceIcon}
                                    alt=""
                                    aria-hidden="true"
                                    width={60}
                                    height={60}
                                    draggable="false"
                                    className="practice-mode-cartoon-icon"
                                />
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
                        const normalizedId = normalizePairId(pair.id);
                        const srsRecord = user?.srs_records?.[normalizedId] || user?.srs_records?.[pair.id] || null;
                        const isDue = srsRecord ? dueLasaIds.has(normalizePairId(srsRecord.lasaId || pair.id)) : false;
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

            <PracticeModalDialog
                open={activeDrill === "daily"}
                onClose={handleCloseDrill}
                labelledBy="daily-review-modal-title"
                testId="daily-review-briefing-modal"
            >
                <div className="practice-smart-modal-head">
                    <div>
                        <span className="practice-smart-eyebrow">SHORT DAILY REVIEW</span>
                        <h1 id="daily-review-modal-title" className="practice-smart-title">
                            Ready for Today&apos;s 5-Question Check?
                        </h1>
                        <p className="practice-smart-sub">
                            {dueCount > 0
                                ? `5 quick questions from your ${dueCount} ready ${dueCount === 1 ? "pair" : "pairs"}, missed items first.`
                                : "5 quick questions from your unlocked LASA pairs to keep your recall sharp."}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="practice-smart-close"
                        aria-label="Close Short Daily Review briefing"
                        onClick={() => { playNavTapSound(); handleCloseDrill(); }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="practice-briefing-grid" aria-label="Session overview">
                    <div className="practice-briefing-tile">
                        <span className="practice-briefing-label">Round Length</span>
                        <strong className="practice-briefing-value">5 Questions</strong>
                    </div>
                    <div className="practice-briefing-tile">
                        <span className="practice-briefing-label">Estimated Time</span>
                        <strong className="practice-briefing-value">~1 minute</strong>
                    </div>
                    <div className="practice-briefing-tile practice-briefing-tile-wide">
                        <span className="practice-briefing-label">What You&apos;ll Practice</span>
                        <strong className="practice-briefing-value">
                            Visual Tall Man spelling &amp; look-alike partner checks
                        </strong>
                    </div>
                    <div className="practice-briefing-tile practice-briefing-tile-wide">
                        <span className="practice-briefing-label">Rules &amp; Rewards</span>
                        <ul className="practice-briefing-chips" aria-label="Rules and rewards">
                            <li className="practice-briefing-chip is-safe">
                                <ShieldCheck size={14} aria-hidden="true" />
                                <span>No Hearts lost</span>
                            </li>
                            {dueCount > 0 && (
                                <li className="practice-briefing-chip">
                                    <span>Counts toward {dueCount} ready</span>
                                </li>
                            )}
                            {needsHeartRecovery && (
                                <li className="practice-briefing-chip is-safe">
                                    <span>+1 Heart restored</span>
                                </li>
                            )}
                            <li className="practice-briefing-chip is-reward">
                                <span>+10 💎 daily bonus</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <label className="practice-preview-toggle-card" data-testid="daily-pair-preview-toggle">
                    <div className="practice-preview-toggle-copy">
                        <div className="practice-preview-toggle-head">
                            <span className="practice-preview-toggle-title">Pair Preview</span>
                            <span className={`practice-preview-state-pill${dailyPairPreview ? " is-on" : ""}`}>
                                {dailyPairPreview ? "ON" : "OFF"}
                            </span>
                        </div>
                        <p className="practice-preview-toggle-desc">
                            Briefly study the side-by-side Tall Man spelling contrast before answering (helpful for tricky pairs; keep OFF for pure memory recall).
                        </p>
                    </div>
                    <span className="practice-switch-control">
                        <input
                            type="checkbox"
                            role="switch"
                            aria-label="Pair Preview for Short Daily Review"
                            checked={dailyPairPreview}
                            onChange={(event) => {
                                playNavTapSound();
                                setDailyPairPreview(event.target.checked);
                            }}
                        />
                        <span className="practice-switch-track" aria-hidden="true">
                            <span className="practice-switch-thumb" />
                        </span>
                    </span>
                </label>

                <div className="practice-smart-actions">
                    <button
                        type="button"
                        className="duo-button duo-button-secondary"
                        onClick={() => { playNavTapSound(); handleCloseDrill(); }}
                    >
                        <span>Cancel</span>
                    </button>
                    <button
                        type="button"
                        autoFocus
                        data-testid="daily-review-begin-btn"
                        className="duo-button duo-button-primary"
                        onClick={() => {
                            playNavTapSound();
                            handleCloseDrill();
                            navigate(dailyLaunchRoute);
                        }}
                    >
                        <span>Begin 5-Question Review</span>
                        <ArrowRight size={17} />
                    </button>
                </div>
            </PracticeModalDialog>

            <PracticeModalDialog
                open={activeDrill === "smart"}
                onClose={handleCloseDrill}
                labelledBy="smart-repair-modal-title"
                testId="smart-repair-setup-modal"
            >
                <div className="practice-smart-modal-head">
                    <div>
                        <span className="practice-smart-eyebrow">SMART WEAKNESS REPAIR</span>
                        <h1 id="smart-repair-modal-title" className="practice-smart-title">Choose Scope &amp; Session Summary</h1>
                        <p className="practice-smart-sub">
                            Focuses on missed and ready pairs in {smartScopeLabel} ({smartScopedPairs.length} unlocked {smartScopedPairs.length === 1 ? "pair" : "pairs"}).
                        </p>
                    </div>
                    <button
                        type="button"
                        className="practice-smart-close"
                        aria-label="Close Smart Weakness Repair setup"
                        onClick={() => { playNavTapSound(); handleCloseDrill(); }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <PracticeScopeSelector
                    scope={smartPracticeScope}
                    zoneValue={smartZone}
                    stageValue={smartStage}
                    pairCount={smartScopedPairs.length}
                    onChangeZone={setSmartZone}
                    onChangeStage={setSmartStage}
                />

                <div className="practice-smart-briefing" data-testid="smart-repair-briefing-summary">
                    <div className="practice-smart-briefing-head">
                        <span className="practice-briefing-label">In This Round ({smartScopeLabel})</span>
                        <strong className="practice-smart-briefing-status">
                            {smartScopedStats.scopedHasPriorityItems ? (
                                <>
                                    {smartScopedStats.scopedMistakesCount > 0
                                        ? `${smartScopedStats.scopedMistakesCount} missed ${smartScopedStats.scopedMistakesCount === 1 ? "question" : "questions"}`
                                        : ""}
                                    {smartScopedStats.scopedMistakesCount > 0 && smartScopedStats.scopedDueCount > 0 ? " · " : ""}
                                    {smartScopedStats.scopedDueCount > 0
                                        ? `${smartScopedStats.scopedDueCount} ready ${smartScopedStats.scopedDueCount === 1 ? "pair" : "pairs"} queued first`
                                        : ""}
                                </>
                            ) : (
                                `All caught up in this scope — pulls 6 mixed refresher questions from ${smartScopedPairs.length} unlocked ${smartScopedPairs.length === 1 ? "pair" : "pairs"}`
                            )}
                        </strong>
                    </div>
                    <ul className="practice-briefing-chips" aria-label="Session details">
                        <li className="practice-briefing-chip">6 questions</li>
                        <li className="practice-briefing-chip">~1–2 min</li>
                        <li className="practice-briefing-chip">Look-Alike, Sound-Alike &amp; Tall Man</li>
                        <li className="practice-briefing-chip is-safe">
                            <ShieldCheck size={14} aria-hidden="true" />
                            <span>No Hearts lost</span>
                        </li>
                        {needsHeartRecovery ? (
                            <li className="practice-briefing-chip is-safe">+1 Heart restored</li>
                        ) : (
                            <li className="practice-briefing-chip is-reward">+10 💎 (first 5/day)</li>
                        )}
                    </ul>
                </div>

                <label className="practice-preview-toggle-card" data-testid="smart-pair-preview-toggle">
                    <div className="practice-preview-toggle-copy">
                        <div className="practice-preview-toggle-head">
                            <span className="practice-preview-toggle-title">Pair Preview</span>
                            <span className={`practice-preview-state-pill${smartPairPreview ? " is-on" : ""}`}>
                                {smartPairPreview ? "ON" : "OFF"}
                            </span>
                        </div>
                        <p className="practice-preview-toggle-desc">
                            Briefly study the side-by-side Tall Man spelling contrast before answering (helpful for tricky pairs; keep OFF for pure memory recall).
                        </p>
                    </div>
                    <span className="practice-switch-control">
                        <input
                            type="checkbox"
                            role="switch"
                            aria-label="Pair Preview for Smart Weakness Repair"
                            checked={smartPairPreview}
                            onChange={(event) => {
                                playNavTapSound();
                                setSmartPairPreview(event.target.checked);
                            }}
                        />
                        <span className="practice-switch-track" aria-hidden="true">
                            <span className="practice-switch-thumb" />
                        </span>
                    </span>
                </label>

                <div className="practice-smart-actions">
                    <button
                        type="button"
                        className="duo-button duo-button-secondary"
                        onClick={() => { playNavTapSound(); handleCloseDrill(); }}
                    >
                        <span>Cancel</span>
                    </button>
                    <button
                        type="button"
                        data-testid="smart-repair-launch-btn"
                        className="duo-button duo-button-primary"
                        onClick={() => {
                            playNavTapSound();
                            handleCloseDrill();
                            navigate(smartLaunchRoute);
                        }}
                    >
                        <span>Begin 6-Question Repair</span>
                        <ArrowRight size={17} />
                    </button>
                </div>
            </PracticeModalDialog>

            {activeDrill === "reflex" && (
                <RapidReflexDrill
                    pairs={lasaPairs}
                    user={user}
                    onClose={handleCloseDrill}
                    onCompleteUpdate={handleDrillUserUpdate}
                />
            )}

            {activeDrill === "ear" && (
                <EarTrainingDrill
                    pairs={lasaPairs}
                    user={user}
                    onClose={handleCloseDrill}
                    onCompleteUpdate={handleDrillUserUpdate}
                />
            )}
        </div>
    );
}

export default Practice;
