import RewardChips from "../../components/icons/RewardChips.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound, playQuestClaimSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount, triggerXpFly, getXpBurstCount } from "../../utils/diamondFly.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { Clock, ArrowRight, X, Sparkles, Loader2 } from "lucide-react";
import HubHero from "../../components/HubHero/HubHero.jsx";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getUserBadges } from "../../services/badgeService.js";
import "./Quests.css";

function formatMidnightCountdown(now = new Date()) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const totalSeconds = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
}

function useMidnightCountdown() {
    const [remaining, setRemaining] = useState(() => formatMidnightCountdown());

    useEffect(() => {
        const tick = () => setRemaining(formatMidnightCountdown());
        tick();
        const interval = setInterval(tick, 1000);
        window.addEventListener("focus", tick);
        document.addEventListener("visibilitychange", tick);
        return () => {
            clearInterval(interval);
            window.removeEventListener("focus", tick);
            document.removeEventListener("visibilitychange", tick);
        };
    }, []);

    return remaining;
}

function QuestIcon({ iconName, size = 20 }) {
    switch (iconName) {
        case "Energy":
            return <AppIcon name="xp" size={size} />;
        case "Pencil": return <AppIcon name="overview" size={size} />;
        case "Layers": return <AppIcon name="overview" size={size} />;
        case "ShieldAlert": return <AppIcon name="alert-seal" size={size} />;
        case "Sparkles": return <AppIcon name="xp" size={size} />;
        case "Flame": return <AppIcon name="streak" size={size} />;
        case "Crown": return <AppIcon name="trophy" size={size} />;
        case "BookOpen": return <AppIcon name="guidebook" size={size} />;
        case "Target": return <AppIcon name="practice" size={size} />;
        case "Trophy": return <AppIcon name="trophy" size={size} />;
        case "Star": return <AppIcon name="star" size={size} />;
        case "Users": return <AppIcon name="profile" size={size} />;
        case "Brain": return <AppIcon name="practice" size={size} />;
        default: return <AppIcon name="trophy" size={size} />;
    }
}

function SegmentedProgressBar({ quest }) {
    const segmentCount = quest.target <= 10 ? quest.target : 6;
    const ratio = quest.target > 0 ? Math.min(1, Math.max(0, quest.current / quest.target)) : 0;
    const filledUnits = ratio * segmentCount;

    return (
        <div
            className="quest-segmented-bar"
            data-testid={`quest-progress-${quest.id}`}
            role="progressbar"
            aria-label={`${quest.title} progress`}
            aria-valuenow={quest.current}
            aria-valuemin={0}
            aria-valuemax={quest.target}
        >
            {Array.from({ length: segmentCount }, (_, idx) => {
                const segmentFill = Math.min(1, Math.max(0, filledUnits - idx));
                const pct = Math.round(segmentFill * 100);
                return (
                    <span key={idx} className={`quest-segment-slot${pct >= 100 ? " is-filled" : ""}`}>
                        <span
                            className={`quest-segment-fill ${quest.colorClass}`}
                            style={{ width: `${pct}%` }}
                        />
                    </span>
                );
            })}
        </div>
    );
}

function QuestRowCard({ quest, claimingId, isCollectingAll, onClaim, recentlyClaimedKey }) {
    const isBusy = Boolean(claimingId) || isCollectingAll;
    const isClaimingThis = claimingId === quest.rewardKey;

    return (
        <article
            className={`quest-card ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.canClaim ? "is-claimable" : ""} ${quest.isCompleted ? "completed" : ""} ${quest.isClaimed ? "is-claimed" : ""}`}
            data-quest-id={quest.id}
        >
            <div className="quest-left">
                <div className={`quest-icon-wrap ${quest.colorClass}`}>
                    <QuestIcon iconName={quest.iconName} size={22} />
                </div>
                <div className="quest-details">
                    <div className="quest-title-row">
                        <h3 className="quest-name">{quest.title}</h3>
                        <span className="quest-progress-text">
                            {quest.current} / {quest.target}
                        </span>
                    </div>
                    <p className="quest-desc">{quest.desc}</p>
                    <SegmentedProgressBar quest={quest} />
                </div>
            </div>

            <div className="quest-right">
                {recentlyClaimedKey === quest.rewardKey && (
                    <RewardChips className="drawer-claim-pop ui-floating-reward" diamonds={quest.diamondsReward} xp={quest.xpReward} />
                )}
                <RewardChips className="quest-reward-pill" diamonds={quest.diamondsReward} xp={quest.xpReward} />
                {quest.isClaimed ? (
                    <span className="quest-status-badge done">
                        <AppIcon name="check-seal" size={16} /> Claimed
                    </span>
                ) : quest.canClaim ? (
                    <button
                        type="button"
                        data-testid={`quest-claim-btn-${quest.id}`}
                        className="duo-button duo-button-primary quest-claim-btn"
                        onClick={(event) => onClaim(quest, event)}
                        disabled={isBusy}
                    >
                        {isClaimingThis ? (
                            <>
                                <Loader2 size={14} className="spin-icon" />
                                <span>Claiming…</span>
                            </>
                        ) : (
                            "Claim"
                        )}
                    </button>
                ) : (
                    <Link
                        to={quest.actionRoute || "/learn"}
                        data-testid={`quest-go-btn-${quest.id}`}
                        className="duo-button duo-button-secondary quest-go-btn"
                        onClick={() => playNavTapSound()}
                    >
                        <span>{quest.actionLabel || "Go"}</span>
                        <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                )}
            </div>
        </article>
    );
}

function Quests() {
    const [recentlyClaimedKey, pulseClaimed] = useTransientFeedback(1400);
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const today = useLocalToday();
    const midnightCountdown = useMidnightCountdown();
    const [claimingId, setClaimingId] = useState(null);
    const [isCollectingAll, setIsCollectingAll] = useState(false);
    const [claimError, setClaimError] = useState("");

    useEffect(() => {
        let isMounted = true;
        async function loadUser() {
            try {
                const data = await getCurrentUser();
                if (isMounted && data) {
                    setUser(data);
                }
            } catch (err) {
                console.error("Failed to load user in Quests:", err);
            }
        }
        loadUser();

        const handleUserUpdated = (e) => {
            if (e.detail?.user) {
                setUser(e.detail.user);
            }
        };

        window.addEventListener("duoclongo:user-updated", handleUserUpdated);

        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    const questTiers = useMemo(() => getAllQuests(user, today), [user, today]);
    const badgeData = useMemo(() => getUserBadges(user), [user]);

    const claimableQuests = useMemo(
        () => questTiers.all.filter((quest) => quest.canClaim),
        [questTiers.all]
    );
    const totalClaimableDiamonds = useMemo(
        () => claimableQuests.reduce((sum, quest) => sum + (Number(quest.diamondsReward) || 0), 0),
        [claimableQuests]
    );
    const totalClaimableXp = useMemo(
        () => claimableQuests.reduce((sum, quest) => sum + (Number(quest.xpReward) || 0), 0),
        [claimableQuests]
    );

    const handleClaim = async (quest, event) => {
        const rect = event?.currentTarget?.getBoundingClientRect();
        if (claimingId || isCollectingAll) return;
        setClaimingId(quest.rewardKey);
        setClaimError("");

        try {
            const result = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            if (result.success !== false) {
                playQuestClaimSound();
                launchMiniConfetti(rect, { count: 30 });
                if (quest.diamondsReward > 0) {
                    triggerDiamondFly({ fromRect: rect, count: getDiamondBurstCount(quest.diamondsReward), diamonds: quest.diamondsReward });
                }
                if (quest.xpReward > 0) {
                    triggerXpFly({ fromRect: rect, count: getXpBurstCount(quest.xpReward), xp: quest.xpReward });
                }
                pulseClaimed(quest.rewardKey);
            }
        } catch (err) {
            setClaimError(err.message || "Failed to claim reward.");
        } finally {
            setClaimingId(null);
        }
    };

    const handleCollectAll = async (event) => {
        if (claimingId || isCollectingAll || claimableQuests.length === 0) return;
        const rect = event?.currentTarget?.getBoundingClientRect();
        const queue = [...claimableQuests];
        setIsCollectingAll(true);
        setClaimError("");

        let collectedCount = 0;
        let collectedDiamonds = 0;
        let collectedXp = 0;
        let lastKey = null;
        let lastError = null;

        try {
            for (const quest of queue) {
                try {
                    const result = await claimQuestReward({
                        rewardKey: quest.rewardKey,
                        sourceType: quest.sourceType,
                        xpReward: quest.xpReward,
                        diamondsReward: quest.diamondsReward,
                        questTitle: quest.title
                    });
                    if (result.success !== false) {
                        collectedCount += 1;
                        collectedDiamonds += Number(quest.diamondsReward) || 0;
                        collectedXp += Number(quest.xpReward) || 0;
                        lastKey = quest.rewardKey;
                    }
                } catch (err) {
                    lastError = err;
                }
            }

            if (collectedCount > 0) {
                playQuestClaimSound();
                launchMiniConfetti(rect, { count: 48 });
                if (collectedDiamonds > 0) {
                    triggerDiamondFly({
                        fromRect: rect,
                        count: getDiamondBurstCount(collectedDiamonds),
                        diamonds: collectedDiamonds
                    });
                }
                if (collectedXp > 0) {
                    triggerXpFly({
                        fromRect: rect,
                        count: getXpBurstCount(collectedXp),
                        xp: collectedXp
                    });
                }
                if (lastKey) pulseClaimed(lastKey);
            } else if (lastError) {
                setClaimError(lastError.message || "Could not collect rewards.");
            }
        } finally {
            setIsCollectingAll(false);
        }
    };

    const dailyReadyCount = questTiers.daily.filter((q) => q.canClaim).length;
    const progressionReadyCount = questTiers.progression.filter((q) => q.canClaim).length;
    const globalReadyCount = questTiers.global.filter((q) => q.canClaim).length;

    return (
        <div className="quests-container">
            {shouldShowGuide({ user, guideId: "quests_board", modalOpen: guideModalOpen }) && (
                <ContextualGuide key={user.id} guideId="quests_board" steps={CONTEXTUAL_GUIDES.quests_board} />
            )}

            {/* Top Hero Banner with Live Midnight Countdown + COLLECT ALL */}
            <HubHero
                zoneKey="prescription_counter"
                eyebrow="ROTATION MISSIONS"
                title="Quests & Achievements"
                subtitle="Clear zone milestones, daily checks, and career goals to earn Diamonds and XP."
                iconName="quests"
                pillyExpression="happy"
                accentColor="#ba8451"
            >
                <div className="quests-hero-controls">
                    <div className="quests-hero-kpi-row">
                        <span className="hub-kpi-chip">Claimable Rewards <strong>{questTiers.claimableCount}</strong></span>
                        <span className="hub-kpi-chip">Completed Quests <strong>{questTiers.all.filter((quest) => quest.isCompleted).length}</strong></span>
                        <span className="hub-kpi-chip">Diamonds <strong>{user?.diamonds ?? 0}</strong></span>
                        <span className="quests-hero-countdown" data-testid="quests-midnight-countdown" title="Daily Quests reset at local midnight">
                            <Clock size={14} aria-hidden="true" />
                            <span>Resets in <time>{midnightCountdown}</time></span>
                        </span>
                    </div>

                    <button
                        type="button"
                        data-testid="quests-collect-all-btn"
                        className={`duo-button ${claimableQuests.length > 0 ? "duo-button-primary" : "duo-button-secondary"} quests-collect-all-btn`}
                        disabled={claimableQuests.length === 0 || isCollectingAll || Boolean(claimingId)}
                        onClick={handleCollectAll}
                    >
                        {isCollectingAll ? (
                            <>
                                <Loader2 size={16} className="spin-icon" />
                                <span>COLLECTING…</span>
                            </>
                        ) : claimableQuests.length > 0 ? (
                            <>
                                <Sparkles size={16} aria-hidden="true" />
                                <span>COLLECT ALL ({claimableQuests.length})</span>
                                <span className="quests-collect-all-totals">
                                    <AppIcon name="diamond" size={14} />
                                    <span>{totalClaimableDiamonds}</span>
                                    <span aria-hidden="true">/</span>
                                    <AppIcon name="xp" size={14} />
                                    <span>{totalClaimableXp} XP</span>
                                </span>
                            </>
                        ) : (
                            <span>ALL REWARDS COLLECTED</span>
                        )}
                    </button>
                </div>
            </HubHero>

            {/* Inline Error Alert (never blocks top HUD bar) */}
            {claimError && (
                <div className="quests-inline-error" role="alert">
                    <AppIcon name="alert-seal" size={18} />
                    <span>{claimError}</span>
                    <button
                        type="button"
                        className="toast-close-btn"
                        onClick={() => setClaimError("")}
                        aria-label="Close error message"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* SECTION 1: DAILY QUESTS */}
            <section data-guide-target="quests-daily" className="quests-section" aria-labelledby="daily-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="streak" size={20} style={{ color: "var(--color-secondary)" }} />
                        <h2 id="daily-quests-title">Daily Quests</h2>
                        {dailyReadyCount > 0 && <span className="quests-section-ready-pill">{dailyReadyCount} ready</span>}
                    </div>
                    <div className="quests-reset-timer">
                        <Clock size={14} aria-hidden="true" />
                        <span>Resets in <time>{midnightCountdown}</time></span>
                    </div>
                </div>

                <div className="daily-quests-list">
                    {questTiers.daily.map((quest) => (
                        <QuestRowCard
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            isCollectingAll={isCollectingAll}
                            onClaim={handleClaim}
                            recentlyClaimedKey={recentlyClaimedKey}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 2: PROGRESSION QUESTS */}
            <section data-guide-target="quests-progression" className="quests-section" aria-labelledby="progression-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="quests" size={20} style={{ color: "var(--color-primary)" }} />
                        <h2 id="progression-quests-title">Progression Quests</h2>
                        {progressionReadyCount > 0 && <span className="quests-section-ready-pill">{progressionReadyCount} ready</span>}
                    </div>
                    <div className="quests-reset-timer">
                        <span>Pharmacy Map Milestones</span>
                    </div>
                </div>

                <div className="daily-quests-list">
                    {questTiers.progression.map((quest) => (
                        <QuestRowCard
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            isCollectingAll={isCollectingAll}
                            onClaim={handleClaim}
                            recentlyClaimedKey={recentlyClaimedKey}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 3: GLOBAL ONE-TIME ACHIEVEMENTS */}
            <section className="quests-section" aria-labelledby="global-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="trophy" size={20} tone="gold" />
                        <h2 id="global-quests-title">Global One-Time Achievements</h2>
                        {globalReadyCount > 0 && <span className="quests-section-ready-pill">{globalReadyCount} ready</span>}
                    </div>
                    <div className="quests-reset-timer">
                        <span>Claimable once per account</span>
                    </div>
                </div>

                <div className="daily-quests-list">
                    {questTiers.global.map((quest) => (
                        <QuestRowCard
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            isCollectingAll={isCollectingAll}
                            onClaim={handleClaim}
                            recentlyClaimedKey={recentlyClaimedKey}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 4: LASA MILESTONES & BADGES PREVIEW */}
            <section className="quests-section" aria-labelledby="milestones-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="xp" size={20} tone="gold" />
                        <h2 id="milestones-title">LASA Mastery Badges</h2>
                    </div>
                    <Link to="/profile" className="profile-learn-link">
                        <span>View All {badgeData.totalCount} Badges</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="milestones-grid">
                    {badgeData.badges.slice(0, 6).map((badge) => (
                        <Link
                            key={badge.id}
                            to="/profile"
                            className={`milestone-card ${badge.isUnlocked ? "unlocked" : "locked"}`}
                        >
                            <div className={`milestone-icon-wrap badge-icon-disc tier-${badge.tier}`}>
                                <QuestIcon iconName={badge.iconName} size={20} />
                            </div>
                            <div className="milestone-card-content">
                                <div className="milestone-header">
                                    <span className={`badge-tier-pill tier-${badge.tier}`}>
                                        {badge.tier.toUpperCase()}
                                    </span>
                                    {badge.isUnlocked ? (
                                        <span className="badge-status-pill unlocked">
                                            <AppIcon name="check-seal" size={12} /> Done
                                        </span>
                                    ) : (
                                        <span className="badge-status-pill locked">
                                            {badge.currentValue}/{badge.targetValue}
                                        </span>
                                    )}
                                </div>
                                <h3 className="milestone-title">{badge.title}</h3>
                                <p className="milestone-desc">{badge.description}</p>
                                {!badge.isUnlocked && (
                                    <div className="milestone-progress-track">
                                        <div
                                            className="milestone-progress-fill"
                                            style={{ width: `${badge.percentage}%` }}
                                        />
                                    </div>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}

export default Quests;
