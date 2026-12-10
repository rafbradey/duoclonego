import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
    Award,
    BookOpen,
    Brain,
    Check,
    ChevronDown,
    Clock,
    Crown,
    Flame,
    Gift,
    Layers,
    Loader2,
    Pin,
    ShieldAlert,
    Sparkles,
    Star,
    Target,
    Trophy,
    Users,
    Zap
} from "lucide-react";
import questReadyPilly from "../../assets/pilly/quests/quest-ready.png";
import questClaimablePilly from "../../assets/pilly/quests/quest-claimable.png";
import questProgressPilly from "../../assets/pilly/pilly-happy.png";
import questCompletePilly from "../../assets/pilly/costumes/pilly-costume-platinum.png";
import AppIcon from "../../components/icons/AppIcon.jsx";
import StreakCalendarCard from "../../components/testui/StreakCalendarCard.jsx";
import { getCurrentUser, claimQuestReward, togglePinnedBadge } from "../../services/userService.js";
import { getAllQuests } from "../../services/questService.js";
import { getShowcasedBadges, getUserBadges } from "../../services/badgeService.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { playNavTapSound, playQuestClaimSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount, triggerXpFly, getXpBurstCount } from "../../utils/diamondFly.js";

function formatShortResetCountdown(now = new Date()) {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const totalSeconds = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours >= 2) return `${hours} HOURS`;
    if (hours === 1) return `1H ${String(minutes).padStart(2, "0")}M`;
    return `${Math.max(1, minutes)} MIN`;
}

function useShortResetCountdown() {
    const [label, setLabel] = useState(() => formatShortResetCountdown());
    useEffect(() => {
        const tick = () => setLabel(formatShortResetCountdown());
        tick();
        const id = window.setInterval(tick, 30_000);
        window.addEventListener("focus", tick);
        return () => {
            window.clearInterval(id);
            window.removeEventListener("focus", tick);
        };
    }, []);
    return label;
}

const ICON_TONE_CLASS = {
    "color-green": "tone-primary",
    "color-blue": "tone-secondary",
    "color-mint": "tone-primary",
    "color-yellow": "tone-accent"
};

const TIER_TONES = {
    bronze: "tone-bronze",
    silver: "tone-silver",
    gold: "tone-gold",
    platinum: "tone-platinum"
};

function FlatQuestGlyph({ iconName, size = 30 }) {
    const props = { size, strokeWidth: 2.3, "aria-hidden": true };
    switch (iconName) {
        case "Energy": return <Zap {...props} />;
        case "Target": return <Target {...props} />;
        case "BookOpen": return <BookOpen {...props} />;
        case "Layers": return <Layers {...props} />;
        case "ShieldAlert": return <ShieldAlert {...props} />;
        case "Flame": return <Flame {...props} />;
        case "Crown": return <Crown {...props} />;
        case "Sparkles": return <Sparkles {...props} />;
        case "Star": return <Star {...props} />;
        case "Users": return <Users {...props} />;
        case "Brain": return <Brain {...props} />;
        case "Award": return <Award {...props} />;
        default: return <Trophy {...props} />;
    }
}

function QuestRowItem({ quest, claimingId, isCollectingAll, onClaim }) {
    const pct = quest.target > 0 ? Math.min(100, Math.round((quest.current / quest.target) * 100)) : 0;
    const isBusy = Boolean(claimingId) || isCollectingAll;
    const isClaimingThis = claimingId === quest.rewardKey;
    const iconTone = ICON_TONE_CLASS[quest.colorClass] || "tone-primary";

    return (
        <article
            className={`lasa-quest-row${quest.canClaim ? " is-claimable" : ""}${quest.isClaimed ? " is-claimed" : ""}`}
            data-quest-id={quest.id}
        >
            <div className={`lasa-quest-icon ${iconTone}`}>
                <FlatQuestGlyph iconName={quest.iconName} size={30} />
            </div>

            <div className="lasa-quest-body">
                <div className="lasa-quest-title-line">
                    <h3>{quest.title}</h3>
                    <span className="lasa-quest-reward-hint">
                        +{quest.diamondsReward} <AppIcon name="diamond" size={12} />
                        {quest.xpReward > 0 ? ` · +${quest.xpReward} XP` : ""}
                    </span>
                </div>
                <p className="lasa-quest-desc">{quest.desc}</p>

                <div className="lasa-quest-meter-line">
                    <div
                        className={`lasa-quest-bar${quest.isCompleted ? " is-complete" : ""}`}
                        role="progressbar"
                        aria-label={`${quest.title} progress`}
                        aria-valuenow={quest.current}
                        aria-valuemin={0}
                        aria-valuemax={quest.target}
                    >
                        <span className="lasa-quest-bar-fill" style={{ width: `${pct}%` }} />
                        <span className="lasa-quest-bar-label">{quest.current} / {quest.target}</span>
                    </div>

                    {quest.isClaimed ? (
                        <span className="lasa-quest-chest is-claimed" aria-label="Reward claimed" title="Reward claimed">
                            <Check size={17} strokeWidth={3} aria-hidden="true" />
                        </span>
                    ) : quest.canClaim ? (
                        <button
                            type="button"
                            className="duo-button duo-button-primary lasa-quest-claim-btn"
                            disabled={isBusy}
                            onClick={(e) => onClaim(quest, e)}
                        >
                            {isClaimingThis ? <Loader2 size={14} className="spin-icon" aria-hidden="true" /> : "Claim"}
                        </button>
                    ) : (
                        <Link
                            to={quest.actionRoute || "/learn"}
                            className="lasa-quest-chest"
                            onClick={() => playNavTapSound()}
                            aria-label={`${quest.title} reward: +${quest.diamondsReward} Diamonds — go to activity`}
                            title={`Reward: +${quest.diamondsReward} Diamonds${quest.xpReward > 0 ? `, +${quest.xpReward} XP` : ""} — Go`}
                        >
                            <Gift size={18} strokeWidth={2.2} aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
}

/**
 * Overhauled Theme-Native /testUI/quests Page.
 * Mirrors the clean visual grammar of /testUI/practice (seamless borderless Pilly hero,
 * crisp single-surface unified list card, live reset countdown, thick labeled progress bars)
 * while preserving 100% of LASA-Quest's original 4-tier mission spirit (Daily, Progression,
 * Global Achievements, and pinnable LASA Mastery Badges).
 */
const QUEST_REACTIONS = [
    {
        id: "quest_ready",
        shortLabel: "Ready",
        image: questReadyPilly,
        alt: "Scout Pilly holding a rolled golden mission scroll with a green checkmark seal",
        eyebrow: "ROTATION MISSIONS",
        headline: "Earn rewards with quests!",
        subline: ({ dailyCompletedCount, dailyTotalCount }) =>
            `You've completed ${dailyCompletedCount} out of ${dailyTotalCount} daily quests today.`
    },
    {
        id: "quest_progress",
        shortLabel: "In Progress",
        image: questProgressPilly,
        alt: "Pilly cheering with floating golden stars as daily quests progress",
        eyebrow: "SHIFT IN PROGRESS",
        headline: "Keep the momentum rolling!",
        subline: ({ dailyCompletedCount, dailyTotalCount }) =>
            `${dailyCompletedCount} of ${dailyTotalCount} daily missions cleared — knock out the next one for bonus Diamonds.`
    },
    {
        id: "quest_claimable",
        shortLabel: "Claimable",
        image: questClaimablePilly,
        alt: "Starry-eyed Pilly opening a wooden treasure chest overflowing with blue diamonds",
        eyebrow: "REWARDS UNLOCKED",
        headline: "Your treasure chest is ready!",
        subline: ({ claimableCount }) => claimableCount > 0
            ? `${claimableCount} ${claimableCount === 1 ? "reward is" : "rewards are"} waiting to be collected below.`
            : "Finish a quest milestone to unlock your next Diamond bounty."
    },
    {
        id: "quest_complete",
        shortLabel: "Cleared",
        image: questCompletePilly,
        alt: "Commander Pilly celebrating all completed daily quests",
        eyebrow: "DAILY SHIFT CLEARED",
        headline: "All daily quests complete!",
        subline: ({ dailyTotalCount }) =>
            `You cleared all ${dailyTotalCount} daily quests today — explore Rotation Milestones below.`
    }
];

function resolveQuestReactionId({ allDailyDone, claimableCount, dailyCompletedCount }) {
    if (claimableCount > 0) return "quest_claimable";
    if (allDailyDone) return "quest_complete";
    if (dailyCompletedCount > 0) return "quest_progress";
    return "quest_ready";
}

export default function TestUiDuoQuests() {
    const today = useLocalToday();
    const resetLabel = useShortResetCountdown();
    const [user, setUser] = useState(null);
    const [claimingId, setClaimingId] = useState(null);
    const [isCollectingAll, setIsCollectingAll] = useState(false);
    const [pinningId, setPinningId] = useState(null);
    const [statusNote, setStatusNote] = useState("");
    const [moodOverride, setMoodOverride] = useState("auto");
    const [openSections, setOpenSections] = useState({
        progression: false,
        global: false,
        badges: false
    });

    useEffect(() => {
        let mounted = true;
        getCurrentUser().then((u) => { if (mounted) setUser(u); }).catch(() => {});
        const onUpdate = (e) => { if (mounted && e.detail?.user) setUser(e.detail.user); };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, []);

    const questTiers = useMemo(() => getAllQuests(user, today), [user, today]);
    const badgeData = useMemo(() => getUserBadges(user), [user]);
    const showcase = useMemo(() => getShowcasedBadges(user, badgeData), [user, badgeData]);

    const claimableQuests = useMemo(
        () => questTiers.all.filter((q) => q.canClaim),
        [questTiers.all]
    );
    const totalClaimableDiamonds = useMemo(
        () => claimableQuests.reduce((sum, q) => sum + (Number(q.diamondsReward) || 0), 0),
        [claimableQuests]
    );
    const totalClaimableXp = useMemo(
        () => claimableQuests.reduce((sum, q) => sum + (Number(q.xpReward) || 0), 0),
        [claimableQuests]
    );

    const dailyCompletedCount = questTiers.daily.filter((q) => q.isCompleted).length;
    const dailyTotalCount = questTiers.daily.length;
    const allDailyDone = dailyTotalCount > 0 && dailyCompletedCount >= dailyTotalCount;
    const streak = user?.streak ?? 0;

    const autoMoodId = resolveQuestReactionId({
        allDailyDone,
        claimableCount: claimableQuests.length,
        dailyCompletedCount
    });
    const activeMoodId = moodOverride === "auto" ? autoMoodId : moodOverride;
    const activeMood = QUEST_REACTIONS.find((m) => m.id === activeMoodId) || QUEST_REACTIONS[0];

    const toggleSection = (key, isOpen) => {
        setOpenSections((prev) => (prev[key] === isOpen ? prev : { ...prev, [key]: isOpen }));
    };

    const allMilestonesOpen = Object.values(openSections).every(Boolean);
    const handleToggleAllMilestones = () => {
        playNavTapSound();
        const next = !allMilestonesOpen;
        setOpenSections({ progression: next, global: next, badges: next });
    };

    const handleClaim = async (quest, event) => {
        if (claimingId || isCollectingAll) return;
        const rect = event?.currentTarget?.getBoundingClientRect();
        setClaimingId(quest.rewardKey);
        setStatusNote("");
        try {
            const res = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            if (res?.success !== false) {
                playQuestClaimSound();
                launchMiniConfetti(rect, { count: 28 });
                if (quest.diamondsReward > 0) {
                    triggerDiamondFly({ fromRect: rect, count: getDiamondBurstCount(quest.diamondsReward), diamonds: quest.diamondsReward });
                }
                if (quest.xpReward > 0) {
                    triggerXpFly({ fromRect: rect, count: getXpBurstCount(quest.xpReward), xp: quest.xpReward });
                }
                if (res?.user) setUser(res.user);
                setStatusNote(`Claimed "${quest.title}" (+${quest.diamondsReward} Diamonds).`);
            }
        } finally {
            setClaimingId(null);
        }
    };

    const handleCollectAll = async (event) => {
        if (claimingId || isCollectingAll || claimableQuests.length === 0) return;
        const rect = event?.currentTarget?.getBoundingClientRect();
        setIsCollectingAll(true);
        setStatusNote("");
        let collected = 0;
        let diamonds = 0;
        let xp = 0;
        try {
            for (const q of [...claimableQuests]) {
                const res = await claimQuestReward({
                    rewardKey: q.rewardKey,
                    sourceType: q.sourceType,
                    xpReward: q.xpReward,
                    diamondsReward: q.diamondsReward,
                    questTitle: q.title
                });
                if (res?.success !== false) {
                    collected += 1;
                    diamonds += Number(q.diamondsReward) || 0;
                    xp += Number(q.xpReward) || 0;
                    if (res?.user) setUser(res.user);
                }
            }
            if (collected > 0) {
                playQuestClaimSound();
                launchMiniConfetti(rect, { count: 44 });
                if (diamonds > 0) triggerDiamondFly({ fromRect: rect, count: getDiamondBurstCount(diamonds), diamonds });
                if (xp > 0) triggerXpFly({ fromRect: rect, count: getXpBurstCount(xp), xp });
                setStatusNote(`Collected ${collected} rewards (+${diamonds} Diamonds${xp > 0 ? `, +${xp} XP` : ""})!`);
            }
        } finally {
            setIsCollectingAll(false);
        }
    };

    const handlePinBadge = async (badge) => {
        if (!badge.isUnlocked || pinningId) return;
        playNavTapSound();
        setPinningId(badge.id);
        try {
            const res = await togglePinnedBadge(badge.id);
            if (res.user) setUser(res.user);
            setStatusNote(res.ok ? (res.pinned ? `Pinned "${badge.title}" to your profile.` : `Unpinned "${badge.title}".`) : (res.error || ""));
        } finally {
            setPinningId(null);
        }
    };

    const progReady = questTiers.progression.filter((q) => q.canClaim).length;
    const progDone = questTiers.progression.filter((q) => q.isCompleted).length;
    const globalReady = questTiers.global.filter((q) => q.canClaim).length;
    const globalDone = questTiers.global.filter((q) => q.isCompleted).length;

    return (
        <>
            {/* 1. Seamless Hero Banner (Theme-Adaptive OKLCH Palette + Dedicated Quest Pilly Art) */}
            <section aria-labelledby="lasa-quests-hero-heading">
                <div className="lasa-review-hero" data-hero-mood={activeMood.id}>
                    <div className="lasa-review-hero-copy">
                        <div className="lasa-review-hero-top">
                            <div className="lasa-review-hero-heading-group">
                                <span className="lasa-review-eyebrow">{activeMood.eyebrow}</span>
                                <h1 id="lasa-quests-hero-heading" className="lasa-review-hero-title">
                                    {activeMood.headline}
                                </h1>
                            </div>
                            <img src={activeMood.image} alt={activeMood.alt} className="lasa-review-pilly-mobile" />
                        </div>

                        <p className="lasa-review-hero-desc">
                            {activeMood.subline({
                                dailyCompletedCount,
                                dailyTotalCount,
                                claimableCount: claimableQuests.length
                            })}
                        </p>

                        {claimableQuests.length > 0 && (
                            <button
                                type="button"
                                className="duo-button duo-button-primary lasa-review-hero-cta"
                                disabled={isCollectingAll || Boolean(claimingId)}
                                onClick={handleCollectAll}
                            >
                                {isCollectingAll ? (
                                    <>
                                        <Loader2 size={16} className="spin-icon" aria-hidden="true" />
                                        <span>Collecting…</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={16} aria-hidden="true" />
                                        <span>
                                            Collect All ({claimableQuests.length}) · +{totalClaimableDiamonds} DM
                                            {totalClaimableXp > 0 ? ` · +${totalClaimableXp} XP` : ""}
                                        </span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    <img src={activeMood.image} alt={activeMood.alt} className="lasa-review-pilly-desktop" />
                </div>

                {/* Sandbox-only Quest Mood Preview Strip (Matches /testUI/practice!) */}
                <div className="lasa-reaction-bar" role="group" aria-label="Preview Quest Pilly moods">
                    <span className="lasa-reaction-label">Quest Mood:</span>
                    <button
                        type="button"
                        className={`lasa-reaction-chip${moodOverride === "auto" ? " is-active" : ""}`}
                        onClick={() => { playNavTapSound(); setMoodOverride("auto"); }}
                    >
                        Auto
                    </button>
                    {QUEST_REACTIONS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className={`lasa-reaction-chip${moodOverride === item.id ? " is-active" : ""}`}
                            onClick={() => { playNavTapSound(); setMoodOverride(item.id); }}
                        >
                            {item.shortLabel}
                        </button>
                    ))}
                </div>
            </section>

            {/* Compact Mobile Streak Strip (Matches /testUI/practice seamlessly on mobile) */}
            <section className="lasa-mobile-streak-strip" aria-label="Streak Calendar">
                <div className="lasa-rail-card-head">
                    <h2>Streak Calendar</h2>
                    <Link to="/testUI/streak" className="lasa-rail-link" onClick={() => playNavTapSound()}>
                        Ignite Demo
                    </Link>
                </div>
                <StreakCalendarCard user={user} daysCount={5} todayLit={streak > 0} compact caption="" />
            </section>

            {statusNote && (
                <p role="status" className="lasa-quests-status-note">
                    {statusNote}
                </p>
            )}

            {/* 2. Daily Quests — Open Front-and-Center Unified Card (Inspired by Reference Layout) */}
            <section aria-labelledby="lasa-daily-quests-heading">
                <div className="lasa-section-head">
                    <h2 id="lasa-daily-quests-heading" className="lasa-section-title">Daily Quests</h2>
                    <span className="lasa-quest-timer" title="Daily Quests reset at local midnight">
                        <Clock size={14} strokeWidth={2.4} aria-hidden="true" />
                        <span>{resetLabel}</span>
                    </span>
                </div>

                <div className="lasa-unified-list">
                    {questTiers.daily.map((quest) => (
                        <QuestRowItem
                            key={quest.id}
                            quest={quest}
                            claimingId={claimingId}
                            isCollectingAll={isCollectingAll}
                            onClaim={handleClaim}
                        />
                    ))}
                </div>
            </section>

            {/* 3. LASA-Quest Original Spirit: Minimal Collapsible Milestone Categories */}
            <section aria-labelledby="lasa-milestones-heading">
                <div className="lasa-section-head">
                    <h2 id="lasa-milestones-heading" className="lasa-section-title">Rotation Milestones</h2>
                    <button
                        type="button"
                        className="lasa-rail-link lasa-plain-text-btn"
                        aria-expanded={allMilestonesOpen}
                        onClick={handleToggleAllMilestones}
                    >
                        {allMilestonesOpen ? "Collapse all" : "Expand all"}
                    </button>
                </div>

                <div className="lasa-milestone-stack">
                    {/* Progression Quests */}
                    <details
                        className="lasa-milestone-accordion"
                        open={openSections.progression}
                        onToggle={(e) => toggleSection("progression", e.currentTarget.open)}
                    >
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-primary">
                                    <Crown size={24} strokeWidth={2.3} aria-hidden="true" />
                                </span>
                                <div className="lasa-milestone-summary-copy">
                                    <strong>Progression Quests</strong>
                                    <span>Pharmacy Map milestones across Zones 1–4</span>
                                </div>
                            </div>
                            <div className="lasa-milestone-summary-right">
                                {progReady > 0 && <span className="lasa-skill-pill is-amber">{progReady} ready</span>}
                                <span className="lasa-milestone-fraction">{progDone}/{questTiers.progression.length}</span>
                                <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                            </div>
                        </summary>
                        <div className="lasa-milestone-body">
                            {questTiers.progression.map((quest) => (
                                <QuestRowItem
                                    key={quest.id}
                                    quest={quest}
                                    claimingId={claimingId}
                                    isCollectingAll={isCollectingAll}
                                    onClaim={handleClaim}
                                />
                            ))}
                        </div>
                    </details>

                    {/* Global Achievements */}
                    <details
                        className="lasa-milestone-accordion"
                        open={openSections.global}
                        onToggle={(e) => toggleSection("global", e.currentTarget.open)}
                    >
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-accent">
                                    <Trophy size={24} strokeWidth={2.3} aria-hidden="true" />
                                </span>
                                <div className="lasa-milestone-summary-copy">
                                    <strong>Global Achievements</strong>
                                    <span>One-time account milestones &amp; diamond bounties</span>
                                </div>
                            </div>
                            <div className="lasa-milestone-summary-right">
                                {globalReady > 0 && <span className="lasa-skill-pill is-amber">{globalReady} ready</span>}
                                <span className="lasa-milestone-fraction">{globalDone}/{questTiers.global.length}</span>
                                <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                            </div>
                        </summary>
                        <div className="lasa-milestone-body">
                            {questTiers.global.map((quest) => (
                                <QuestRowItem
                                    key={quest.id}
                                    quest={quest}
                                    claimingId={claimingId}
                                    isCollectingAll={isCollectingAll}
                                    onClaim={handleClaim}
                                />
                            ))}
                        </div>
                    </details>

                    {/* LASA Mastery Badges */}
                    <details
                        className="lasa-milestone-accordion"
                        open={openSections.badges}
                        onToggle={(e) => toggleSection("badges", e.currentTarget.open)}
                    >
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-secondary">
                                    <Award size={24} strokeWidth={2.3} aria-hidden="true" />
                                </span>
                                <div className="lasa-milestone-summary-copy">
                                    <strong>LASA Mastery Badges</strong>
                                    <span>Unlock and pin up to {showcase.maxSlots} badges to your profile</span>
                                </div>
                            </div>
                            <div className="lasa-milestone-summary-right">
                                <span className="lasa-milestone-fraction">{badgeData.unlockedCount}/{badgeData.totalCount}</span>
                                <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                            </div>
                        </summary>
                        <div className="lasa-milestone-body">
                            {badgeData.badges.map((badge) => {
                                const isPinned = showcase.effectiveIds.includes(badge.id);
                                const atLimit = !isPinned && showcase.effectiveIds.length >= showcase.maxSlots;
                                const tone = TIER_TONES[badge.tier] || "tone-gold";
                                return (
                                    <article key={badge.id} className="lasa-achievement-row">
                                        <div className={`lasa-badge-tile ${tone}${badge.isUnlocked ? "" : " is-locked"}`}>
                                            <FlatQuestGlyph iconName={badge.iconName} size={28} />
                                            <span className="lasa-badge-tile-tier">{badge.tier}</span>
                                        </div>
                                        <div className="lasa-achievement-body">
                                            <div className="lasa-achievement-head">
                                                <h3>{badge.title}</h3>
                                                <span className="lasa-achievement-fraction">
                                                    {badge.currentValue}/{badge.targetValue}
                                                </span>
                                            </div>
                                            <div
                                                className="lasa-flat-progress"
                                                role="progressbar"
                                                aria-label={`${badge.title} progress`}
                                                aria-valuenow={badge.currentValue}
                                                aria-valuemin={0}
                                                aria-valuemax={badge.targetValue}
                                            >
                                                <span style={{ width: `${badge.percentage}%` }} />
                                            </div>
                                            <div className="lasa-achievement-footer">
                                                <p className="lasa-achievement-desc">{badge.description}</p>
                                                {badge.isUnlocked && (
                                                    <button
                                                        type="button"
                                                        className={`lasa-pin-pill${isPinned ? " is-pinned" : ""}`}
                                                        disabled={Boolean(pinningId) || atLimit}
                                                        onClick={() => handlePinBadge(badge)}
                                                    >
                                                        <Pin size={12} aria-hidden="true" />
                                                        <span>{isPinned ? "Showcased" : atLimit ? "Max 3" : "Pin"}</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </details>
                </div>
            </section>
        </>
    );
}
