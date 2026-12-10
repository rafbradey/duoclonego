import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowDown, ArrowRight, Check, Clock, Search, ShieldCheck, X, Zap } from "lucide-react";
import LasaPairCard from "../../components/LasaPairCard/LasaPairCard.jsx";
import RapidReflexDrill from "../../components/PracticeArena/RapidReflexDrill.jsx";
import EarTrainingDrill from "../../components/PracticeArena/EarTrainingDrill.jsx";
import PracticeScopeSelector from "../../components/PracticeArena/PracticeScopeSelector.jsx";
import PracticeModalDialog from "../../components/PracticeArena/PracticeModalDialog.jsx";
import { filterUnlockedPairsByScope } from "../../components/PracticeArena/practiceScopeUtils.js";
import TermInfoBadge from "../../components/TermInfoBadge/TermInfoBadge.jsx";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { allLevels } from "../../data/levels/index.js";
import { getCurrentUser, getMasteredPairsCount, isDailyReviewCompletedToday } from "../../services/userService.js";
import {
    buildDailyReviewCopy,
    buildPracticeLaunchRoute,
    buildRapidReflexCopy,
    buildSmartRepairBadgeLabel,
    buildSmartRepairInfoTerms,
    computePracticeScheduleSnapshot,
    computeScopedSmartRepairStats
} from "../../utils/practiceScheduleUtils.js";
import {
    getAllLasaEntries,
    getLasaCurriculumZones,
    filterLasaEntriesByZone,
    getPairZoneStageMeta
} from "../../services/drugService.js";
import "../Practice/Practice.css";

const QUESTION_TO_LASA_MAP = (() => {
    const map = new Map();
    for (const lvl of allLevels || []) {
        for (const q of lvl?.questions || []) {
            if (q?.id && q?.lasaId) map.set(q.id, q.lasaId);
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

export default function TestUiPractice() {
    const navigate = useNavigate();
    const today = useLocalToday();
    const referenceDeckRef = useRef(null);
    const searchInputRef = useRef(null);

    const [user, setUser] = useState(null);
    const [lasaPairs, setLasaPairs] = useState([]);
    const [smartZone, setSmartZone] = useState("all");
    const [smartStage, setSmartStage] = useState("all");
    const [selectedZone, setSelectedZone] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeDrill, setActiveDrill] = useState(null);
    const [dailyPairPreview, setDailyPairPreview] = useState(false);
    const [smartPairPreview, setSmartPairPreview] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [loading, setLoading] = useState(true);

    const curriculumZones = getLasaCurriculumZones();

    useEffect(() => {
        let mounted = true;
        Promise.all([getCurrentUser(), getAllLasaEntries()])
            .then(([u, entries]) => {
                if (mounted) {
                    setUser(u);
                    setLasaPairs(entries || []);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setLoading(false);
            });
        const onUpdate = (e) => {
            if (mounted && e.detail?.user) {
                setUser(e.detail.user);
                setNowMs(Date.now());
            }
        };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, []);

    const scheduleSnapshot = useMemo(() => computePracticeScheduleSnapshot(user, nowMs), [user, nowMs]);
    const { dueCount, mistakesCount, totalTrackedPairs } = scheduleSnapshot;

    useEffect(() => {
        if (scheduleSnapshot.nextUpcomingDueAt === null) return undefined;
        const intervalMs = scheduleSnapshot.needsFastTick ? 1000 : 30_000;
        const timerId = window.setInterval(() => setNowMs(Date.now()), intervalMs);
        return () => window.clearInterval(timerId);
    }, [scheduleSnapshot.nextUpcomingDueAt, scheduleSnapshot.needsFastTick]);

    const masteredCount = getMasteredPairsCount(user);
    const practiceCompletedCount = user?.practice_sessions_completed || 0;
    const reflexBestScore = readReflexBest(user?.id);
    const dailyReviewCompletedToday = isDailyReviewCompletedToday(user, today);
    const needsHeartRecovery = (user?.hearts ?? 5) < 5;

    const { pairs: smartScopedPairs, scopeLabel: smartScopeLabel, scope: smartPracticeScope } = useMemo(
        () => filterUnlockedPairsByScope(lasaPairs, user, smartZone, smartStage),
        [lasaPairs, user, smartZone, smartStage]
    );
    const filteredPairs = useMemo(
        () => filterLasaEntriesByZone(lasaPairs, searchQuery, selectedZone, "all"),
        [lasaPairs, searchQuery, selectedZone]
    );

    const dailyCopy = useMemo(
        () => buildDailyReviewCopy({ dueCount, completedToday: dailyReviewCompletedToday }),
        [dueCount, dailyReviewCompletedToday]
    );
    const reflexCopy = useMemo(() => buildRapidReflexCopy(reflexBestScore), [reflexBestScore]);
    const smartRepairBadgeLabel = useMemo(
        () => buildSmartRepairBadgeLabel({ mistakesCount, dueCount, totalTrackedPairs }),
        [mistakesCount, dueCount, totalTrackedPairs]
    );
    const smartRepairInfoTerms = useMemo(() => buildSmartRepairInfoTerms(scheduleSnapshot), [scheduleSnapshot]);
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

    if (loading) {
        return <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)" }}>Loading Practice Sandbox...</div>;
    }

    return (
        <div>
            {/* Crisp Tactile Hero Banner */}
            <section className="testui-page-hero testui-stagger-item" style={{ "--stagger-i": 0 }}>
                <div className="testui-page-hero-left">
                    <AnimatedIcon name="weakness-repair" size={70} />
                    <div>
                        <span className="testui-page-eyebrow">TRAINING ARENA · ZERO HEARTS LOST</span>
                        <h1 className="testui-page-title">Practice Hub</h1>
                        <p className="testui-page-subtitle">
                            Sharpen visual Tall Man lettering and sound-alike audio precision with adaptive spaced review.
                        </p>
                    </div>
                </div>
                <div className="testui-page-hero-stats">
                    <div className="testui-metric-tile">
                        <strong>{dueCount}</strong>
                        <span>Ready</span>
                    </div>
                    <div className="testui-metric-tile">
                        <strong>{mistakesCount}</strong>
                        <span>Missed</span>
                    </div>
                    <div className="testui-metric-tile">
                        <strong>{masteredCount}</strong>
                        <span>Mastered</span>
                    </div>
                    <div className="testui-metric-tile">
                        <strong>{practiceCompletedCount}</strong>
                        <span>Drills</span>
                    </div>
                </div>
            </section>

            {/* Featured Card: Short Daily Review */}
            <section className="testui-card is-interactive testui-practice-daily testui-stagger-item" style={{ "--stagger-i": 1 }}>
                <div className="testui-practice-daily-left">
                    <AnimatedIcon name="daily-review" size={64} />
                    <div>
                        <span className={`testui-mode-pill${dailyReviewCompletedToday ? "" : " is-gold"}`}>
                            {dailyReviewCompletedToday && <Check size={13} aria-hidden="true" />}
                            <span>{dailyCopy.badgeText}</span>
                        </span>
                        <h2 className="testui-mode-title" style={{ marginTop: "0.45rem" }}>Short Daily Review</h2>
                        <p className="testui-mode-desc">{dailyCopy.descriptionText}</p>
                    </div>
                </div>

                {dailyReviewCompletedToday ? (
                    <button type="button" disabled className="testui-btn testui-btn-secondary">
                        <Check size={16} aria-hidden="true" />
                        <span>Completed for Today</span>
                    </button>
                ) : (
                    <button
                        type="button"
                        className="testui-btn testui-btn-primary"
                        onClick={() => {
                            playNavTapSound();
                            setDailyPairPreview(false);
                            setActiveDrill("daily");
                        }}
                    >
                        <span>Start Short Daily Review</span>
                        <ArrowRight size={17} aria-hidden="true" />
                    </button>
                )}
            </section>

            {/* 4 Core Modes Grid */}
            <section className="testui-practice-grid" aria-label="Practice Modes">
                {/* 1. Smart Weakness Repair */}
                <article className="testui-card is-interactive testui-mode-card testui-stagger-item" style={{ "--stagger-i": 2 }}>
                    <div className="testui-mode-head">
                        <AnimatedIcon name="weakness-repair" size={64} />
                        <span className={`testui-mode-pill${dueCount > 0 || mistakesCount > 0 ? " is-gold" : ""}`}>
                            <span>{smartRepairBadgeLabel}</span>
                            <TermInfoBadge
                                terms={smartRepairInfoTerms}
                                heading="How It Works"
                                maxTerms={3}
                                label="Explain Missed Questions, Ready to Review, and your live schedule"
                            />
                        </span>
                    </div>
                    <div>
                        <h2 className="testui-mode-title">Smart Weakness Repair</h2>
                        <p className="testui-mode-desc">
                            Focuses on missed questions and ready pairs across Look-Alike, Sound-Alike, and Tall Man checks (6 questions).
                        </p>
                    </div>
                    <div className="testui-due-strip">
                        <Clock size={15} aria-hidden="true" />
                        <span>{scheduleSnapshot.scheduleSummaryLine}</span>
                    </div>
                    <button
                        type="button"
                        className="testui-btn testui-btn-primary testui-mode-cta"
                        onClick={() => {
                            playNavTapSound();
                            setSmartPairPreview(false);
                            setActiveDrill("smart");
                        }}
                    >
                        <span>Start Smart Repair</span>
                        <ArrowRight size={17} aria-hidden="true" />
                    </button>
                </article>

                {/* 2. Tall Man Rapid Reflex */}
                <article className="testui-card is-interactive testui-mode-card testui-stagger-item" style={{ "--stagger-i": 3 }}>
                    <div className="testui-mode-head">
                        <AnimatedIcon name="rapid-reflex" size={64} />
                        <span className="testui-mode-pill is-gold">{reflexCopy.badgeText}</span>
                    </div>
                    <div>
                        <h2 className="testui-mode-title">Tall Man Rapid Reflex</h2>
                        <p className="testui-mode-desc">{reflexCopy.descriptionText}</p>
                    </div>
                    <button
                        type="button"
                        className="testui-btn testui-btn-secondary testui-mode-cta"
                        onClick={() => {
                            playNavTapSound();
                            setActiveDrill("reflex");
                        }}
                    >
                        <span>{reflexCopy.ctaText}</span>
                        <Zap size={16} aria-hidden="true" />
                    </button>
                </article>

                {/* 3. Sound-Alike Ear Training */}
                <article className="testui-card is-interactive testui-mode-card testui-stagger-item" style={{ "--stagger-i": 4 }}>
                    <div className="testui-mode-head">
                        <AnimatedIcon name="ear-training" size={64} />
                        <span className="testui-mode-pill">
                            <span>HVPT · 4 Neural Voices</span>
                            <TermInfoBadge term="HVPT" label="Explain HVPT multi-voice ear training" />
                        </span>
                    </div>
                    <div>
                        <h2 className="testui-mode-title">Sound-Alike Ear Training</h2>
                        <p className="testui-mode-desc">
                            Hear a spoken medication across rotating voices and select the exact drug name before look-alike bias kicks in.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="testui-btn testui-btn-secondary testui-mode-cta"
                        onClick={() => {
                            playNavTapSound();
                            setActiveDrill("ear");
                        }}
                    >
                        <span>Start Ear Training</span>
                        <ArrowRight size={17} aria-hidden="true" />
                    </button>
                </article>

                {/* 4. Confusable Pairs Reference */}
                <article className="testui-card is-interactive testui-mode-card testui-stagger-item" style={{ "--stagger-i": 5 }}>
                    <div className="testui-mode-head">
                        <AnimatedIcon name="pairs-reference" size={64} />
                        <span className="testui-mode-pill">50 Pairs · 4 Zones</span>
                    </div>
                    <div>
                        <h2 className="testui-mode-title">Confusable Pairs Reference</h2>
                        <p className="testui-mode-desc">
                            Browse every Zone and Stage, compare official Tall Man spellings side-by-side, and replay bundled pronunciations.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="testui-btn testui-btn-secondary testui-mode-cta"
                        onClick={() => {
                            playNavTapSound();
                            referenceDeckRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                            window.setTimeout(() => searchInputRef.current?.focus(), 300);
                        }}
                    >
                        <span>Browse Reference Deck</span>
                        <ArrowDown size={17} aria-hidden="true" />
                    </button>
                </article>
            </section>

            {/* Reference Deck */}
            <section ref={referenceDeckRef} aria-label="Confusable Pairs Reference Deck">
                <div className="testui-ref-toolbar">
                    <div className="testui-ref-search">
                        <Search size={16} aria-hidden="true" />
                        <input
                            ref={searchInputRef}
                            type="search"
                            className="testui-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search medication or Tall Man pair..."
                            aria-label="Search confusable drug pairs"
                        />
                    </div>
                    <div className="testui-zone-tabs" role="tablist" aria-label="Filter pairs by Zone">
                        <button
                            type="button"
                            className={`testui-tab-pill${selectedZone === "all" ? " is-active" : ""}`}
                            onClick={() => setSelectedZone("all")}
                        >
                            All Zones ({lasaPairs.length})
                        </button>
                        {curriculumZones.map((z) => (
                            <button
                                key={z.zoneNumber}
                                type="button"
                                className={`testui-tab-pill${String(selectedZone) === String(z.zoneNumber) ? " is-active" : ""}`}
                                onClick={() => setSelectedZone(String(z.zoneNumber))}
                            >
                                Zone {z.zoneNumber}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="testui-pairs-grid">
                    {filteredPairs.slice(0, 12).map((entry) => {
                        const meta = getPairZoneStageMeta(entry.id);
                        return (
                            <LasaPairCard
                                key={entry.id}
                                pair={entry}
                                srsRecord={user?.srs_records?.[entry.id]}
                                zoneMeta={meta}
                            />
                        );
                    })}
                </div>
            </section>

            {/* Pre-Session Modals (1:1 Parity including Optional Pair Preview Default OFF) */}
            <PracticeModalDialog
                open={activeDrill === "daily"}
                onClose={handleCloseDrill}
                labelledBy="testui-daily-modal-title"
                testId="daily-review-briefing-modal"
            >
                <div className="practice-smart-modal-head">
                    <div>
                        <span className="practice-smart-eyebrow">SHORT DAILY REVIEW</span>
                        <h1 id="testui-daily-modal-title" className="practice-smart-title">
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

                <div className="practice-briefing-grid">
                    <div className="practice-briefing-tile">
                        <span className="practice-briefing-label">Round Length</span>
                        <strong className="practice-briefing-value">5 Questions</strong>
                    </div>
                    <div className="practice-briefing-tile">
                        <span className="practice-briefing-label">Estimated Time</span>
                        <strong className="practice-briefing-value">~1 minute</strong>
                    </div>
                    <div className="practice-briefing-tile practice-briefing-tile-wide">
                        <span className="practice-briefing-label">Rules &amp; Rewards</span>
                        <ul className="practice-briefing-chips">
                            <li className="practice-briefing-chip is-safe">
                                <ShieldCheck size={14} aria-hidden="true" />
                                <span>No Hearts lost</span>
                            </li>
                            {needsHeartRecovery && <li className="practice-briefing-chip is-safe">+1 Heart restored</li>}
                            <li className="practice-briefing-chip is-reward">+10 💎 daily bonus</li>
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
                            onChange={(e) => { playNavTapSound(); setDailyPairPreview(e.target.checked); }}
                        />
                        <span className="practice-switch-track" aria-hidden="true">
                            <span className="practice-switch-thumb" />
                        </span>
                    </span>
                </label>

                <div className="practice-smart-actions">
                    <button type="button" className="testui-btn testui-btn-secondary testui-btn-sm" onClick={handleCloseDrill}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="testui-btn testui-btn-primary testui-btn-sm"
                        onClick={() => {
                            playNavTapSound();
                            handleCloseDrill();
                            navigate(dailyLaunchRoute);
                        }}
                    >
                        <span>Begin 5-Question Review</span>
                        <ArrowRight size={16} />
                    </button>
                </div>
            </PracticeModalDialog>

            <PracticeModalDialog
                open={activeDrill === "smart"}
                onClose={handleCloseDrill}
                labelledBy="testui-smart-modal-title"
                testId="smart-repair-setup-modal"
            >
                <div className="practice-smart-modal-head">
                    <div>
                        <span className="practice-smart-eyebrow">SMART WEAKNESS REPAIR</span>
                        <h1 id="testui-smart-modal-title" className="practice-smart-title">Choose Scope &amp; Session Summary</h1>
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

                <div className="practice-smart-briefing">
                    <div className="practice-smart-briefing-head">
                        <span className="practice-briefing-label">In This Round ({smartScopeLabel})</span>
                        <strong className="practice-smart-briefing-status">
                            {smartScopedStats.scopedHasPriorityItems
                                ? `${smartScopedStats.scopedMistakesCount} missed · ${smartScopedStats.scopedDueCount} ready queued first`
                                : `All caught up — pulls 6 refresher questions from ${smartScopedPairs.length} unlocked pairs`}
                        </strong>
                    </div>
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
                            onChange={(e) => { playNavTapSound(); setSmartPairPreview(e.target.checked); }}
                        />
                        <span className="practice-switch-track" aria-hidden="true">
                            <span className="practice-switch-thumb" />
                        </span>
                    </span>
                </label>

                <div className="practice-smart-actions">
                    <button type="button" className="testui-btn testui-btn-secondary testui-btn-sm" onClick={handleCloseDrill}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="testui-btn testui-btn-primary testui-btn-sm"
                        onClick={() => {
                            playNavTapSound();
                            handleCloseDrill();
                            navigate(smartLaunchRoute);
                        }}
                    >
                        <span>Begin 6-Question Repair</span>
                        <ArrowRight size={16} />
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
