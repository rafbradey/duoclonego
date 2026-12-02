import { useLocalToday } from "../../hooks/useLocalToday.js";
import "./RightInfoBar.css";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { Clapperboard, Trophy, CheckCircle2, Gem, ArrowRight } from "lucide-react";
import { getCurrentUser, claimQuestReward, MAX_HEARTS } from "../../services/userService.js";
import { getHudActiveQuests } from "../../services/questService.js";

import userAvatar from "../../assets/avatars/default_avatar_male.png";
import streakIcon from "../../assets/items/fire_streak.png";
import heartIcon from "../../assets/items/heart.png";
import diamondIcon from "../../assets/items/diamond.png";

function RightInfoBar() {
    const [user, setUser] = useState(null);
    const today = useLocalToday();
    const [claimingKey, setClaimingKey] = useState(null);
    const [hudNotice, setHudNotice] = useState("");

    useEffect(() => {
        let isMounted = true;
        async function loadUserInfo() {
            try {
                const data = await getCurrentUser();
                if (isMounted && data) {
                    setUser(data);
                }
            } catch (err) {
                console.error("Failed to load user info:", err);
            }
        }
        loadUserInfo();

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

    const activeQuests = useMemo(() => getHudActiveQuests(user, 3, today), [user, today]);

    const handleHudClaim = async (quest) => {
        if (claimingKey || !quest?.canClaim) return;
        setClaimingKey(quest.rewardKey);
        setHudNotice("");
        try {
            const res = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            setHudNotice(res.message);
        } catch (err) {
            setHudNotice(err.message || "Could not claim reward.");
        } finally {
            setClaimingKey(null);
        }
    };

    if (!user) {
        return (
            <aside className="right-info-main" aria-label="User Statistics and HUD">
                <div className="right-info-loading body-text-muted">Loading HUD...</div>
            </aside>
        );
    }

    return (
        <aside className="right-info-main" aria-label="Persistent Learner HUD">
            <div className="user-stats-bar">
                <div className="user-stat" title="Current Day Streak">
                    <img src={streakIcon} alt="Streak" className="user-stat-icon" />
                    <span className="user-stat-value">{user.streak}</span>
                </div>

                <Link to="/shop" className="user-stat user-stat-link" title={`Hearts Remaining (${user.hearts}/${MAX_HEARTS}) — Click to visit Shop`}>
                    <img src={heartIcon} alt="Hearts" className="user-stat-icon" />
                    <span className="user-stat-value">{user.hearts}/{MAX_HEARTS}</span>
                </Link>

                <Link to="/shop" className="user-stat user-stat-link" title="Accumulated Diamonds — Click to visit Shop">
                    <img src={diamondIcon} alt="Diamonds" className="user-stat-icon" />
                    <span className="user-stat-value">{user.diamonds}</span>
                </Link>
            </div>

            <Link to="/profile" className="user-profile-card" title="View Profile">
                <img src={userAvatar} alt={`${user.display_name}'s avatar`} className="user-profile-avatar" />
                <div className="user-profile-details">
                    <span className="user-profile-name">{user.display_name}</span>
                    <span className="user-profile-username">@{user.username}</span>
                </div>
            </Link>

            {/* Persistent Active Quests HUD Panel */}
            <section className="hud-quests-card" aria-label="Active Quests">
                <div className="hud-quests-header">
                    <div className="hud-quests-title-wrap">
                        <Trophy size={16} className="hud-quests-icon" />
                        <h2 className="hud-quests-title">Active Quests</h2>
                    </div>
                    <Link to="/quests" className="hud-quests-view-all">
                        <span>View All</span>
                        <ArrowRight size={13} />
                    </Link>
                </div>

                {hudNotice && (
                    <div className="hud-quest-notice" role="status">
                        {hudNotice}
                    </div>
                )}

                <div className="hud-quests-list">
                    {activeQuests.map((quest) => (
                        <div
                            key={quest.id}
                            className={`hud-quest-item ${quest.canClaim ? "claimable" : ""} ${quest.isClaimed ? "claimed" : ""}`}
                        >
                            <div className="hud-quest-top">
                                <span className="hud-quest-name" title={quest.desc}>{quest.title}</span>
                                <span className="hud-quest-reward">
                                    <Gem size={11} />
                                    <span>+{quest.diamondsReward}</span>
                                </span>
                            </div>

                            <div className="hud-quest-bottom">
                                <div className="hud-quest-bar-wrap">
                                    <div className="hud-quest-bar-track">
                                        <div
                                            className={`hud-quest-bar-fill ${quest.colorClass}`}
                                            style={{ width: `${quest.percentage}%` }}
                                        />
                                    </div>
                                    <span className="hud-quest-progress-label">
                                        {quest.current}/{quest.target}
                                    </span>
                                </div>

                                {quest.isClaimed ? (
                                    <span className="hud-quest-done" title="Reward Claimed">
                                        <CheckCircle2 size={15} />
                                    </span>
                                ) : quest.canClaim ? (
                                    <button
                                        type="button"
                                        className="hud-quest-claim-btn"
                                        disabled={Boolean(claimingKey)}
                                        onClick={() => handleHudClaim(quest)}
                                    >
                                        {claimingKey === quest.rewardKey ? "..." : "Claim"}
                                    </button>
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>

                <Link to="/quests" className="hud-quests-footer-link">
                    <span>View All Quests</span>
                    <ArrowRight size={14} />
                </Link>
            </section>

            <Link to="/storyboard" className="storyboard-sidebar-promo-card" title="Explore Clinical Storyboards">
                <div className="promo-card-icon" aria-hidden="true">
                    <Clapperboard size={20} />
                </div>
                <div className="promo-card-content">
                    <span className="promo-card-title">Clinical Storyboards</span>
                    <span className="promo-card-desc">Solve simulated clinical encounters</span>
                </div>
            </Link>
        </aside>
    );
}

export default RightInfoBar;
