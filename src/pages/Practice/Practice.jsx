import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Check, Clock, Flame, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import freshShiftPilly from "../../assets/pilly/reactions/fresh-shift.png";
import detectiveAlertPilly from "../../assets/pilly/reactions/detective-alert.png";
import clockDuePilly from "../../assets/pilly/reactions/clock-due.png";
import streakFirePilly from "../../assets/pilly/reactions/streak-fire.png";
import heartMedicPilly from "../../assets/pilly/reactions/heart-medic.png";
import doneChillingPilly from "../../assets/pilly/reactions/done-chilling.png";
import weaknessRepairIcon from "../../assets/practice-icons/weakness-repair.png";
import rapidReflexIcon from "../../assets/practice-icons/rapid-reflex.png";
import earTrainingIcon from "../../assets/practice-icons/ear-training.png";
import pairsReferenceIcon from "../../assets/practice-icons/pairs-reference.png";
import AppIcon from "../../components/icons/AppIcon.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import LasaPairCard from "../../components/LasaPairCard/LasaPairCard.jsx";
import RapidReflexDrill from "../../components/PracticeArena/RapidReflexDrill.jsx";
import EarTrainingDrill from "../../components/PracticeArena/EarTrainingDrill.jsx";
import PracticeScopeSelector from "../../components/PracticeArena/PracticeScopeSelector.jsx";
import PracticeModalDialog from "../../components/PracticeArena/PracticeModalDialog.jsx";
import { filterUnlockedPairsByScope } from "../../components/PracticeArena/practiceScopeUtils.js";
import TermInfoBadge from "../../components/TermInfoBadge/TermInfoBadge.jsx";
import StreakCalendarCard from "../../components/Streak/StreakCalendarCard.jsx";
import StreakIgnitionOverlay from "../../components/Streak/StreakIgnitionOverlay.jsx";
import { hasRecordedActivityOnDate } from "../../services/streakService.js";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { allLevels } from "../../data/levels/index.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import { getCurrentUser, isDailyReviewCompletedToday } from "../../services/userService.js";
import {
    fetchReflexHistory,
    readLegacyReflexBest,
    summarizeReflexHistory
} from "../../services/reflexHistoryService.js";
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
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./Practice.css";

const QUESTION_META_MAP = (() => {
    const map = new Map();
    for (const lvl of allLevels || []) {
        for (const q of lvl?.questions || []) {
            if (q?.id) {
                map.set(q.id, {
                    lasaId: q.lasaId || null,
                    isAudio: /audio|listen|sound|ear/i.test(String(q.type || ""))
                });
            }
        }
    }
    return map;
})();

const QUESTION_TO_LASA_MAP = (() => {
    const map = new Map();
    for (const [qId, meta] of QUESTION_META_MAP.entries()) {
        if (meta.lasaId) map.set(qId, meta.lasaId);
    }
    return map;
})();

function formatNotifCount(count) {
    if (count > 30) return "30+";
    return String(count);
}

const PILLY_REACTIONS = [
    {
        id: "fresh_shift",
        image: freshShiftPilly,
        alt: "Pilly waving with a warm morning mug",
        headline: "Short Daily Review",
        subline: () => "Fresh shift! Run 5 quick Tall Man & look-alike checks (~1 min) — zero Hearts lost."
    },
    {
        id: "detective_alert",
        image: detectiveAlertPilly,
        alt: "Pilly peering through a magnifying glass at a medicine vial",
        headline: "Spot the Tricky Letters",
        subline: ({ mistakesCount }) => mistakesCount > 0
            ? `${mistakesCount} missed ${mistakesCount === 1 ? "question is" : "questions are"} ready for a closer look — zero Hearts lost.`
            : "Zoom in on confusable Tall Man capitals in 5 focused checks."
    },
    {
        id: "clock_due",
        image: clockDuePilly,
        alt: "Pilly holding up a pocket stopwatch",
        headline: "Right on Review Schedule",
        subline: ({ dueCount }) => dueCount > 0
            ? `${dueCount} ${dueCount === 1 ? "pair has" : "pairs have"} reached your recall window — lock them in with 5 quick checks.`
            : "Keep your spaced-repetition memory sharp with a 1-minute check."
    },
    {
        id: "streak_fire",
        image: streakFirePilly,
        alt: "Pilly cheering with a glowing brass flame lantern",
        headline: "Keep Your Streak Lit",
        subline: ({ streak }) => `${Math.max(1, streak)}-day streak going strong! Finish 5 quick checks to keep your daily rhythm alive.`
    },
    {
        id: "heart_medic",
        image: heartMedicPilly,
        alt: "Pilly wearing a pharmacy nurse cap holding a heart potion bottle",
        headline: "Restore +1 Heart",
        subline: () => "Low on Hearts? Complete 5 calm, no-penalty Tall Man checks to recover +1 Heart right away."
    },
    {
        id: "done_chilling",
        image: doneChillingPilly,
        alt: "Pilly wearing cool sunglasses holding a golden checkmark trophy",
        headline: "Daily Review Complete",
        subline: () => "Nice work today! Your daily check is done — come back tomorrow or pick a focused drill below."
    }
];

function resolveAutoReactionId({ dailyCompleted, hearts, mistakesCount, dueCount, streak }) {
    if (dailyCompleted) return "done_chilling";
    if (hearts <= 2) return "heart_medic";
    if (mistakesCount > 0) return "detective_alert";
    if (dueCount > 0) return "clock_due";
    if (streak >= 3) return "streak_fire";
    return "fresh_shift";
}

function Practice() {
    const navigate = useNavigate();
    const today = useLocalToday();
    const guideModalOpen = useGuideModalOpen();
    const referenceDeckRef = useRef(null);
    const searchInputRef = useRef(null);
    const curriculumZones = getLasaCurriculumZones();

    const [user, setUser] = useState(null);
    const [lasaPairs, setLasaPairs] = useState([]);
    const [reflexBestScore, setReflexBestScore] = useState(0);
    const [smartZone, setSmartZone] = useState("all");
    const [smartStage, setSmartStage] = useState("all");
    const [selectedZone, setSelectedZone] = useState("all");
    const [selectedStage, setSelectedStage] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeDrill, setActiveDrill] = useState(null); // "daily" | "smart" | "reflex" | "ear" | null
    const [dailyPairPreview, setDailyPairPreview] = useState(false);
    const [smartPairPreview, setSmartPairPreview] = useState(false);
    const [pendingStreakIgnite, setPendingStreakIgnite] = useState(null);
    const [showStreakOverlay, setShowStreakOverlay] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [loading, setLoading] = useState(true);

    const syncReflexBest = useCallback(async (userId) => {
        const legacyBest = readLegacyReflexBest(userId);
        setReflexBestScore(legacyBest);
        try {
            const { runs } = await fetchReflexHistory(userId, { limit: 15 });
            const summary = summarizeReflexHistory(runs, 60, legacyBest);
            setReflexBestScore(summary.overallBest);
        } catch {
            // keep legacyBest fallback
        }
    }, []);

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
                    syncReflexBest(userData?.id);
                }
            } catch (err) {
                console.error("Failed to load practice hub data:", err);
                if (isMounted) setLoading(false);
            }
        }
        const handleUpdate = (event) => {
            if (isMounted && event.detail?.user) {
                setUser(event.detail.user);
                setNowMs(Date.now());
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUpdate);
        loadHubData();
        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUpdate);
        };
    }, [syncReflexBest]);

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

    const dailyCompleted = isDailyReviewCompletedToday(user, today);
    const hearts = user?.hearts ?? 5;
    const streak = Math.max(0, Number(user?.streak) || 0);
    const freezeCount = Math.max(0, Number(user?.streak_freeze_count) || 0);
    const isLitToday = hasRecordedActivityOnDate(user, today);
    const needsHeartRecovery = hearts < 5;

    const activeReactionId = resolveAutoReactionId({ dailyCompleted, hearts, mistakesCount, dueCount, streak });
    const activeReaction = PILLY_REACTIONS.find((r) => r.id === activeReactionId) || PILLY_REACTIONS[0];

    const dailyCopy = useMemo(
        () => buildDailyReviewCopy({ dueCount, completedToday: dailyCompleted }),
        [dueCount, dailyCompleted]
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

    // Actionable red corner notification counts (only shown on cards that need attention)
    const smartNotifCount = mistakesCount + dueCount;
    const earNotifCount = useMemo(() => {
        const mistakes = Array.isArray(user?.mistakes_queue) ? user.mistakes_queue : [];
        let audioMistakes = 0;
        for (const entry of mistakes) {
            const qId = typeof entry === "string" ? entry : entry?.questionId || entry?.id;
            if (qId && QUESTION_META_MAP.get(qId)?.isAudio) audioMistakes += 1;
        }
        return audioMistakes;
    }, [user]);
    const referenceNotifCount = useMemo(() => {
        const srsMap = user?.srs_records && typeof user.srs_records === "object" ? user.srs_records : {};
        let needsStudy = 0;
        for (const rec of Object.values(srsMap)) {
            if (!rec || typeof rec !== "object") continue;
            const wrong = Number(rec.wrongCount ?? rec.lapses ?? 0) || 0;
            const stage = Number(rec.intervalDays ?? rec.interval ?? 0) || 0;
            if (wrong > 0 && stage < 7) needsStudy += 1;
        }
        return Math.max(needsStudy, dueCount);
    }, [user, dueCount]);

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

    const handleCloseDrill = () => {
        setActiveDrill(null);
        syncReflexBest(user?.id);
        if (pendingStreakIgnite) {
            setShowStreakOverlay(true);
        }
    };

    const handleDrillUserUpdate = (updated) => {
        if (!updated) return;
        const hadActivityBefore = hasRecordedActivityOnDate(user, today);
        const hasActivityNow = hasRecordedActivityOnDate(updated, today);
        const seenKey = `lasa_streak_ignited_seen_${updated.id || "guest"}_${today}`;
        let alreadySeen;
        try {
            alreadySeen = localStorage.getItem(seenKey) === "1";
        } catch {
            alreadySeen = false;
        }
        if (!hadActivityBefore && hasActivityNow && !alreadySeen && Number(updated.streak || 0) > 0) {
            try {
                localStorage.setItem(seenKey, "1");
            } catch { /* ignore */ }
            setPendingStreakIgnite({
                user: updated,
                prevStreak: Math.max(0, Number(user?.streak) || 0)
            });
        }
        setUser(updated);
        setNowMs(Date.now());
        syncReflexBest(updated.id);
    };

    const handleBrowseDeckClick = () => {
        playNavTapSound();
        referenceDeckRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => {
            searchInputRef.current?.focus();
        }, 320);
    };

    if (loading) {
        return (
            <div className="body-text-muted" style={{ padding: "3rem 0", textAlign: "center" }}>
                Loading Practice Hub...
            </div>
        );
    }

    return (
        <>
            {shouldShowGuide({ user, guideId: "practice_hub", modalOpen: guideModalOpen || Boolean(activeDrill), loading }) && (
                <ContextualGuide key={user.id} guideId="practice_hub" steps={CONTEXTUAL_GUIDES.practice_hub} />
            )}

            {/* Stamina Recovery Banner when hearts === 0 */}
            {hearts === 0 && (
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

            {/* Section 1: Today's Review (Theme-Native OKLCH Moods + 6 Auto Pilly Reactions) */}
            <section aria-labelledby="lasa-todays-review-heading">
                <div className="lasa-section-head">
                    <h1 id="lasa-todays-review-heading" className="lasa-section-title">Today&apos;s Review</h1>
                </div>

                <div
                    className="lasa-review-hero"
                    data-testid="short-daily-review-card"
                    data-pilly-reaction={activeReaction.id}
                    data-hero-mood={activeReaction.id}
                >
                    <div className="lasa-review-hero-copy">
                        <div className="lasa-review-hero-top">
                            <div className="lasa-review-hero-heading-group">
                                <span
                                    className="lasa-review-eyebrow"
                                    data-testid={dailyCompleted ? "daily-review-completed-badge" : "daily-review-ready-badge"}
                                >
                                    {dailyCompleted && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                                    <span>{dailyCopy.badgeText}</span>
                                </span>
                                <h2 className="lasa-review-hero-title">{activeReaction.headline}</h2>
                            </div>
                            <img
                                src={activeReaction.image}
                                alt={activeReaction.alt}
                                className="lasa-review-pilly-mobile"
                            />
                        </div>

                        <p className="lasa-review-hero-desc">
                            {activeReaction.subline({ mistakesCount, dueCount, streak })}
                        </p>

                        {dailyCompleted ? (
                            <button
                                type="button"
                                disabled
                                data-testid="daily-review-completed-btn"
                                className="duo-button duo-button-secondary lasa-review-hero-cta"
                            >
                                <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                                <span>Done for Today</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="duo-button duo-button-primary lasa-review-hero-cta"
                                data-testid="start-daily-review-btn"
                                onClick={() => {
                                    playNavTapSound();
                                    setDailyPairPreview(false);
                                    setActiveDrill("daily");
                                }}
                            >
                                <span>Start Review</span>
                                <ArrowRight size={16} aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    <img
                        src={activeReaction.image}
                        alt={activeReaction.alt}
                        className="lasa-review-pilly-desktop"
                    />
                </div>
            </section>

            {/* Compact Mobile Streak Strip (Visible only when desktop right rail hides) */}
            <section className="lasa-mobile-streak-strip" aria-label="Streak Calendar">
                <div className="lasa-rail-card-head">
                    <h2>Streak Calendar</h2>
                    <span className={`lasa-rail-streak-stat${isLitToday ? "" : " is-unlit"}`}>
                        <Flame size={15} strokeWidth={2.5} aria-hidden="true" />
                        <span>{streak} {streak === 1 ? "day" : "days"}</span>
                    </span>
                </div>
                <StreakCalendarCard user={user} daysCount={5} todayLit={isLitToday} freezeCount={freezeCount} compact caption="" />
            </section>

            {/* Section 2: Skill Practice (Seamless Single-Surface Cards + Red Action Badges) */}
            <section data-guide-target="practice-modes" aria-labelledby="lasa-skill-practice-heading">
                <div className="lasa-section-head">
                    <h2 id="lasa-skill-practice-heading" className="lasa-section-title">Skill Practice</h2>
                </div>

                <div className="lasa-skill-list">
                    {/* 1. Smart Weakness Repair */}
                    <article className="lasa-skill-card">
                        {smartNotifCount > 0 && (
                            <span
                                className="lasa-card-notif-badge"
                                data-testid="practice-smart-notif-badge"
                                aria-label={`${smartNotifCount} missed or due items need repair`}
                            >
                                {formatNotifCount(smartNotifCount)}
                            </span>
                        )}
                        <div className="lasa-skill-content">
                            <div className="lasa-skill-header-row">
                                <button
                                    type="button"
                                    data-testid="launch-smart-repair-btn"
                                    className="lasa-skill-title-btn"
                                    onClick={() => {
                                        playNavTapSound();
                                        setSmartPairPreview(false);
                                        setActiveDrill("smart");
                                    }}
                                >
                                    Smart Weakness Repair
                                </button>
                                <span className="lasa-skill-pill-group">
                                    <span
                                        className={`lasa-skill-pill${dueCount > 0 || mistakesCount > 0 ? " is-amber" : ""}`}
                                        data-testid="smart-repair-status-badge"
                                    >
                                        {smartRepairBadgeLabel}
                                    </span>
                                    <TermInfoBadge
                                        terms={smartRepairInfoTerms}
                                        heading="How It Works"
                                        maxTerms={3}
                                        label="Explain Missed Questions, Ready to Review, and your live schedule"
                                    />
                                </span>
                            </div>
                            <p className="lasa-skill-desc">
                                Focuses on your missed questions and spaced-review pairs across Look-Alike, Sound-Alike, and Tall Man checks.
                            </p>
                            <span
                                className="lasa-skill-schedule"
                                data-testid="smart-repair-schedule-strip"
                            >
                                <Clock size={14} aria-hidden="true" />
                                <span>{scheduleSnapshot.scheduleSummaryLine}</span>
                            </span>
                        </div>
                        <img src={weaknessRepairIcon} alt="" aria-hidden="true" className="lasa-skill-art-img" />
                    </article>

                    {/* 2. Tall Man Rapid Reflex */}
                    <article className="lasa-skill-card">
                        <div className="lasa-skill-content">
                            <div className="lasa-skill-header-row">
                                <button
                                    type="button"
                                    data-testid="launch-rapid-reflex-btn"
                                    className="lasa-skill-title-btn"
                                    onClick={() => {
                                        playNavTapSound();
                                        setActiveDrill("reflex");
                                    }}
                                >
                                    Tall Man Rapid Reflex
                                </button>
                                <span className="lasa-skill-pill-group">
                                    <span className="lasa-skill-pill is-amber" data-testid="rapid-reflex-badge">
                                        {reflexCopy.badgeText}
                                    </span>
                                </span>
                            </div>
                            <p className="lasa-skill-desc">{reflexCopy.descriptionText}</p>
                        </div>
                        <img src={rapidReflexIcon} alt="" aria-hidden="true" className="lasa-skill-art-img" />
                    </article>

                    {/* 3. Sound-Alike Ear Training */}
                    <article className="lasa-skill-card">
                        {earNotifCount > 0 && (
                            <span
                                className="lasa-card-notif-badge"
                                data-testid="practice-ear-notif-badge"
                                aria-label={`${earNotifCount} missed sound-alike items to review`}
                            >
                                {formatNotifCount(earNotifCount)}
                            </span>
                        )}
                        <div className="lasa-skill-content">
                            <div className="lasa-skill-header-row">
                                <button
                                    type="button"
                                    data-testid="launch-ear-training-btn"
                                    className="lasa-skill-title-btn"
                                    onClick={() => {
                                        playNavTapSound();
                                        setActiveDrill("ear");
                                    }}
                                >
                                    Sound-Alike Ear Training
                                </button>
                                <span className="lasa-skill-pill-group">
                                    <span className="lasa-skill-pill is-sky">HVPT · 4 Voices</span>
                                    <TermInfoBadge term="HVPT" label="Explain HVPT multi-voice ear training" />
                                </span>
                            </div>
                            <p className="lasa-skill-desc">
                                Boost listening precision with spoken medication names across rotating voices and Tall Man reveal checks.
                            </p>
                        </div>
                        <img src={earTrainingIcon} alt="" aria-hidden="true" className="lasa-skill-art-img" />
                    </article>

                    {/* 4. Confusable Pairs Reference */}
                    <article className="lasa-skill-card">
                        {referenceNotifCount > 0 && (
                            <span
                                className="lasa-card-notif-badge"
                                data-testid="practice-reference-notif-badge"
                                aria-label={`${referenceNotifCount} confusable pairs flagged for review`}
                            >
                                {formatNotifCount(referenceNotifCount)}
                            </span>
                        )}
                        <div className="lasa-skill-content">
                            <div className="lasa-skill-header-row">
                                <button
                                    type="button"
                                    className="lasa-skill-title-btn"
                                    onClick={handleBrowseDeckClick}
                                >
                                    Confusable Pairs Reference
                                </button>
                                <span className="lasa-skill-pill-group">
                                    <span className="lasa-skill-pill">{lasaPairs.length || 50} Pairs · 4 Zones</span>
                                </span>
                            </div>
                            <p className="lasa-skill-desc">
                                Compare side-by-side Tall Man spellings, track mastery tiers, and replay bundled medication pronunciations.
                            </p>
                        </div>
                        <img src={pairsReferenceIcon} alt="" aria-hidden="true" className="lasa-skill-art-img" />
                    </article>
                </div>
            </section>

            {/* Section 3: Full Confusable Medication Pairs Reference Browser */}
            <section id="practice-reference-deck" ref={referenceDeckRef} className="practice-reference-section">
                <div className="practice-ref-header-row">
                    <h2 className="practice-section-heading">
                        <AppIcon name="guidebook" size={20} className="text-accent" />
                        <span>Confusable Medication Pairs Reference</span>
                        <TermInfoBadge term="Look-Alike Sound-Alike (LASA)" label="Explain Look-Alike Sound-Alike pairs" />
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
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => { playNavTapSound(); setSearchQuery(""); }}
                            aria-label="Clear search"
                        >
                            <X size={18} />
                        </button>
                    )}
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

            {/* Pre-Session Briefing Modal: Short Daily Review */}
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

            {/* Pre-Session Setup Modal: Smart Weakness Repair */}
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

            {showStreakOverlay && pendingStreakIgnite && (
                <StreakIgnitionOverlay
                    user={pendingStreakIgnite.user}
                    prevStreak={pendingStreakIgnite.prevStreak}
                    onContinue={() => {
                        setShowStreakOverlay(false);
                        setPendingStreakIgnite(null);
                    }}
                />
            )}
        </>
    );
}

export default Practice;
