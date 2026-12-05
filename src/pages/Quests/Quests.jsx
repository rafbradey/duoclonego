import RewardChips from "../../components/icons/RewardChips.jsx";
import IconText from "../../components/icons/IconText.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { playQuestClaimSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount } from "../../utils/diamondFly.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { Clock, ArrowRight, X } from "lucide-react";
import HubHero from "../../components/HubHero/HubHero.jsx";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getUserBadges } from "../../services/badgeService.js";
import "./Quests.css";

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

function QuestRowCard({ quest, claimingId, onClaim, recentlyClaimedKey }) {
    return (
        <div className={`quest-card ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.isCompleted ? "completed" : ""}`}>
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
                    <div className="quest-progress-track">
                        <div
                            className={`quest-progress-fill ${quest.colorClass}`}
                            style={{ width: `${quest.percentage}%` }}
                        />
                    </div>
                </div>
            </div>

            <div className="quest-right">
                {recentlyClaimedKey === quest.rewardKey && <RewardChips className="drawer-claim-pop ui-floating-reward" diamonds={quest.diamondsReward} xp={quest.xpReward} />}
                <RewardChips className="quest-reward-pill" diamonds={quest.diamondsReward} xp={quest.xpReward} />
                {quest.isClaimed ? (
                    <span className="quest-status-badge done">
                        <AppIcon name="check-seal" size={16} /> Claimed
                    </span>
                ) : quest.canClaim ? (
                    <button
                        type="button"
                        className="duo-button duo-button-primary quest-claim-btn"
                        onClick={(event) => onClaim(quest, event)}
                        disabled={Boolean(claimingId)}
                    >
                        {claimingId === quest.rewardKey ? "Claiming..." : "Claim"}
                    </button>
                ) : (
                    <span className="quest-status-badge in-progress">
                        In Progress
                    </span>
                )}
            </div>
        </div>
    );
}

function Quests() {
    const [recentlyClaimedKey, pulseClaimed] = useTransientFeedback(1400);
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const today = useLocalToday();
    const [claimingId, setClaimingId] = useState(null);
    const [toast, setToast] = useState(null);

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

    const handleClaim = async (quest, event) => {
        const rect = event?.currentTarget?.getBoundingClientRect();
        if (claimingId) return;
        setClaimingId(quest.rewardKey);
        setToast(null);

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
                pulseClaimed(quest.rewardKey);
            }
            setToast({
                type: "success",
                message: result.message
            });
        } catch (err) {
            setToast({
                type: "error",
                message: err.message || "Failed to claim reward."
            });
        } finally {
            setClaimingId(null);
        }
    };

    const questTiers = useMemo(() => getAllQuests(user, today), [user, today]);
    const badgeData = useMemo(() => getUserBadges(user), [user]);

    return (
        <div className="quests-container">
            {shouldShowGuide({ user, guideId: "quests_board", modalOpen: guideModalOpen }) && <ContextualGuide key={user.id} guideId="quests_board" steps={CONTEXTUAL_GUIDES.quests_board} />}
            {/* Header Card */}
            <HubHero zoneKey="prescription_counter" eyebrow="ROTATION MISSIONS" title="Quests & Achievements" subtitle="Clear zone milestones, daily checks, and career goals to earn Diamonds and XP." iconName="quests" pillyExpression="happy" accentColor="#ba8451">
                <span className="hub-kpi-chip">Claimable Rewards <strong>{questTiers.claimableCount}</strong></span>
                <span className="hub-kpi-chip">Completed Quests <strong>{questTiers.all.filter((quest) => quest.isCompleted).length}</strong></span>
                <span className="hub-kpi-chip">Diamonds <strong>{user?.diamonds ?? 0}</strong></span>
            </HubHero>

            {/* SECTION 1: PROGRESSION QUESTS */}
            <section data-guide-target="quests-progression" className="quests-section" aria-labelledby="progression-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="quests" size={20} style={{ color: "var(--color-primary)" }} />
                        <h2 id="progression-quests-title">Progression Quests</h2>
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
                            onClaim={handleClaim} recentlyClaimedKey={recentlyClaimedKey}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 2: DAILY QUESTS */}
            <section data-guide-target="quests-daily" className="quests-section" aria-labelledby="daily-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <AppIcon name="streak" size={20} style={{ color: "var(--color-secondary)" }} />
                        <h2 id="daily-quests-title">Daily Quests</h2>
                    </div>
                    <div className="quests-reset-timer">
                        <Clock size={14} />
                        <span>Resets daily at midnight</span>
                    </div>
                </div>

                <div className="daily-quests-list">
                    {questTiers.daily.map((quest) => (
                        <QuestRowCard
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            onClaim={handleClaim} recentlyClaimedKey={recentlyClaimedKey}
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
                            onClaim={handleClaim} recentlyClaimedKey={recentlyClaimedKey}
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

            {/* Claim Reward Toast Feedback */}
            {toast && (
                <div className={`quests-toast ${toast.type}`} role="alert">
                    {toast.type === "success" ? <AppIcon name="check-seal" size={20} /> : <AppIcon name="alert-seal" size={20} />}
                    <span><IconText rewards>{toast.message}</IconText></span>
                    <button
                        type="button"
                        className="toast-close-btn"
                        onClick={() => setToast(null)}
                        aria-label="Close notification"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}
        </div>
    );
}

export default Quests;
