import AppIcon from "../icons/AppIcon.jsx";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import "./RightInfoBar.css";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { getCurrentUser, claimQuestReward, MAX_HEARTS, isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import { getHudActiveQuests } from "../../services/questService.js";

function RightInfoBar() {
    const [user, setUser] = useState(null);
    const today = useLocalToday();
    const [claimingKey, setClaimingKey] = useState(null);
    const [hudNotice, setHudNotice] = useState("");
    const shopLocked = Boolean(user && !isShopUnlocked(user));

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
            <div data-onboarding-target="hud-stats-bar" className="user-stats-bar">
                <div className="user-stat" title="Current Day Streak">
                    <AppIcon name="streak" tone="gold" className="user-stat-icon" />
                    <span className="user-stat-value">{user.streak}</span>
                </div>

                <Link
                    to={shopLocked ? "#" : "/shop"}
                    onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                    aria-disabled={shopLocked || undefined}
                    className={`user-stat user-stat-link${shopLocked ? " is-shop-locked" : ""}`}
                    title={shopLocked ? SHOP_LOCK_TOOLTIP : `Hearts Remaining (${user.hearts}/${MAX_HEARTS}) — Click to visit Shop`}
                >
                    <AppIcon name="heart" tone="danger" className="user-stat-icon" />
                    <span className="user-stat-value">{user.hearts}/{MAX_HEARTS}</span>
                </Link>

                <Link
                    to={shopLocked ? "#" : "/shop"}
                    onClick={(e) => { if (shopLocked) e.preventDefault(); }}
                    aria-disabled={shopLocked || undefined}
                    className={`user-stat user-stat-link${shopLocked ? " is-shop-locked" : ""}`}
                    title={shopLocked ? SHOP_LOCK_TOOLTIP : "Accumulated Diamonds — Click to visit Shop"}
                >
                    <AppIcon name="diamond" tone="secondary" className="user-stat-icon" />
                    <span className="user-stat-value">{user.diamonds}</span>
                </Link>
            </div>

            {/* Persistent Active Quests HUD Panel */}
            <section className="hud-quests-card" aria-label="Active Quests">
                <div className="hud-quests-header">
                    <div className="hud-quests-title-wrap">
                        <AppIcon name="quests" size={16} className="hud-quests-icon" />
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
                                    <AppIcon name="diamond" size={11} />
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
                                        <AppIcon name="check-seal" size={15} />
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

        </aside>
    );
}

export default RightInfoBar;
