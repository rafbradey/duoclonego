import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
    Award,
    Target,
    Sparkles,
    Trophy,
    ArrowRight,
    Check,
    X,
    ChevronRight,
    Layers,
    Dumbbell,
    Star,
    RotateCcw
} from "lucide-react";
import Mascot from "../Mascot/Mascot.jsx";
import { calculateLessonXP } from "../../services/lessonEngine.js";
import {
    getCurrentUser,
    updateUserProgress,
    restoreHeart,
    calculateLevelStarsAndBounty,
    MAX_HEARTS
} from "../../services/userService.js";
import { getNewlyUnlockedBadges } from "../../services/badgeService.js";
import { getNextLevel, getUnitMasteryStatus } from "../../services/lessonService.js";
import { allLevels, allUnits } from "../../data/levels/index.js";
import diamondIcon from "../../assets/items/diamond.png";
import heartIcon from "../../assets/items/heart.png";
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
    const qType = ans?.questionType || refQ?.type || "multiple_choice";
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

function LessonCompletion({ session, lesson }) {
    const hasAwarded = useRef(false);
    const [user, setUser] = useState(null);
    const [newBadges, setNewBadges] = useState([]);
    const [awardedGems, setAwardedGems] = useState(null);

    const isPractice = Boolean(lesson?.isPractice);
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

    const [heartRestored, setHeartRestored] = useState(false);
    const [expandedItems, setExpandedItems] = useState({});

    const toggleItem = (idx) => {
        setExpandedItems((prev) => ({
            ...prev,
            [idx]: !prev[idx]
        }));
    };

    const toggleAll = () => {
        const answers = session?.answers || [];
        const allOpen = answers.length > 0 && answers.every((_, i) => expandedItems[i]);
        if (allOpen) {
            setExpandedItems({});
        } else {
            const nextState = {};
            answers.forEach((_, i) => {
                nextState[i] = true;
            });
            setExpandedItems(nextState);
        }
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
                    const deltaGems = isPractice ? 10 : liveBounty.bountyDelta;

                    const updatedUser = await updateUserProgress({
                        xpToAdd: xpEarned,
                        diamondsToAdd: deltaGems,
                        completedLessonId: isPractice ? null : lesson.id,
                        practiceSessionCompleted: isPractice,
                        levelStarsUpdate: isPractice ? null : { [lesson.id]: liveBounty.newBestStars },
                        levelBountiesUpdate: isPractice ? null : { [lesson.id]: liveBounty.newClaimedTotal },
                        levelAttempt: {
                            level_id: lesson.id,
                            score: correctCount,
                            accuracy
                        }
                    });
                    if (updatedUser) {
                        setAwardedGems(deltaGems);
                        setUser(updatedUser);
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
                }
            }
            awardProgress();
        }
    }, [session, lesson, xpEarned, isPractice, accuracy, correctCount, errors, totalQuestions]);

    // Determine next level in the curriculum hierarchy and current unit's 24-star mastery status
    const nextLevelInfo = (!isPractice && lesson?.id) ? getNextLevel(lesson.id, user) : null;
    const currentUnit = (!isPractice && lesson?.unitId)
        ? allUnits.find((u) => u.id === lesson.unitId || String(u.unitNumber) === String(lesson.unitNumber))
        : null;
    const currentUnitMastery = currentUnit ? getUnitMasteryStatus(currentUnit, user) : null;
    const showUnitMasteryGateCallout = Boolean(
        !isPractice &&
        nextLevelInfo &&
        !nextLevelInfo.isUnlocked &&
        currentUnit &&
        currentUnitMastery &&
        !currentUnitMastery.isUnitMastered
    );

    if (!session || !lesson) return null;

    const mascotType = accuracy >= 80 ? "maracas" : "default";
    const mascotAnimation = accuracy >= 80 ? "dance" : "bounce";

    return (
        <div className="completion-root">
            <div className="completion-card duo-card">
                {/* 1. Ambient Celebratory Mascot Hero (Option A+ Minimalist Hybrid) */}
                <div className="completion-hero">
                    <div className="completion-mascot-glow">
                        <Mascot mascotType={mascotType} size={220} animationType={mascotAnimation} />
                    </div>

                    <div className="completion-header-text">
                        <div className="completion-badge-tag">
                            <Sparkles size={14} />
                            <span>
                                {isPractice
                                    ? "PRACTICE COMPLETED"
                                    : isMastery
                                    ? "🏆 UNIT MASTERED"
                                    : "LEVEL COMPLETED"}
                            </span>
                        </div>
                        <h1 className="completion-title">
                            {isMastery
                                ? (accuracy === 100 ? "Mastery Challenge Conquered!" : "Unit Mastered!")
                                : (accuracy === 100 ? "100% Perfect Retention!" : "Great Session!")}
                        </h1>
                        <p className="completion-subtitle">
                            {isPractice
                                ? `You completed retrieval review for ${lesson.title}`
                                : `You completed retrieval training for `}
                            {!isPractice && <strong>{lesson.title}</strong>}
                        </p>
                    </div>
                </div>

                {/* 2. Star Mastery Rating & Bounty Delta Display (Zainuddin et al., 2020; Landers et al., 2021) */}
                {!isPractice && (
                    <div className="completion-stars-container">
                        <div
                            className={`completion-stars-row ${bountyInfo.isPlatinum ? "stars-row-platinum" : ""}`}
                            aria-label={`${bountyInfo.isPlatinum ? "Platinum 4-Star (0 Errors · 100% Flawless)" : `${bountyInfo.starsEarned} of 4 Stars Earned`}`}
                        >
                            {[1, 2, 3, 4].map((starNum) => {
                                const isPlatinumSlot = starNum === 4;
                                const isEarned = bountyInfo.isPlatinum
                                    ? true
                                    : (!isPlatinumSlot && bountyInfo.starsEarned >= starNum);
                                return (
                                    <div
                                        key={starNum}
                                        className={`completion-star-slot ${
                                            bountyInfo.isPlatinum
                                                ? "star-platinum-earned"
                                                : isEarned
                                                ? "star-earned"
                                                : isPlatinumSlot
                                                ? "star-empty star-platinum-slot"
                                                : "star-empty"
                                        } star-slot-${starNum}`}
                                        title={isPlatinumSlot ? "4th Star: Platinum Tier (0 Errors)" : undefined}
                                    >
                                        <Star
                                            size={isPlatinumSlot ? 38 : 42}
                                            className={`completion-star-icon ${
                                                bountyInfo.isPlatinum
                                                    ? "star-platinum-filled"
                                                    : isEarned
                                                    ? "star-filled"
                                                    : ""
                                            }`}
                                            fill={bountyInfo.isPlatinum ? "#00f0ff" : isEarned ? "#ffc800" : "none"}
                                        />
                                    </div>
                                );
                            })}
                        </div>

                        {bountyInfo.isPlatinum ? (
                            <div className="completion-star-tier-badge badge-platinum">
                                <Sparkles size={14} />
                                <span>💎 PLATINUM TIER · 0 ERRORS (FLAWLESS PRECISION)</span>
                            </div>
                        ) : bountyInfo.starsEarned === 3 ? (
                            <div className="completion-star-tier-badge">
                                <Sparkles size={14} />
                                <span>3 STARS · MASTERY (1 ERROR)</span>
                            </div>
                        ) : bountyInfo.starsEarned === 2 ? (
                            <div className="completion-star-tier-badge">
                                <Sparkles size={14} />
                                <span>2 STARS · PROFICIENT (2 ERRORS)</span>
                            </div>
                        ) : bountyInfo.starsEarned === 1 ? (
                            <div className="completion-star-tier-badge">
                                <Sparkles size={14} />
                                <span>1 STAR · COMPETENT (3 ERRORS)</span>
                            </div>
                        ) : (
                            <div className="completion-star-tier-badge badge-unranked">
                                <Sparkles size={14} />
                                <span>0 STARS · NEEDS PRACTICE (4+ ERRORS)</span>
                            </div>
                        )}

                        <div className="completion-bounty-callout">
                            {bountyInfo.bountyDelta > 0 ? (
                                <span className={`bounty-delta-text ${bountyInfo.isPlatinum ? "bounty-platinum-text" : ""}`}>
                                    +{bountyInfo.bountyDelta} 💎 {bountyInfo.isPlatinum
                                        ? (bountyInfo.alreadyClaimed >= 50
                                            ? "Platinum Precision Bonus (+15 💎 Overlearning Reward)"
                                            : "First-Time Platinum Bounty (65 💎 Flawless Precision)")
                                        : bountyInfo.alreadyClaimed > 0
                                        ? `Unclaimed Bounty Delta (${bountyInfo.targetBounty} - ${bountyInfo.alreadyClaimed} claimed)`
                                        : "Level Bounty Claimed!"}
                                </span>
                            ) : bountyInfo.alreadyClaimed >= 65 ? (
                                <span className="bounty-capped-text">
                                    💎 65/65 Platinum Mastery Achieved · Zero Dispensing Errors
                                </span>
                            ) : bountyInfo.alreadyClaimed >= 50 ? (
                                <span className="bounty-neutral-text">
                                    💎 Replay with 0 errors to unlock Platinum Star &amp; +15 bonus diamonds!
                                </span>
                            ) : bountyInfo.alreadyClaimed > 0 ? (
                                <span className="bounty-neutral-text">
                                    💎 Replay with fewer errors to earn up to +{65 - bountyInfo.alreadyClaimed} more diamonds!
                                </span>
                            ) : (
                                <span className="bounty-neutral-text">
                                    💎 Replay with ≤3 errors to unlock your first star and earn up to +65 diamonds!
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {/* 3. Unified Rich Stat Ribbon (Option A+ Seamless Bar with Dividers) */}
                <div className="completion-stats-ribbon">
                    <div className="stat-item xp-accent">
                        <div className="stat-bubble">
                            <Award size={18} />
                        </div>
                        <div className="stat-meta">
                            <span className="stat-val">+{xpEarned} XP</span>
                            <span className="stat-lbl">Earned</span>
                        </div>
                    </div>

                    <div className="stat-divider" />

                    <div className="stat-item gem-accent">
                        <div className="stat-bubble">
                            <img src={diamondIcon} alt="Gems" className="stat-gem-img-tiny" />
                        </div>
                        <div className="stat-meta">
                            <span className="stat-val">+{gemsEarned}</span>
                            <span className="stat-lbl">{isPractice ? "Practice Stipend" : "Diamonds"}</span>
                        </div>
                    </div>

                    <div className="stat-divider" />

                    <div className="stat-item target-accent">
                        <div className="stat-bubble">
                            <Target size={18} />
                        </div>
                        <div className="stat-meta">
                            <span className="stat-val">{accuracy}%</span>
                            <span className="stat-lbl">Accuracy</span>
                        </div>
                    </div>
                </div>

                {/* Heart restored notice if practice session restored heart */}
                {heartRestored && (
                    <div className="completion-heart-restore-pill">
                        <img src={heartIcon} alt="Heart" className="restore-heart-icon" />
                        <span>+1 Heart Restored via Practice Hub!</span>
                    </div>
                )}

                {/* Unlocked Badges celebration */}
                {newBadges.length > 0 && (
                    <div className="completion-unlocked-banner">
                        <Trophy size={20} className="trophy-gold" />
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
                            <strong>Stamina Depleted (0/5 Hearts)</strong>
                            <p>
                                Progress to new curriculum levels is paused. Remediate your missed medications in the Practice Hub to restore your hearts!
                            </p>
                        </div>
                    </div>
                )}

                {/* 4. Primary & Secondary Actions */}
                <div className="completion-actions">
                    {user?.hearts === 0 && !isPractice ? (
                        <>
                            <Link to="/practice?mode=mistakes" className="duo-button duo-button-primary completion-btn-large">
                                <RotateCcw size={18} />
                                <span>RESTORE HEARTS IN PRACTICE HUB</span>
                            </Link>
                            <Link to="/learn" className="completion-text-link">
                                Return to Dashboard
                            </Link>
                        </>
                    ) : isPractice ? (
                        <>
                            <Link to="/practice" className="duo-button duo-button-primary completion-btn-large">
                                <Dumbbell size={18} />
                                <span>RETURN TO PRACTICE HUB</span>
                            </Link>
                            <Link to="/learn" className="completion-text-link">
                                Return to Dashboard
                            </Link>
                        </>
                    ) : nextLevelInfo && nextLevelInfo.isUnlocked ? (
                        <>
                            <Link to={nextLevelInfo.route} className="duo-button duo-button-primary completion-btn-large">
                                <span>CONTINUE TO NEXT LEVEL</span>
                                <ArrowRight size={18} />
                            </Link>
                            <Link to="/learn" className="completion-text-link">
                                Return to Dashboard
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link to="/learn" className="duo-button duo-button-primary completion-btn-large">
                                <span>CONTINUE TO DASHBOARD</span>
                                <ArrowRight size={18} />
                            </Link>

                        </>
                    )}
                </div>

                            {showUnitMasteryGateCallout && (
                                <p className="completion-unit-gate-note" role="status">
                                    Unit Mastery Progress: <strong>{currentUnitMastery.earnedStars} / {currentUnitMastery.maxStars} Stars</strong> — Achieve 4-Star Platinum (0 errors) on all {currentUnitMastery.totalLevels} stages to unlock Unit {(currentUnit.unitNumber || 1) + 1}.
                                </p>
                            )}

                {/* 4. Interactive Review Drawer with Toggle Details Button */}
                <div className="completion-review-pane">
                    <div className="review-section-header">
                        <div className="review-header-title-block">
                            <span className="review-title">Session Breakdown</span>
                            <span className="review-count-tag">{correctCount} / {totalQuestions} Correct</span>
                        </div>
                        <button
                            type="button"
                            className="review-expand-all-btn"
                            onClick={toggleAll}
                            title="Toggle all question details"
                        >
                            <Layers size={13} />
                            <span>Toggle Details</span>
                        </button>
                    </div>

                    <div className="review-accordion-list" role="list">
                        {session.answers.map((ans, idx) => {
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
                </div>
            </div>
        </div>
    );
}

export default LessonCompletion;
