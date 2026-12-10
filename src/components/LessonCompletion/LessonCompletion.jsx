import AppIcon from "../icons/AppIcon.jsx";
import { getPendingPostLevelNpcPin } from "../../services/npcService.js";
import LevelUpToast from "../LevelUpToast/LevelUpToast.jsx";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, X, ChevronRight, RotateCcw, Clock, RotateCw } from "lucide-react";
import Mascot from "../Mascot/Mascot.jsx";
import DancingPillySprite from "../DancingPillySprite/DancingPillySprite.jsx";
import ThemeAmbientLayer from "../ThemeAmbientLayer/ThemeAmbientLayer.jsx";
import StreakIgnitionOverlay from "../Streak/StreakIgnitionOverlay.jsx";
import { getLocalTodayDate } from "../../services/streakService.js";
import { calculateLessonXP, calculateBalancedLessonRewards } from "../../services/lessonEngine.js";
import {
    getCurrentUser,
    updateUserProgress,
    restoreHeart,
    calculateLevelStarsAndBounty,
    MAX_HEARTS
} from "../../services/userService.js";
import { getNewlyUnlockedBadges } from "../../services/badgeService.js";
import { getPreMasteryNpcPin } from "../../data/pharmacyZones.js";
import { getNextLevel, getUnitMasteryStatus, isUnitMasterySignedOff } from "../../services/lessonService.js";
import { allLevels, allUnits } from "../../data/levels/index.js";
import { getStarRevealDelayMs, getCelebrationTier, launchCelebration, playVictorySound, isCelebrationMuted, setCelebrationMuted } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount, triggerXpFly, getXpBurstCount, queueMapDiamondReward } from "../../utils/diamondFly.js";
import useCountUp from "../../hooks/useCountUp.js";
import { formatSessionDuration, getTriggeredQuestProgress, getPillyCompletionMood } from "../../services/completionSummaryService.js";
import "./LessonCompletion.css";

// In-memory lookup map for all curriculum questions to reliably resolve subjects
const questionsById = new Map();
allLevels.forEach((lvl) => {
    (lvl.questions || []).forEach((q) => {
        if (q?.id) questionsById.set(q.id, q);
    });
});

/**
 * Extracts the primary medication subject and question category label.
 * Avoids repetitive sentence prompts like "Which medication is commonly confused with...".
 */
function resolveQuestionMeta(ans) {
    const refQ = ans?.questionId ? questionsById.get(ans.questionId) : null;
    const qType = ans?.questionType || ans?.type || refQ?.type || "multiple_choice";
    const subtype = ans?.subtype || refQ?.subtype || (refQ?.isTallManChoice ? "tall_man_mcq" : "");

    let subject = ans?.subject || refQ?.relatedDrug || refQ?.tallManName || refQ?.standardName || "";

    if (!subject && ans?.prompt) {
        const prompt = ans.prompt;
        const confusedMatch = prompt.match(/confused with\s+([A-Za-z0-9-]+)/i);
        if (confusedMatch) {
            subject = confusedMatch[1];
        } else {
            const tallManMatch = prompt.match(/lettering for\s+([A-Za-z0-9-]+)/i);
            if (tallManMatch) {
                subject = tallManMatch[1];
            } else {
                const counterpartMatch = prompt.match(/counterpart of\s+([A-Za-z0-9-]+)/i);
                if (counterpartMatch) {
                    subject = counterpartMatch[1];
                }
            }
        }
    }

    let category = "LASA Pair";
    if (subtype === "tall_man_mcq" || qType === "tall_man" || refQ?.isTallManChoice) {
        if (qType === "tall_man") {
            category = refQ?.scaffold ? "Tall Man Fill-in" : "Tall Man Mastery";
        } else {
            category = "Tall Man Lettering";
        }
    } else if (qType === "dispensing_defense") {
        category = "Dispensing Defense";
    } else if (qType === "matching") {
        category = "Tap-to-Match";
        if (!subject) subject = "LASA Medication Pairs";
    } else if (qType === "sound_alike") {
        category = subtype === "read_back" ? "Oral Read-Back" : "Sound-Alike Audio";
    }

    return {
        subject: subject || "Medication Review",
        category,
        qType,
        explanation: ans?.explanation || refQ?.explanation || ""
    };
}

function isLevelReadyForSignOff(unit, user, completedLevelId) {
    return unit.normalLevels.every((level) => level.id === completedLevelId || (user?.completed_lessons || []).some((id) => id.replace(/^lesson_/, "level_") === level.id));
}

function LessonCompletion({ session, lesson }) {
    const hasAwarded = useRef(false);
    const starsRef = useRef(null);
    const celebrationRef = useRef(null);
    const replayStop = useRef(null);
    const [soundMuted, setSoundMuted] = useState(isCelebrationMuted);
    const [user, setUser] = useState(null);
    const [newBadges, setNewBadges] = useState([]);
    const [awardedXp, setAwardedXp] = useState(null);
    const [rewardCapNote, setRewardCapNote] = useState(null);
    const [awardedGems, setAwardedGems] = useState(null);
    const [triggeredQuests, setTriggeredQuests] = useState([]);
    const [streakCheckReady, setStreakCheckReady] = useState(false);
    const [streakOverlayData, setStreakOverlayData] = useState(null);
    const pendingRewardBurstsRef = useRef(null);
    const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
    // Lazy state captures the mount time once without reading a mutable ref during render.
    const [completedAtFallback] = useState(Date.now);

    const isPractice = Boolean(lesson?.isPractice);
    const isDailyReview = Boolean(lesson?.isDailyReview);
    const isMastery = Boolean(lesson?.type === "unit_mastery" || lesson?.isMasteryLevel);
    const totalQuestions = session?.totalQuestions || session?.answers?.length || 1;
    const correctCount = session?.correctCount || 0;
    const errors = Math.max(0, totalQuestions - correctCount);
    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    const xpEarned = lesson ? calculateLessonXP(lesson, correctCount, totalQuestions) : 0;

    // Error-count driven star & diamond bounty calculation (0=Plat, 1=3*, 2=2*, 3=1*, 4+=0*)
    const bountyInfo = calculateLevelStarsAndBounty(
        accuracy,
        lesson?.id || "unknown",
        user?.level_bounties_claimed || {},
        user?.level_stars || {},
        { errors, totalQuestions, correctCount }
    );
    const gemsEarned = awardedGems ?? (isPractice ? 10 : bountyInfo.bountyDelta);
    const celebrationStars = isPractice ? 0 : bountyInfo.starsEarned;
    const isStreakBlocking = !streakCheckReady || Boolean(streakOverlayData);
    useEffect(() => {
        if (!session || !lesson || isStreakBlocking) return;
        // Deferred start survives StrictMode's setup/cleanup probe without duplicate bursts,
        // and guarantees confetti, victory audio, and diamond/XP fly bursts wait until the
        // once-per-day Streak Ignition scene is dismissed.
        const frame = requestAnimationFrame(() => {
            const originRect = starsRef.current?.getBoundingClientRect() || null;
            celebrationRef.current = launchCelebration(celebrationStars, { origin: originRect });
            const pending = pendingRewardBurstsRef.current;
            if (pending) {
                pendingRewardBurstsRef.current = null;
                if (pending.diamonds > 0) {
                    triggerDiamondFly({
                        fromRect: originRect,
                        count: getDiamondBurstCount(pending.diamonds),
                        diamonds: pending.diamonds
                    });
                }
                if (pending.xp > 0) {
                    triggerXpFly({
                        fromRect: originRect,
                        count: getXpBurstCount(pending.xp),
                        xp: pending.xp
                    });
                }
            }
        });
        return () => {
            cancelAnimationFrame(frame);
            celebrationRef.current?.dispose();
            replayStop.current?.();
        };
    }, [session, lesson, celebrationStars, isStreakBlocking]);
    useEffect(() => {
        const sync = () => { const muted = isCelebrationMuted(); setSoundMuted(muted); if (muted) { celebrationRef.current?.stopSound(); replayStop.current?.(); } };
        window.addEventListener("duoclongo:sfx-mute-changed", sync); window.addEventListener("storage", sync);
        return () => { window.removeEventListener("duoclongo:sfx-mute-changed", sync); window.removeEventListener("storage", sync); };
    }, []);
    const toggleSound = () => {
        const next = !soundMuted;
        setSoundMuted(next);
        setCelebrationMuted(next);
        celebrationRef.current?.stopSound();
        replayStop.current?.();
        if (!next) replayStop.current = playVictorySound(celebrationStars, { muted: false });
    };
    const replaySound = () => {
        celebrationRef.current?.stopSound();
        replayStop.current?.();
        replayStop.current = playVictorySound(celebrationStars, { muted: soundMuted });
    };

    const [heartRestored, setHeartRestored] = useState(false);
    const [expandedItems, setExpandedItems] = useState({});

    const toggleItem = (idx) => {
        setExpandedItems((prev) => ({
            ...prev,
            [idx]: !prev[idx]
        }));
    };


    useEffect(() => {
        let isMounted = true;
        getCurrentUser().then((u) => {
            if (isMounted && u) setUser(u);
        });
        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        if (!hasAwarded.current && session && lesson) {
            hasAwarded.current = true;
            async function awardProgress() {
                try {
                    const prevUser = await getCurrentUser();
                    const liveBounty = calculateLevelStarsAndBounty(
                        accuracy,
                        lesson?.id || "unknown",
                        prevUser?.level_bounties_claimed || {},
                        prevUser?.level_stars || {},
                        { errors, totalQuestions, correctCount }
                    );
                    const balancedRewards = calculateBalancedLessonRewards({ lesson, correctCount, totalQuestions,
                        prevBestStars: prevUser?.level_stars?.[lesson.id] || 0, newStars: liveBounty.starsEarned,
                        alreadyCompleted: (prevUser?.completed_lessons || []).some((id) => id.replace(/^lesson_/, "level_") === lesson.id),
                        todayPracticeCount: prevUser?.daily_activity?.[getLocalTodayDate()]?.practiceSessions || 0 });
                    const deltaGems = isPractice ? balancedRewards.practiceDiamonds : liveBounty.bountyDelta;

                    const updatedUser = await updateUserProgress({
                        xpToAdd: balancedRewards.xpEarned,
                        diamondsToAdd: deltaGems,
                        completedLessonId: isPractice ? null : lesson.id,
                        practiceSessionCompleted: isPractice,
                        dailyReviewCompleted: isDailyReview,
                        levelStarsUpdate: isPractice ? null : { [lesson.id]: liveBounty.newBestStars },
                        levelBountiesUpdate: isPractice ? null : { [lesson.id]: liveBounty.newClaimedTotal },
                        levelAttempt: {
                            level_id: lesson.id,
                            title: lesson.title, totalQuestions, isPractice,
                            score: correctCount,
                            accuracy
                        }
                    });
                    if (updatedUser) {
                        setTriggeredQuests(getTriggeredQuestProgress(prevUser, updatedUser));
                        setAwardedGems(deltaGems);
                        setAwardedXp(balancedRewards.xpEarned);
                        setRewardCapNote(balancedRewards.capNote);
                        setUser(updatedUser);

                        const todayKey = getLocalTodayDate();
                        const prevDay = prevUser?.daily_activity?.[todayKey];
                        const hadActivityToday = Boolean(
                            prevDay && (
                                Number(prevDay.lessonsCompleted || 0) > 0 ||
                                Number(prevDay.practiceSessions || 0) > 0 ||
                                Boolean(prevDay.dailyReviewCompleted)
                            )
                        );
                        const seenStreakKey = `lasa_streak_ignited_seen_${updatedUser.id || "guest"}_${todayKey}`;
                        let alreadyShownToday = false;
                        try {
                            alreadyShownToday = localStorage.getItem(seenStreakKey) === "1";
                        } catch {
                            alreadyShownToday = false;
                        }
                        if (!hadActivityToday && !alreadyShownToday && Number(updatedUser.streak || 0) > 0) {
                            try {
                                localStorage.setItem(seenStreakKey, "1");
                            } catch {
                                // ignore storage quota
                            }
                            setStreakOverlayData({
                                user: updatedUser,
                                prevStreak: Number(prevUser?.streak) || 0
                            });
                        }
                        if (deltaGems > 0 && !isPractice && lesson?.id) {
                            queueMapDiamondReward({
                                completedNodeId: String(lesson.id).replace(/^lesson_/, "level_"),
                                diamondsEarned: deltaGems,
                                userId: updatedUser.id || prevUser?.id || null
                            });
                        }
                        if (deltaGems > 0 || balancedRewards.xpEarned > 0) {
                            pendingRewardBurstsRef.current = {
                                diamonds: deltaGems,
                                xp: balancedRewards.xpEarned
                            };
                        }
                        setStreakCheckReady(true);
                    } else {
                        setStreakCheckReady(true);
                    }
                    if (isPractice && prevUser && typeof prevUser.hearts === "number" && prevUser.hearts < MAX_HEARTS) {
                        const newHearts = await restoreHeart(1);
                        setHeartRestored(true);
                        setUser((prev) => (prev ? { ...prev, hearts: newHearts } : prev));
                    }
                    if (prevUser && updatedUser) {
                        const unlocked = getNewlyUnlockedBadges(prevUser, updatedUser);
                        if (unlocked.length > 0) {
                            setNewBadges(unlocked);
                        }
                    }
                } catch (err) {
                    console.error("Failed to update user progress on completion:", err);
                    setStreakCheckReady(true);
                }
            }
            awardProgress();
        }
    }, [session, lesson, xpEarned, isPractice, isDailyReview, accuracy, correctCount, errors, totalQuestions]);

    // Determine next level in the curriculum hierarchy and current unit's 24-star mastery status
    const nextLevelInfo = (!isPractice && lesson?.id) ? getNextLevel(lesson.id, user) : null;
    const currentUnit = (!isPractice && lesson?.unitId)
        ? (allUnits.find((u) => u.id === lesson.unitId) || allUnits.find((u) => String(u.unitNumber) === String(lesson.unitNumber)))
        : null;
    const pendingNpcPin = !isPractice && currentUnit ? getPendingPostLevelNpcPin(currentUnit, lesson.id, user) : null;
    const currentUnitMastery = currentUnit ? getUnitMasteryStatus(currentUnit, user) : null;
    const preMasteryPin = currentUnit ? getPreMasteryNpcPin(currentUnit.id) : null;
    const nextIsSameUnitMastery = Boolean(currentUnit && nextLevelInfo?.level?.id === currentUnit.masteryLevel?.id);
    const showPreMasteryCallout = Boolean(!isPractice && nextIsSameUnitMastery && !nextLevelInfo.isUnlocked
        && !isUnitMasterySignedOff(currentUnit.id, user) && isLevelReadyForSignOff(currentUnit, user, lesson.id));
    const showUnitMasteryGateCallout = Boolean(
        !isPractice &&
        nextLevelInfo &&
        !nextLevelInfo.isUnlocked &&
        !nextIsSameUnitMastery &&
        currentUnit &&
        currentUnitMastery &&
        !currentUnitMastery.isUnitMastered
    );

    const durationInfo = formatSessionDuration(session?.startedAt, session?.completedAt ?? completedAtFallback, totalQuestions);
    const pillyMood = { ...getPillyCompletionMood({ isPractice, accuracy, starsEarned: bountyInfo.starsEarned, isPlatinum: bountyInfo.isPlatinum }), ...(!isPractice ? { expression: getCelebrationTier(celebrationStars).expression } : {}) };
    const animatedXp = useCountUp(isStreakBlocking ? 0 : (awardedXp ?? xpEarned));
    const animatedGems = useCountUp(isStreakBlocking ? 0 : gemsEarned);
    const animatedAccuracy = useCountUp(isStreakBlocking ? 0 : accuracy);
    const hasClaimableQuest = triggeredQuests.some((quest) => quest.newlyClaimable);

    const completedNodeId = !isPractice && lesson?.id ? String(lesson.id).replace(/^lesson_/, "level_") : null;
    const mapRewardState = completedNodeId && gemsEarned > 0
        ? { completedNodeId, diamondsEarned: gemsEarned }
        : undefined;
    const primaryReturnTo = user?.hearts === 0 && !isPractice
        ? "/practice?mode=mistakes"
        : isPractice
        ? "/practice"
        : pendingNpcPin
        ? `/learn#npc_${pendingNpcPin.id}`
        : nextLevelInfo?.isUnlocked
        ? nextLevelInfo.route
        : "/learn";
    const primaryReturnsToLearn = primaryReturnTo.startsWith("/learn");

    if (!session || !lesson) return null;

    if (streakOverlayData) {
        return (
            <StreakIgnitionOverlay
                user={streakOverlayData.user}
                prevStreak={streakOverlayData.prevStreak}
                onContinue={() => setStreakOverlayData(null)}
            />
        );
    }

    if (!streakCheckReady) {
        return <div className="completion-root" />;
    }

    return (
        <div className="completion-root">
            <ThemeAmbientLayer variant="victory" />
            <LevelUpToast user={user} />
            <div
                className={`completion-card duo-card celebration-tier-${celebrationStars}`}
                data-testid={isDailyReview ? "daily-review-complete-screen" : "lesson-complete-screen"}
            >
                <div className="completion-sound-controls" aria-label="Celebration sound controls">
                    <button type="button" onClick={toggleSound} aria-label={soundMuted ? "Unmute celebration sound" : "Mute celebration sound"} aria-pressed={soundMuted} title={soundMuted ? "Unmute celebration sound" : "Mute celebration sound"}>{soundMuted ? <AppIcon name="sound-off" size={16} /> : <AppIcon name="sound-on" size={16} />}</button>
                    <button type="button" onClick={replaySound} disabled={soundMuted} aria-label="Replay celebration sound" title="Replay celebration sound"><RotateCw size={15} /></button>
                </div>
                <div className="completion-body">
                    <div className="completion-col-celebration">
                        {/* Performance-matched Pilly and curriculum rating */}
                        <div className="completion-hero">
                            <div className="completion-mascot-glow">
                                {(!isPractice ? celebrationStars >= 1 : accuracy >= 50) ? (
                                    <DancingPillySprite
                                        size={122}
                                        alt="Pilly dancing in celebration"
                                        className="completion-pilly-mascot completion-dancing-pilly"
                                    />
                                ) : (
                                    <Mascot mascotType={pillyMood.expression} animationType="none" className="completion-pilly-mascot" />
                                )}
                            </div>

                            <div className="completion-header-text">
                                <div className="completion-badge-tag">
                                    <AppIcon name="xp" size={14} />
                                    <span>
                                        {isDailyReview
                                            ? "DAILY REVIEW COMPLETE"
                                            : isPractice
                                            ? "PRACTICE COMPLETED"
                                            : isMastery
                                            ? <><AppIcon name="trophy" size={16} tone="gold" /> UNIT MASTERED</>
                                            : "LEVEL COMPLETED"}
                                    </span>
                                </div>
                                <h1 className="completion-title">
                                    {isDailyReview
                                        ? "Daily Review Complete!"
                                        : isMastery
                                        ? (accuracy === 100 ? "Mastery Challenge Conquered!" : "Unit Mastered!")
                                        : (accuracy === 100 ? "100% Perfect Retention!" : "Great Session!")}
                                </h1>
                                <p className="completion-subtitle">
                                    {isDailyReview
                                        ? `Today's Short Daily Review is complete — ${correctCount} of ${totalQuestions} answered. Come back tomorrow for a fresh set!`
                                        : isPractice
                                        ? `Practice drill finished for ${lesson.title}`
                                        : `Stage complete: `}
                                    {!isPractice && <strong>{lesson.title}</strong>}
                                </p>
                            </div>
                        </div>
                        <p className="completion-pilly-quip">{pillyMood.line}</p>

                        {/* Three visual stars; Platinum retains its underlying mastery value. */}
                        {!isPractice && (
                            <div className="completion-stars-container">
                                <div
                                    ref={starsRef}
                                    className={`completion-stars-row ${bountyInfo.isPlatinum ? "stars-row-platinum" : ""}`}
                                    aria-label={bountyInfo.isPlatinum ? "Platinum 3-Star (0 Errors · 100% Flawless)" : `${bountyInfo.starsEarned} of 3 Stars Earned`}
                                >
                                    {[1, 2, 3].map((starNum) => {
                                        const isEarned = bountyInfo.isPlatinum || bountyInfo.starsEarned >= starNum;
                                        return (
                                            <div
                                                key={starNum}
                                                className={`completion-star-slot ${
                                                    bountyInfo.isPlatinum
                                                        ? "star-platinum-earned"
                                                        : isEarned
                                                        ? "star-earned"
                                                        : "star-empty"
                                                } star-slot-${starNum}`}
                                                style={{ animationDelay: `${getStarRevealDelayMs(starNum - 1)}ms` }}
                                                title={bountyInfo.isPlatinum ? "Platinum Tier (0 Errors)" : undefined}
                                            >
                                                <AppIcon name="star"
                                                    tone={bountyInfo.isPlatinum ? "platinum" : "gold"}
                                                    tier={bountyInfo.isPlatinum ? "platinum" : "gold"}
                                                    size={42}
                                                    className={`completion-star-icon ${
                                                        bountyInfo.isPlatinum
                                                            ? "star-platinum-filled"
                                                            : isEarned
                                                            ? "star-filled"
                                                            : ""
                                                    }`}
                                                    filled={bountyInfo.isPlatinum || isEarned}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className={`completion-star-tier-badge ${bountyInfo.isPlatinum ? "badge-platinum" : ""}`}>
                                    <span>{bountyInfo.isPlatinum ? "PLATINUM TIER" : bountyInfo.starsEarned === 3 ? "MASTERY" : bountyInfo.starsEarned > 0 ? "IN PROGRESS" : "KEEP PRACTICING"}</span>
                                    <span aria-hidden="true">•</span><span>{bountyInfo.isPlatinum ? "0 Errors" : `${bountyInfo.starsEarned} / 3 Stars`}</span>
                                    {currentUnitMastery && <><span aria-hidden="true">•</span><span>Unit Mastery {currentUnitMastery.earnedStars}/{currentUnitMastery.maxStars}</span></>}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="completion-col-details">
                        {rewardCapNote && <p className="completion-cap-note" role="status">{rewardCapNote}</p>}
                        <div className="completion-stats-ribbon" aria-label="Session metrics">
                            <div className="stat-item xp-accent"><AppIcon name="xp" size={18} /><div className="stat-meta"><strong className="stat-val">+{animatedXp} XP</strong><span className="stat-lbl">Earned</span></div></div>
                            <div data-hud-diamonds className="stat-item gem-accent"><AppIcon name="diamond" tone="secondary" className="stat-gem-img-tiny" /><div className="stat-meta"><strong className="stat-val">+{animatedGems}</strong><span className="stat-lbl">{isPractice ? "Practice Stipend" : "Diamonds"}</span></div></div>
                            <div className="stat-item target-accent"><AppIcon name="practice" size={18} /><div className="stat-meta"><strong className="stat-val">{animatedAccuracy}%</strong><span className="stat-lbl">Accuracy</span></div></div>
                            <div className="stat-item time-accent"><Clock size={18} /><div className="stat-meta"><strong className="stat-val">{durationInfo.elapsedLabel}</strong><span className="stat-lbl">Duration · {durationInfo.paceLabel}</span></div></div>
                        </div>
                        {triggeredQuests.length > 0 && <section className="completion-quests-card" aria-label="Quest progress">
                            <h2>Quests Advanced</h2>
                            {triggeredQuests.map((quest) => <div key={quest.id} className="completion-quest-chip">
                                <div><strong>{quest.title}</strong><span>+{quest.delta} · {quest.current}/{quest.target}</span></div>
                                <div className="completion-quest-track" role="progressbar" aria-label={quest.title} aria-valuenow={quest.current} aria-valuemin={0} aria-valuemax={quest.target}><span style={{ width: `${quest.percentage}%` }} /></div>
                                {quest.newlyClaimable && <Link to="/quests">Claim +{quest.diamondsReward} <AppIcon name="diamond" size={13} /></Link>}
                            </div>)}
                        </section>}
                        {/* Heart restored notice if practice session restored heart */}
                        {heartRestored && (
                            <div className="completion-heart-restore-pill">
                                <AppIcon name="heart" tone="danger" className="restore-heart-icon" />
                                <span>+1 Heart Restored via Practice Hub!</span>
                            </div>
                        )}

                        {/* Unlocked Badges celebration */}
                        {newBadges.length > 0 && (
                            <div className="completion-unlocked-banner">
                                <AppIcon name="trophy" size={20} className="trophy-gold" />
                                <div className="unlocked-text">
                                    <strong>{newBadges[0].title}</strong>
                                    <span>{newBadges[0].description}</span>
                                </div>
                            </div>
                        )}

                        {/* Remediation-Gated Progression Callout (Guskey, 2020; Shortt et al., 2023) */}
                        {user?.hearts === 0 && !isPractice && (
                            <div className="completion-remediation-gate-banner">
                                <div className="remediation-gate-icon">
                                    <RotateCcw size={22} />
                                </div>
                                <div className="remediation-gate-text">
                                    <strong>Out of Hearts (0/5)</strong>
                                    <p>
                                        New stages are paused. Finish a drill in the Practice Hub to restore Hearts and continue.
                                    </p>
                                </div>
                            </div>
                        )}

                        {pendingNpcPin && !pendingNpcPin.gatesMastery && <p className="completion-npc-checkpoint-note" role="status">NPC Checkpoint Unlocked: {pendingNpcPin.name} — {pendingNpcPin.sceneTitle}!</p>}
                                    {showPreMasteryCallout && <p className="completion-unit-gate-note" role="status">Final Check Ready: Meet {preMasteryPin?.name} on the Pharmacy Map to unlock Unit Mastery!</p>}
                                    {showUnitMasteryGateCallout && (
                                        <p className="completion-unit-gate-note" role="status">
                                            Zone Mastery: <strong>{currentUnitMastery.earnedStars} / {currentUnitMastery.maxStars} Stars</strong> — earn 3-Star Platinum (0 errors) on all {currentUnitMastery.totalLevels} stages to unlock Zone {(currentUnit.unitNumber || 1) + 1}.
                                        </p>
                                    )}

                        <section className={`completion-review-pane ${isBreakdownOpen ? "breakdown-open" : ""}`}>
                            <button type="button" className="completion-breakdown-toggle" aria-expanded={isBreakdownOpen} aria-controls="completion-review-list" onClick={() => setIsBreakdownOpen((open) => !open)}>
                                <span>Session Breakdown <span aria-hidden="true">•</span> {correctCount}/{totalQuestions} Correct</span>
                                <span className="completion-breakdown-action">{isBreakdownOpen ? "Hide Details" : "Show Details"}<ChevronRight size={16} /></span>
                            </button>
                            <div className="completion-review-drawer" inert={!isBreakdownOpen}><div className="completion-review-drawer-content">
                            <div id="completion-review-list" className="review-accordion-list" role="list">
                                {(session.answers || []).map((ans, idx) => {
                                    const { subject, category, qType, explanation } = resolveQuestionMeta(ans);
                                    const isCorrect = Boolean(ans.isCorrect);
                                    const isExpanded = Boolean(expandedItems[idx]);

                                    let selectedDisplay = ans.selectedAnswer;
                                    let correctDisplay = ans.correctAnswer;

                                    if (qType === "matching") {
                                        selectedDisplay = isCorrect ? "All pairs matched correctly" : "Incomplete or mismatched pairs";
                                        correctDisplay = ans.correctAnswer || "Documented ISMP LASA pairs";
                                    }

                                    return (
                                        <div
                                            key={idx}
                                            className={`accordion-item-wrap ${isCorrect ? "item-correct" : "item-incorrect"}`}
                                            role="listitem"
                                        >
                                            <button
                                                type="button"
                                                className="accordion-trigger-row"
                                                onClick={() => toggleItem(idx)}
                                                aria-expanded={isExpanded}
                                                aria-controls={`breakdown-content-${idx}`}
                                            >
                                                <div className="accordion-left-meta">
                                                    <ChevronRight
                                                        size={16}
                                                        className={`accordion-chevron-icon ${isExpanded ? "open" : ""}`}
                                                    />
                                                    <span className="accordion-subject-text">{subject}</span>
                                                    <span className="accordion-category-badge">{category}</span>
                                                </div>
                                                <div className="accordion-right-meta">
                                                    <span className={`status-pill ${isCorrect ? "status-correct" : "status-incorrect"}`}>
                                                        {isCorrect ? (
                                                            <>
                                                                <Check size={12} strokeWidth={3} />
                                                                <span>CORRECT</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <X size={12} strokeWidth={3} />
                                                                <span>INCORRECT</span>
                                                            </>
                                                        )}
                                                    </span>
                                                </div>
                                            </button>

                                            {isExpanded && (
                                                <div
                                                    id={`breakdown-content-${idx}`}
                                                    className="accordion-detail-drawer"
                                                >
                                                    <div className="detail-answer-box">
                                                        <div className={`detail-line ${isCorrect ? "line-correct" : "line-incorrect"}`}>
                                                            <span className="detail-lbl">Your answer:</span>
                                                            <div className="detail-val-group">
                                                                <span className={`detail-val ${!isCorrect ? "val-struck" : ""}`}>{selectedDisplay}</span>
                                                                {isCorrect ? (
                                                                    <Check size={14} className="icon-check-green" />
                                                                ) : (
                                                                    <X size={14} className="icon-cross-red" />
                                                                )}
                                                            </div>
                                                        </div>

                                                        {!isCorrect && (
                                                            <div className="detail-line line-solution">
                                                                <span className="detail-lbl">Correct answer:</span>
                                                                <div className="detail-val-group">
                                                                    <span className="detail-val val-highlight">{correctDisplay}</span>
                                                                    <Check size={14} className="icon-check-green" />
                                                                </div>
                                                            </div>
                                                        )}

                                                        {explanation && (
                                                            <div className="detail-explanation-card">
                                                                <span className="explanation-badge">Clinical Rationale:</span>
                                                                <p className="explanation-body">{explanation}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            </div></div>
                        </section>
                    </div>
                </div>
                <footer className="completion-footer-actions">
                    <div className="completion-footer-secondary">
                        <Link to="/learn" state={mapRewardState} className="completion-text-link">Return to Dashboard</Link>
                        {hasClaimableQuest && <Link to="/quests" className="completion-text-link completion-claim-link">Claim Quests</Link>}
                    </div>
                    <Link to={primaryReturnTo} state={primaryReturnsToLearn ? mapRewardState : undefined} className="duo-button duo-button-primary completion-btn-large">
                        {user?.hearts === 0 && !isPractice ? <><RotateCcw size={18} /><span>RESTORE HEARTS IN PRACTICE HUB</span></>
                            : isPractice ? <><AppIcon name="practice" size={18} /><span>RETURN TO PRACTICE HUB</span></>
                            : pendingNpcPin ? <><span>MEET {(pendingNpcPin.name.split(" (")[0]).toUpperCase()} ({pendingNpcPin.gatesMastery ? "FINAL CHECK" : pendingNpcPin.checkpointLabel.toUpperCase()})</span><ArrowRight size={18} /></>
                            : <><span>{nextLevelInfo?.isUnlocked ? "CONTINUE TO NEXT LEVEL" : "CONTINUE TO DASHBOARD"}</span><ArrowRight size={18} /></>}
                    </Link>
                </footer>
            </div>
        </div>
    );
}

export default LessonCompletion;
