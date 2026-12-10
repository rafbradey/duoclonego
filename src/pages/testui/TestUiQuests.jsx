import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, ChevronDown, Clock, Loader2, Sparkles } from "lucide-react";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getUserBadges } from "../../services/badgeService.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { playNavTapSound, playQuestClaimSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount, triggerXpFly, getXpBurstCount } from "../../utils/diamondFly.js";
import RewardChips from "../../components/icons/RewardChips.jsx";
import { AnimatedIcon } from "../../components/testui/AnimatedIcons.jsx";

function formatMidnightCountdown(now = new Date()) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const totalSeconds = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
}

export default function TestUiQuests() {
    const today = useLocalToday();
    const [user, setUser] = useState(null);
    const [countdown, setCountdown] = useState(() => formatMidnightCountdown());
    const [claimingKey, setClaimingKey] = useState(null);
    const [collectingAll, setCollectingAll] = useState(false);
    const [feedback, setFeedback] = useState("");
    const [openSections, setOpenSections] = useState({
        daily: true,
        progression: false,
        achievements: false,
        badges: false
    });

    useEffect(() => {
        let mounted = true;
        getCurrentUser().then((u) => { if (mounted) setUser(u); }).catch(() => {});
        const onUpdate = (e) => { if (mounted && e.detail?.user) setUser(e.detail.user); };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        const timer = setInterval(() => setCountdown(formatMidnightCountdown()), 1000);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
            clearInterval(timer);
        };
    }, []);

    const questData = useMemo(() => getAllQuests(user, today), [user, today]);
    const badgeData = useMemo(() => getUserBadges(user), [user]);

    const allQuests = useMemo(
        () => questData?.all || [...(questData?.daily || []), ...(questData?.progression || []), ...(questData?.global || [])],
        [questData]
    );
    const claimableQuests = useMemo(() => allQuests.filter((q) => q.canClaim), [allQuests]);
    const allExpanded = Object.values(openSections).every(Boolean);

    const handleClaim = async (quest, event) => {
        if (claimingKey || collectingAll) return;
        const rect = event?.currentTarget?.getBoundingClientRect();
        setClaimingKey(quest.rewardKey);
        try {
            const res = await claimQuestReward(quest);
            if (res?.success) {
                playQuestClaimSound();
                if (rect) {
                    launchMiniConfetti(rect, { count: 18 });
                    if (quest.diamondsReward > 0) triggerDiamondFly(rect, getDiamondBurstCount(quest.diamondsReward));
                    if (quest.xpReward > 0) triggerXpFly(rect, getXpBurstCount(quest.xpReward));
                }
                if (res.user) setUser(res.user);
                setFeedback(`Claimed "${quest.title}" (+${quest.diamondsReward} Diamonds${quest.xpReward ? ` · +${quest.xpReward} XP` : ""})`);
            }
        } catch (err) {
            setFeedback(err?.message || "Could not claim quest reward.");
        } finally {
            setClaimingKey(null);
        }
    };

    const handleCollectAll = async (event) => {
        if (!claimableQuests.length || collectingAll || claimingKey) return;
        const rect = event?.currentTarget?.getBoundingClientRect();
        setCollectingAll(true);
        let claimedCount = 0;
        try {
            for (const q of claimableQuests) {
                const res = await claimQuestReward(q);
                if (res?.success) {
                    claimedCount++;
                    if (res.user) setUser(res.user);
                }
            }
            if (claimedCount > 0) {
                playQuestClaimSound();
                if (rect) launchMiniConfetti(rect, { count: 28 });
                setFeedback(`Collected ${claimedCount} quest ${claimedCount === 1 ? "reward" : "rewards"}!`);
            }
        } finally {
            setCollectingAll(false);
        }
    };

    const categories = [
        {
            id: "daily",
            icon: "daily-quests",
            title: "Daily Quests",
            subtitle: `Resets in ${countdown}`,
            items: questData?.daily || []
        },
        {
            id: "progression",
            icon: "progression-quests",
            title: "Progression Quests",
            subtitle: "Zone milestones & curriculum consistency",
            items: questData?.progression || []
        },
        {
            id: "achievements",
            icon: "global-achievements",
            title: "Global Achievements",
            subtitle: "Long-term accuracy, streaks, and speed goals",
            items: questData?.global || []
        }
    ];

    return (
        <div>
            <section className="testui-page-hero testui-stagger-item" style={{ "--stagger-i": 0 }}>
                <div className="testui-page-hero-left">
                    <AnimatedIcon name="global-achievements" size={70} />
                    <div>
                        <span className="testui-page-eyebrow">QUEST BOARD · 1:1 LIVE DATA</span>
                        <h1 className="testui-page-title">Quests &amp; Achievements</h1>
                        <p className="testui-page-subtitle">
                            Complete daily goals, climb Zone milestones, and claim Diamonds &amp; XP straight to your account.
                        </p>
                    </div>
                </div>
                <div className="testui-page-hero-stats">
                    <div className="testui-metric-tile">
                        <strong>{claimableQuests.length}</strong>
                        <span>Ready to Claim</span>
                    </div>
                    <div className="testui-metric-tile">
                        <strong>{badgeData.unlockedCount}/{badgeData.totalCount}</strong>
                        <span>Badges Earned</span>
                    </div>
                </div>
            </section>

            <div className="testui-quests-toolbar">
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                    <span className="testui-stat-pill is-gold">
                        <Clock size={14} aria-hidden="true" />
                        <span>Daily reset in {countdown}</span>
                    </span>
                    {feedback && (
                        <span className="testui-stat-pill is-mint" role="status">
                            <Sparkles size={14} aria-hidden="true" />
                            <span>{feedback}</span>
                        </span>
                    )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                    {claimableQuests.length > 0 && (
                        <button
                            type="button"
                            className="testui-btn testui-btn-gold testui-btn-sm"
                            disabled={collectingAll || Boolean(claimingKey)}
                            onClick={handleCollectAll}
                        >
                            {collectingAll ? <Loader2 size={15} className="spin-icon" /> : <Sparkles size={15} />}
                            <span>Collect All ({claimableQuests.length})</span>
                        </button>
                    )}
                    <button
                        type="button"
                        className="testui-btn testui-btn-secondary testui-btn-sm"
                        onClick={() => {
                            playNavTapSound();
                            const next = !allExpanded;
                            setOpenSections({ daily: next, progression: next, achievements: next, badges: next });
                        }}
                    >
                        {allExpanded ? "Collapse all" : "Expand all"}
                    </button>
                </div>
            </div>

            <div className="testui-quests-stack">
                {categories.map((cat, idx) => {
                    const readyCount = cat.items.filter((q) => q.canClaim).length;
                    const doneCount = cat.items.filter((q) => q.isClaimed).length;
                    return (
                        <details
                            key={cat.id}
                            className="testui-card testui-accordion testui-stagger-item"
                            style={{ "--stagger-i": idx + 1 }}
                            open={openSections[cat.id]}
                            onToggle={(e) => {
                                const isOpen = e.currentTarget.open;
                                setOpenSections((prev) => (prev[cat.id] === isOpen ? prev : { ...prev, [cat.id]: isOpen }));
                            }}
                        >
                            <summary className="testui-accordion-summary">
                                <div className="testui-accordion-head">
                                    <AnimatedIcon name={cat.icon} size={60} />
                                    <div>
                                        <span className="testui-accordion-title">{cat.title}</span>
                                        <p className="testui-accordion-sub">
                                            {cat.subtitle} · {doneCount}/{cat.items.length} claimed
                                        </p>
                                    </div>
                                </div>
                                <div className="testui-accordion-right">
                                    {readyCount > 0 && (
                                        <span className="testui-mode-pill is-gold">{readyCount} Ready</span>
                                    )}
                                    <ChevronDown size={20} className="testui-accordion-chevron" aria-hidden="true" />
                                </div>
                            </summary>

                            <div className="testui-accordion-body">
                                {cat.items.map((quest) => {
                                    const pct = quest.target > 0 ? Math.min(100, Math.round((quest.current / quest.target) * 100)) : 0;
                                    const actionTarget = quest.actionRoute === "/practice" ? "/testUI/practice" : (quest.actionRoute || "/learn");
                                    return (
                                        <article
                                            key={quest.id}
                                            className={`testui-quest-row${quest.canClaim ? " is-claimable" : ""}`}
                                        >
                                            <div className="testui-quest-info">
                                                <h3>{quest.title}</h3>
                                                <p>{quest.desc} ({quest.current}/{quest.target})</p>
                                                <div className="testui-progress-track" role="progressbar" aria-valuenow={quest.current} aria-valuemin={0} aria-valuemax={quest.target}>
                                                    <div className="testui-progress-fill" style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                            <div className="testui-quest-actions">
                                                <RewardChips diamonds={quest.diamondsReward} xp={quest.xpReward} />
                                                {quest.isClaimed ? (
                                                    <span className="testui-stat-pill is-mint">
                                                        <Check size={14} aria-hidden="true" />
                                                        <span>Claimed</span>
                                                    </span>
                                                ) : quest.canClaim ? (
                                                    <button
                                                        type="button"
                                                        className="testui-btn testui-btn-primary testui-btn-sm"
                                                        disabled={Boolean(claimingKey) || collectingAll}
                                                        onClick={(e) => handleClaim(quest, e)}
                                                    >
                                                        {claimingKey === quest.rewardKey ? "Claiming..." : "Claim"}
                                                    </button>
                                                ) : (
                                                    <Link
                                                        to={actionTarget}
                                                        className="testui-btn testui-btn-secondary testui-btn-sm"
                                                        onClick={() => playNavTapSound()}
                                                    >
                                                        <span>{quest.actionLabel || "Go"}</span>
                                                        <ArrowRight size={14} aria-hidden="true" />
                                                    </Link>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </details>
                    );
                })}

                {/* LASA Mastery Badges Accordion */}
                <details
                    className="testui-card testui-accordion testui-stagger-item"
                    style={{ "--stagger-i": 4 }}
                    open={openSections.badges}
                    onToggle={(e) => {
                        const isOpen = e.currentTarget.open;
                        setOpenSections((prev) => (prev.badges === isOpen ? prev : { ...prev, badges: isOpen }));
                    }}
                >
                    <summary className="testui-accordion-summary">
                        <div className="testui-accordion-head">
                            <AnimatedIcon name="lasa-badges" size={60} />
                            <div>
                                <span className="testui-accordion-title">LASA Mastery Badges</span>
                                <p className="testui-accordion-sub">
                                    {badgeData.unlockedCount} of {badgeData.totalCount} unlocked ({badgeData.completionPercentage}%) · Pin up to 3 on your Profile
                                </p>
                            </div>
                        </div>
                        <div className="testui-accordion-right">
                            <ChevronDown size={20} className="testui-accordion-chevron" aria-hidden="true" />
                        </div>
                    </summary>

                    <div className="testui-accordion-body">
                        <div className="testui-badges-grid">
                            {badgeData.badges.map((badge) => (
                                <article key={badge.id} className="testui-quest-row">
                                    <div className="testui-quest-info">
                                        <h3>{badge.title}</h3>
                                        <p>{badge.description}</p>
                                        <div className="testui-progress-track">
                                            <div className="testui-progress-fill" style={{ width: `${badge.percentage}%` }} />
                                        </div>
                                    </div>
                                    <span className={`testui-mode-pill${badge.isUnlocked ? "" : " is-gold"}`}>
                                        {badge.isUnlocked ? `${badge.tier.toUpperCase()} · UNLOCKED` : `${badge.currentValue}/${badge.targetValue}`}
                                    </span>
                                </article>
                            ))}
                        </div>
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                            <Link to="/testUI/settings#badges" className="testui-btn testui-btn-secondary testui-btn-sm">
                                <span>Customize Profile Badge Showcase</span>
                                <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </details>
            </div>
        </div>
    );
}
