import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import {
    Trophy,
    Sparkles,
    CheckCircle2,
    Clock,
    Flame,
    Gem,
    BookOpen,
    ArrowRight,
    Target,
    Layers,
    ShieldAlert,
    Pencil,
    Medal,
    Crown,
    X,
    AlertCircle,
    Star,
    Users,
    Brain,
    Compass
} from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getUserBadges } from "../../services/badgeService.js";
import energyIcon from "../../assets/ui/icon-energy.png";
import "./Quests.css";

function QuestIcon({ iconName, size = 20 }) {
    switch (iconName) {
        case "Energy":
            return <img src={energyIcon} alt="XP Power Energy" className="quest-energy-icon" />;
        case "Pencil": return <Pencil size={size} />;
        case "Layers": return <Layers size={size} />;
        case "ShieldAlert": return <ShieldAlert size={size} />;
        case "Sparkles": return <Sparkles size={size} />;
        case "Flame": return <Flame size={size} />;
        case "Crown": return <Crown size={size} />;
        case "BookOpen": return <BookOpen size={size} />;
        case "Target": return <Target size={size} />;
        case "Trophy": return <Trophy size={size} />;
        case "Star": return <Star size={size} />;
        case "Users": return <Users size={size} />;
        case "Brain": return <Brain size={size} />;
        default: return <Medal size={size} />;
    }
}

function QuestRowCard({ quest, claimingId, onClaim }) {
    return (
        <div className={`quest-card ${quest.isCompleted ? "completed" : ""}`}>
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
                <div className="quest-reward-pill">
                    <Gem size={13} />
                    <span>+{quest.diamondsReward}</span>
                    {quest.xpReward > 0 && (
                        <>
                            <span>&bull;</span>
                            <span>+{quest.xpReward} XP</span>
                        </>
                    )}
                </div>
                {quest.isClaimed ? (
                    <span className="quest-status-badge done">
                        <CheckCircle2 size={16} /> Claimed
                    </span>
                ) : quest.canClaim ? (
                    <button
                        type="button"
                        className="duo-button duo-button-primary quest-claim-btn"
                        onClick={() => onClaim(quest)}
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

    const handleClaim = async (quest) => {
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
            <div className="quests-header-card">
                <div className="quests-header-text">
                    <div className="quests-header-title-wrap">
                        <Trophy size={28} className="quests-header-icon" />
                        <h1 className="heading-lg">Quest Board &amp; Achievements</h1>
                    </div>
                    <p className="quests-header-subtitle">
                        Complete progression quests, daily challenges, and global one-time achievements to earn diamond bounties as you master 50 canonical FDA/ISMP LASA medication pairs.
                    </p>
                </div>
                <div className="quests-mascot-wrap">
                    <Mascot mascotType="maracas" size={180} animationType="bounce" />
                </div>
            </div>

            {/* SECTION 1: PROGRESSION QUESTS */}
            <section data-guide-target="quests-progression" className="quests-section" aria-labelledby="progression-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <Compass size={20} style={{ color: "var(--color-primary)" }} />
                        <h2 id="progression-quests-title">Progression Quests</h2>
                    </div>
                    <div className="quests-reset-timer">
                        <span>Curriculum Map Milestones</span>
                    </div>
                </div>

                <div className="daily-quests-list">
                    {questTiers.progression.map((quest) => (
                        <QuestRowCard
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            onClaim={handleClaim}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 2: DAILY QUESTS */}
            <section data-guide-target="quests-daily" className="quests-section" aria-labelledby="daily-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <Flame size={20} style={{ color: "var(--color-secondary)" }} />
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
                            onClaim={handleClaim}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 3: GLOBAL ONE-TIME ACHIEVEMENTS */}
            <section className="quests-section" aria-labelledby="global-quests-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <Crown size={20} style={{ color: "#ffd700" }} />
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
                            onClaim={handleClaim}
                        />
                    ))}
                </div>
            </section>

            {/* SECTION 4: LASA MILESTONES & BADGES PREVIEW */}
            <section className="quests-section" aria-labelledby="milestones-title">
                <div className="quests-section-header">
                    <div className="quests-section-title-wrap">
                        <Sparkles size={20} style={{ color: "#ffd700" }} />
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
                                            <CheckCircle2 size={12} /> Done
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
                    {toast.type === "success" ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                    <span>{toast.message}</span>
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
