import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { createPortal } from "react-dom";
import {
    ArrowRight,
    Award,
    Flame,
    FlaskConical,
    GraduationCap,
    Sparkles,
    UserRound,
    Volume2,
    Wrench,
    BarChart3,
    BookOpen,
    ChevronDown,
    ChevronRight,
    Info,
    Layers,
    LogIn,
    LogOut,
    Pin,
    Plus,
    RotateCcw,
    SlidersHorizontal,
    Users
} from "lucide-react";
import AppIcon from "../../components/icons/AppIcon.jsx";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import LearningAnalytics from "./LearningAnalytics.jsx";
import MasteredPairsModal from "./MasteredPairsModal.jsx";
import ProfileSettingsPanel from "./ProfileSettingsPanel.jsx";
import AudioMixerControls from "../../components/AudioMixer/AudioMixerControls.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { getLevelProgress } from "../../services/levelingService.js";
import { PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../../data/customizations.js";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import {
    getDueSrsPairs,
    getMasteredPairsCount,
    resetDemoUserProgress,
    setUserRole,
    togglePinnedBadge
} from "../../services/userService.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { getShowcasedBadges, getUserBadges } from "../../services/badgeService.js";
import { allUnits, allLevels } from "../../data/levels/index.js";
import { getUnitMasteryStatus } from "../../services/lessonService.js";
import { saveLearnerClassCode } from "../../services/assessmentService.js";
import { FEATURE_FLAGS } from "../../config/featureFlags.js";
import { getPillyAsset } from "../../config/pillyAssets.js";
import "./Profile.css";

function BadgeIcon({ iconName, size = 22 }) {
    switch (iconName) {
        case "Pencil":
        case "Layers":
            return <AppIcon name="overview" size={size} />;
        case "ShieldAlert":
            return <AppIcon name="alert-seal" size={size} />;
        case "Sparkles":
        case "Award":
            return <AppIcon name="xp" size={size} />;
        case "Brain":
            return <AppIcon name="practice" size={size} />;
        case "Flame":
            return <AppIcon name="streak" size={size} />;
        case "CheckCircle":
            return <AppIcon name="check-seal" size={size} />;
        default:
            return <AppIcon name="trophy" size={size} />;
    }
}

function ProfileInfoTip({ id, label, text, openTipId, setOpenTipId }) {
    const isOpen = openTipId === id;
    const [position, setPosition] = useState({ left: 16, top: 16 });
    return (
        <span className="profile-tip-wrap">
            <button
                type="button"
                className={`profile-info-btn ${isOpen ? "is-open" : ""}`}
                aria-label={`About ${label}`}
                aria-expanded={isOpen}
                aria-controls={isOpen ? `profile-tip-${id}` : undefined}
                onClick={(event) => {
                    event.stopPropagation();
                    const rect = event.currentTarget.getBoundingClientRect();
                    const width = Math.min(230, window.innerWidth - 32);
                    setPosition({ left: Math.max(16, Math.min(rect.left - width / 2, window.innerWidth - width - 16)),
                        top: rect.bottom + 8 });
                    playNavTapSound();
                    setOpenTipId((prev) => (prev === id ? null : id));
                }}
            >
                <Info size={13} aria-hidden="true" />
            </button>
            {isOpen && createPortal(
                <span id={`profile-tip-${id}`} className="profile-tip-popover" role="note" style={{ "--tip-left": `${position.left}px`, "--tip-top": `${position.top}px` }}>
                    {text}
                </span>, document.body
            )}
        </span>
    );
}

function Profile({ initialSection = "settings" }) {
    const location = useLocation();
    const guideModalOpen = useGuideModalOpen();
    const { user, authUser, signOut } = useAuth();
    const containerRef = useRef(null);
    const [analyticsSectionOpen, setAnalyticsSectionOpen] = useState(false);
    const profileSectionRef = useRef(null);
    const settingsRef = useRef(null);
    const badgesSectionRef = useRef(null);

    const requestedSection = location.state?.openSection
        || (location.hash === "#profile"
            ? "profile"
            : location.hash === "#badges"
                ? "badges"
                : (location.hash === "#account" || location.hash === "#profile-settings")
                    ? "account"
                    : (initialSection === "profile" ? "profile" : null));
    const navTriggerKey = `${location.key}:${location.pathname}:${location.hash}:${location.state?.focusTs || ""}:${initialSection}`;

    const [openTipId, setOpenTipId] = useState(null);
    const [pairsModalState, setPairsModalState] = useState({ open: false, filter: "all" });
    const [roleChange, setRoleChange] = useState(null);
    const [roleError, setRoleError] = useState("");
    const [classCodeDraft, setClassCodeDraft] = useState(null);
    const [classCodeSavedMsg, setClassCodeSavedMsg] = useState("");
    const [profileSectionOpen, setProfileSectionOpen] = useState(() => requestedSection === "profile");
    const [badgesSectionOpen, setBadgesSectionOpen] = useState(() => requestedSection === "badges");
    const [badgePinBusyId, setBadgePinBusyId] = useState(null);
    const [badgePinFeedback, setBadgePinFeedback] = useState("");
    const [settingsOpen, setSettingsOpen] = useState(() => requestedSection === "account");
    const [prevNavTriggerKey, setPrevNavTriggerKey] = useState(navTriggerKey);
    if (prevNavTriggerKey !== navTriggerKey) {
        setPrevNavTriggerKey(navTriggerKey);
        if (requestedSection === "profile") setProfileSectionOpen(true);
        else if (requestedSection === "badges") setBadgesSectionOpen(true);
        else if (requestedSection === "account") setSettingsOpen(true);
    }

    useEffect(() => {
        if (!requestedSection) return undefined;
        const targetRef = requestedSection === "profile"
            ? profileSectionRef
            : requestedSection === "badges"
                ? badgesSectionRef
                : requestedSection === "account"
                    ? settingsRef
                    : null;
        if (!targetRef) return undefined;
        const rafId = window.requestAnimationFrame(() => {
            const prefersReduced = typeof window !== "undefined"
                && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            targetRef.current?.scrollIntoView({
                behavior: prefersReduced ? "auto" : "smooth",
                block: "start"
            });
        });
        return () => window.cancelAnimationFrame(rafId);
    }, [navTriggerKey, requestedSection]);
    const effectiveClassCodeInput = classCodeDraft !== null ? classCodeDraft : (user?.class_code || "");

    const workspaceRole = roleChange?.owner === user ? roleChange.role : user?.role;
    const leveling = getLevelProgress(user?.xp);
    const nextMilestone = [...PILLY_COSTUMES_CATALOG, ...PROFILE_BORDERS_CATALOG]
        .filter((item) => item.milestoneOnly && item.minLevel > leveling.level)
        .sort((a, b) => a.minLevel - b.minLevel)[0];

    useEffect(() => {
        if (!openTipId) return undefined;
        const closeOutside = (event) => {
            if (!event.target?.closest?.(".profile-tip-wrap")) {
                setOpenTipId(null);
            }
        };
        const closeEscape = (event) => {
            if (event.key === "Escape") setOpenTipId(null);
        };
        const closeTip = () => setOpenTipId(null);
        document.addEventListener("mousedown", closeOutside);
        document.addEventListener("keydown", closeEscape);
        window.addEventListener("scroll", closeTip, true);
        window.addEventListener("resize", closeTip);
        return () => {
            document.removeEventListener("mousedown", closeOutside);
            document.removeEventListener("keydown", closeEscape);
            window.removeEventListener("scroll", closeTip, true);
            window.removeEventListener("resize", closeTip);
        };
    }, [openTipId]);

    const switchRole = async (role) => {
        try {
            const updated = await setUserRole(role);
            setRoleChange({ owner: user, role: updated.role });
            setRoleError("");
        } catch (error) {
            setRoleError(error.message);
        }
    };

    const totalVerifiedPairs = useMemo(() => {
        const pairIdSet = new Set();
        allUnits.forEach((u) => {
            (u.lasaPairs || []).forEach((p) => {
                if (p?.id) pairIdSet.add(p.id);
            });
        });
        return Math.max(pairIdSet.size, 50);
    }, []);

    const badgeData = useMemo(() => getUserBadges(user), [user]);
    const badgeShowcase = useMemo(() => getShowcasedBadges(user, badgeData), [user, badgeData]);

    const openProfileSection = () => {
        playNavTapSound();
        setProfileSectionOpen(true);
        window.requestAnimationFrame(() => {
            const prefersReduced = typeof window !== "undefined"
                && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            profileSectionRef.current?.scrollIntoView({
                behavior: prefersReduced ? "auto" : "smooth",
                block: "start"
            });
        });
    };

    const openBadgesShowcaseEditor = () => {
        playNavTapSound();
        setBadgesSectionOpen(true);
        window.requestAnimationFrame(() => {
            const prefersReduced = typeof window !== "undefined"
                && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            badgesSectionRef.current?.scrollIntoView({
                behavior: prefersReduced ? "auto" : "smooth",
                block: "start"
            });
        });
    };

    const handleToggleBadgePin = async (badge) => {
        if (!badge?.isUnlocked || badgePinBusyId) return;
        playNavTapSound();
        setBadgePinBusyId(badge.id);
        try {
            const res = await togglePinnedBadge(badge.id);
            if (!res.ok) {
                setBadgePinFeedback(res.error || "Could not update badge showcase.");
            } else {
                setBadgePinFeedback(
                    res.pinned
                        ? `Pinned "${badge.title}" to your profile showcase.`
                        : `Removed "${badge.title}" from your profile showcase.`
                );
            }
        } catch (err) {
            setBadgePinFeedback(err?.message || "Could not update badge showcase.");
        } finally {
            setBadgePinBusyId(null);
        }
    };

    const pairProgress = useMemo(() => {
        if (!user) {
            return { mastered: 0, practicing: 0, learning: totalVerifiedPairs, due: 0, masteredPct: 0 };
        }
        const mastered = getMasteredPairsCount(user);
        const due = getDueSrsPairs(user).length;
        const srsRecords = Object.values(user.srs_records || {});
        const practicing = srsRecords.filter((r) => r.stage === 1 || r.stage === 2).length;
        const learning = Math.max(0, totalVerifiedPairs - mastered - practicing);
        const masteredPct = Math.min(100, Math.round((mastered / totalVerifiedPairs) * 100));
        return { mastered, practicing, learning, due, masteredPct };
    }, [user, totalVerifiedPairs]);

    const curriculumProgress = useMemo(() => {
        if (!user) {
            return {
                completedLevelsCount: 0,
                totalLevelsCount: allLevels.length,
                earnedStars: 0,
                maxStars: 96,
                unitsData: []
            };
        }
        const completedLessons = (user.completed_lessons || []).map((id) => String(id).replace(/^lesson_/, "level_"));
        const completedLevelsCount = allLevels.filter((lvl) => completedLessons.includes(lvl.id)).length;
        let earnedStars = 0;
        let maxStars = 0;

        const unitsData = allUnits.map((unit) => {
            const unitLevels = unit.levels || [];
            const completedInUnit = unitLevels.filter((lvl) => completedLessons.includes(lvl.id)).length;
            const mastery = getUnitMasteryStatus(unit, user);
            earnedStars += mastery.earnedStars;
            maxStars += mastery.maxStars;
            const pct = unitLevels.length > 0 ? Math.round((completedInUnit / unitLevels.length) * 100) : 0;
            return {
                id: unit.id,
                title: unit.title,
                subtitle: unit.subtitle || unit.description,
                completedCount: completedInUnit,
                totalCount: unitLevels.length,
                earnedStars: mastery.earnedStars,
                maxStars: mastery.maxStars,
                isMastered: mastery.isUnitMastered,
                percentage: pct
            };
        });

        return {
            completedLevelsCount,
            totalLevelsCount: allLevels.length,
            earnedStars,
            maxStars: maxStars || 96,
            unitsData
        };
    }, [user]);

    if (!user) {
        return (
            <div className="settings-hub-main">
                <div className="body-text-muted">Loading profile...</div>
            </div>
        );
    }

    const summaryStats = (
        <section className="lasa-settings-stat-grid" aria-label="Learning Summary">
                        <div className="profile-stat-card">
                            <span className="lasa-quest-icon tone-accent"><Flame size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                            <div className="profile-stat-text">
                                <span className="profile-stat-num">{user.streak ?? 0}</span>
                                <span className="profile-stat-label-row">
                                    <span className="profile-stat-label">Day Streak</span>
                                    <ProfileInfoTip
                                        id="streak"
                                        label="Day Streak"
                                        text="Finish at least one stage or quick review each day to keep your streak going."
                                        openTipId={openTipId}
                                        setOpenTipId={setOpenTipId}
                                    />
                                </span>
                            </div>
                        </div>
        
                        <div className="profile-stat-card">
                            <div className="profile-stat-icon-wrapper shield-color">
                                <AppIcon name="star" size={24} tone="gold" filled />
                            </div>
                            <div className="profile-stat-text">
                                <span className="profile-stat-num">{curriculumProgress.earnedStars} / {curriculumProgress.maxStars} ★</span>
                                <span className="profile-stat-label-row">
                                    <span className="profile-stat-label">Stars</span>
                                    <ProfileInfoTip
                                        id="stars"
                                        label="Stars"
                                        text="Earn Stars by completing stages with high accuracy. Finishing with zero errors earns Platinum."
                                        openTipId={openTipId}
                                        setOpenTipId={setOpenTipId}
                                    />
                                </span>
                            </div>
                        </div>
        
                    </section>
    );

    const openPairsModal = (filter = "all") => {
        playNavTapSound();
        setOpenTipId(null);
        setPairsModalState({ open: true, filter });
    };

    const displayName = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(String(user.display_name || "").trim())
        ? "Learner"
        : (user.display_name || "Learner");

    return (
        <div ref={containerRef} className="settings-hub-main">
            {shouldShowGuide({ user, guideId: "profile_analytics", modalOpen: guideModalOpen || pairsModalState.open }) && (
                <ContextualGuide key={user.id} guideId="profile_analytics" steps={CONTEXTUAL_GUIDES.profile_analytics} />
            )}

            <section aria-labelledby="lasa-settings-hero-heading">
                <div className="lasa-review-hero lasa-settings-hero" data-hero-mood={workspaceRole === "admin" ? "settings_admin" : "settings_profile"}>
                    <div className="lasa-review-hero-copy">
                        <span className="lasa-review-eyebrow">{workspaceRole === "admin" ? "SETTINGS · ADMIN" : "SETTINGS · PROFILE"}</span>
                        <div className="lasa-settings-identity-row">
                            <button type="button" className="profile-avatar-trigger" onClick={openProfileSection} title="Open Profile & LASA Mastery" aria-label="Open Profile & LASA Mastery section">
                                <UserAvatar avatarId={user.equipped_avatar || user.avatar} emblemId={user.equipped_emblem} borderId={user.equipped_border} displayName={displayName} size={64} />
                            </button>
                            <div className="profile-identity-copy">
                                <h1 id="lasa-settings-hero-heading" className="lasa-review-hero-title">{displayName}</h1>
                                <p className="lasa-settings-handle">@{user.username || "learner"} · Lv. {leveling.level} {leveling.title}</p>
                            </div>
                            <img src={getPillyAsset("happy", user?.equipped_pilly_costume)} alt="" className="lasa-review-pilly-mobile" />
                        </div>
                        {/* Slim Level & XP Progress Bar */}
                        <div className="profile-level-bar-card">
                            <div className="profile-level-meta">
                                <strong>Lv. {leveling.level} · {leveling.title}</strong>
                                <span>{leveling.xpIntoLevel} / {leveling.xpRequiredForNext} XP</span>
                            </div>
                            <div
                                className="profile-level-track"
                                role="progressbar"
                                aria-label="Level XP progress"
                                aria-valuemin={0}
                                aria-valuemax={leveling.xpRequiredForNext}
                                aria-valuenow={leveling.xpIntoLevel}
                            >
                                <span style={{ width: `${leveling.progressPct}%` }} />
                            </div>
                            <small className="profile-level-next">
                                {nextMilestone
                                    ? `Next unlock at Lv. ${nextMilestone.minLevel}: ${nextMilestone.name}`
                                    : "All level rewards unlocked"}
                            </small>
                        </div>
                        <div className="lasa-settings-hero-actions">
                            <Link to="/inventory" className="duo-button duo-button-primary lasa-settings-hero-btn" onClick={() => playNavTapSound()}>
                                <Sparkles size={16} aria-hidden="true" />
                                <span>Wardrobe</span>
                            </Link>
                            {!IS_DEMO_MODE && (user.is_cloud ? (
                                <button type="button" className="duo-button profile-signout-btn lasa-settings-hero-btn" onClick={() => signOut()}>
                                    <LogOut size={15} aria-hidden="true" />
                                    <span>Sign Out</span>
                                </button>
                            ) : (
                                <Link to="/login" className="duo-button duo-button-secondary lasa-settings-hero-btn">
                                    <LogIn size={15} aria-hidden="true" />
                                    <span>Sign In</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                    <img src={getPillyAsset("happy", user?.equipped_pilly_costume)} alt="Equipped Pilly companion" className="lasa-review-pilly-desktop" />
                </div>
            </section>

            <section className="lasa-unified-list lasa-settings-showcase-card" data-testid="profile-badge-showcase" aria-label="Showcased Achievement Badges">
                <div className="profile-showcase-head">
                    <span className="profile-showcase-label">
                        Badge Showcase
                        <span className="profile-showcase-count">
                            {badgeShowcase.showcasedBadges.length}/{badgeShowcase.maxSlots}
                        </span>
                    </span>
                    <button
                        type="button"
                        className="profile-showcase-edit-btn"
                        onClick={openBadgesShowcaseEditor}
                        aria-label={badgeShowcase.unlockedCount > 0 ? "Customize showcased badges" : "View achievement badges"}
                    >
                        <SlidersHorizontal size={12} aria-hidden="true" />
                        <span>{badgeShowcase.unlockedCount > 0 ? "Customize" : "View Badges"}</span>
                    </button>
                </div>

                {badgeShowcase.showcasedBadges.length > 0 ? (
                    <div className="profile-showcase-pills">
                        {badgeShowcase.showcasedBadges.map((badge) => (
                            <button
                                key={badge.id}
                                type="button"
                                className={`profile-showcase-pill tier-${badge.tier}`}
                                title={`${badge.title} (${badge.tier.toUpperCase()}) — ${badge.description}`}
                                onClick={openBadgesShowcaseEditor}
                            >
                                <span className={`profile-showcase-pill-icon tier-${badge.tier}`} aria-hidden="true">
                                    <BadgeIcon iconName={badge.iconName} size={15} />
                                </span>
                                <span className="profile-showcase-pill-title">{badge.title}</span>
                            </button>
                        ))}
                        {badgeShowcase.showcasedBadges.length < badgeShowcase.maxSlots
                            && badgeShowcase.unlockedCount > badgeShowcase.showcasedBadges.length && (
                            <button
                                type="button"
                                className="profile-showcase-add-chip"
                                onClick={openBadgesShowcaseEditor}
                                title="Pin another unlocked achievement badge"
                            >
                                <Plus size={13} aria-hidden="true" />
                                <span>Pin Badge</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <button
                        type="button"
                        className="profile-showcase-empty-btn"
                        onClick={openBadgesShowcaseEditor}
                    >
                        <Pin size={13} aria-hidden="true" />
                        <span>
                            {badgeShowcase.unlockedCount > 0
                                ? `Pin up to ${badgeShowcase.maxSlots} unlocked badges here`
                                : "Unlock achievement badges to display them here"}
                        </span>
                    </button>
                )}
            </section>

            {/* GROUP 1: PROFILE & PROGRESS */}
            <section className="settings-group" aria-labelledby="settings-group-profile">
                <div className="lasa-section-head">
                    <h2 id="settings-group-profile" className="lasa-section-title">Profile &amp; Progress</h2>
                    <button type="button" className="lasa-rail-link lasa-plain-text-btn" aria-expanded={profileSectionOpen && analyticsSectionOpen && badgesSectionOpen} onClick={() => {
                        playNavTapSound();
                        const nextOpen = !(profileSectionOpen && analyticsSectionOpen && badgesSectionOpen);
                        setProfileSectionOpen(nextOpen);
                        setAnalyticsSectionOpen(nextOpen);
                        setBadgesSectionOpen(nextOpen);
                    }}>{profileSectionOpen && analyticsSectionOpen && badgesSectionOpen ? "Collapse all" : "Expand all"}</button>
                </div>

                {/* Dropdown 1: My Profile & LASA Mastery */}
                <details
                    ref={profileSectionRef}
                    id="profile-section"
                    className="lasa-milestone-accordion"
                    data-testid="settings-profile-dropdown"
                    open={profileSectionOpen}
                    onToggle={(event) => setProfileSectionOpen(event.currentTarget.open)}
                >
                    <summary className="lasa-milestone-summary">
                        <div className="lasa-milestone-summary-left">
                            <span className="lasa-quest-icon tone-primary"><UserRound size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                            <div className="lasa-milestone-summary-copy">
                                <span className="profile-expandable-heading">Profile &amp; LASA Mastery</span>
                                <p>{user.streak ?? 0} day streak · {curriculumProgress.earnedStars}/{curriculumProgress.maxStars} ★ · {pairProgress.mastered}/{totalVerifiedPairs} mastered</p>
                            </div>
                        </div>
                        <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                    </summary>

                    <div className="lasa-milestone-body settings-profile-body">
                        {summaryStats}

                        <div className="srs-progress-card">
                            <div className="settings-pairs-head">
                                <div className="profile-heading-with-tip">
                                    <span className="settings-subcard-title">LASA Drug Pairs</span>
                                    <ProfileInfoTip
                                        id="pairs"
                                        label="LASA Drug Pairs"
                                        text="Progress across all 50 look-alike and sound-alike drug pairs: Learning → Practicing → Mastered."
                                        openTipId={openTipId}
                                        setOpenTipId={setOpenTipId}
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="duo-button duo-button-primary profile-view-pairs-btn"
                                    onClick={() => openPairsModal("all")}
                                >
                                    <span>View All Pairs</span>
                                    <ArrowRight size={15} />
                                </button>
                            </div>

                            <div className="srs-progress-meta">
                                <div>
                                    <span className="srs-progress-big-number">{pairProgress.mastered}</span>
                                    <span className="srs-progress-total"> / {totalVerifiedPairs} Mastered</span>
                                </div>
                                <span className="srs-mastery-badge">{pairProgress.masteredPct}%</span>
                            </div>

                            <div
                                className="srs-multi-bar"
                                role="progressbar"
                                aria-valuenow={pairProgress.masteredPct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label="LASA drug pair mastery"
                            >
                                <div
                                    className="srs-bar-segment segment-mastered"
                                    style={{ width: `${(pairProgress.mastered / totalVerifiedPairs) * 100}%` }}
                                    title={`Mastered: ${pairProgress.mastered}`}
                                />
                                <div
                                    className="srs-bar-segment segment-practicing"
                                    style={{ width: `${(pairProgress.practicing / totalVerifiedPairs) * 100}%` }}
                                    title={`Practicing: ${pairProgress.practicing}`}
                                />
                            </div>

                            <div className="profile-pairs-tier-row">
                                <button type="button" className="profile-tier-chip tier-mastered" onClick={() => openPairsModal("mastered")}>
                                    <span className="legend-dot dot-mastered" />
                                    <span>Mastered ({pairProgress.mastered})</span>
                                </button>
                                <button type="button" className="profile-tier-chip tier-practicing" onClick={() => openPairsModal("practicing")}>
                                    <span className="legend-dot dot-practicing" />
                                    <span>Practicing ({pairProgress.practicing})</span>
                                </button>
                                <button type="button" className="profile-tier-chip tier-learning" onClick={() => openPairsModal("learning")}>
                                    <span className="legend-dot dot-learning" />
                                    <span>Learning ({pairProgress.learning})</span>
                                </button>

                                <Link
                                    to={pairProgress.due > 0 ? "/practice?mode=due" : "/practice"}
                                    className="profile-pairs-practice-link"
                                >
                                    <span>{pairProgress.due > 0 ? `Review ${pairProgress.due} Ready` : "Open Practice"}</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>
                    </div>
                </details>

                {/* Dropdown 2: Accuracy & Practice Analytics */}
                <details className="lasa-milestone-accordion" open={analyticsSectionOpen} onToggle={(event) => setAnalyticsSectionOpen(event.currentTarget.open)}>
                    <summary className="lasa-milestone-summary">
                        <div className="lasa-milestone-summary-left">
                            <span className="lasa-quest-icon tone-secondary"><BarChart3 size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                            <div className="lasa-milestone-summary-copy">
                                <span className="profile-expandable-heading">Accuracy &amp; Practice Analytics</span>
                                <p>Session accuracy and LASA skill breakdown</p>
                            </div>
                        </div>
                        <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                    </summary>

                    <div className="lasa-milestone-body">
                        <LearningAnalytics user={user} />
                    </div>
                </details>

                {/* Dropdown 3: Achievements & Badges */}
                <details
                    ref={badgesSectionRef}
                    id="badges-section"
                    className="lasa-milestone-accordion"
                    data-testid="settings-badges-dropdown"
                    open={badgesSectionOpen}
                    onToggle={(event) => setBadgesSectionOpen(event.currentTarget.open)}
                >
                    <summary className="lasa-milestone-summary">
                        <div className="lasa-milestone-summary-left">
                            <span className="lasa-quest-icon tone-accent"><Award size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                            <div className="lasa-milestone-summary-copy">
                                <span className="profile-expandable-heading">Achievements &amp; Badges</span>
                                <p>
                                    {badgeData.unlockedCount} / {badgeData.totalCount} unlocked ({badgeData.completionPercentage}%)
                                    {badgeShowcase.showcasedBadges.length > 0 ? ` · ${badgeShowcase.showcasedBadges.length}/${badgeShowcase.maxSlots} showcased` : ""}
                                </p>
                            </div>
                        </div>
                        <span className="lasa-milestone-summary-right"><span className="lasa-milestone-fraction">{badgeData.unlockedCount}/{badgeData.totalCount}</span><ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" /></span>
                    </summary>

                    <div className="lasa-milestone-body">
                        <div className="badges-showcase-toolbar">
                            <div className="badges-showcase-toolbar-copy">
                                <strong>Profile Badge Showcase ({badgeShowcase.showcasedBadges.length}/{badgeShowcase.maxSlots})</strong>
                                <span>
                                    Pin up to {badgeShowcase.maxSlots} unlocked badges to display in your profile showcase.
                                </span>
                            </div>
                            {badgePinFeedback && (
                                <span className="badges-showcase-feedback" role="status">{badgePinFeedback}</span>
                            )}
                        </div>

                        <div className="profile-badges-grid">
                            {badgeData.badges.map((badge) => {
                                const isShowcased = badgeShowcase.effectiveIds.includes(badge.id);
                                const isAtLimit = !isShowcased && badgeShowcase.effectiveIds.length >= badgeShowcase.maxSlots;
                                const isPinning = badgePinBusyId === badge.id;
                                return (
                                    <div
                                        key={badge.id}
                                        className={`profile-badge-card ${badge.isUnlocked ? "unlocked" : "locked"} ${isShowcased ? "is-showcased" : ""} tier-${badge.tier}`}
                                    >
                                        <div className="badge-card-icon-wrap">
                                            <div className={`badge-icon-disc tier-${badge.tier}`}>
                                                <BadgeIcon iconName={badge.iconName} size={22} />
                                            </div>
                                            {!badge.isUnlocked && (
                                                <div className="badge-lock-overlay" title="Locked">
                                                    <AppIcon name="lock" size={12} />
                                                </div>
                                            )}
                                        </div>

                                        <div className="badge-card-content">
                                            <div className="badge-card-header">
                                                <span className={`badge-tier-pill tier-${badge.tier}`}>{badge.tier.toUpperCase()}</span>
                                                {badge.isUnlocked ? (
                                                    <span className="badge-status-pill unlocked">
                                                        <AppIcon name="check-seal" size={12} /> Unlocked
                                                    </span>
                                                ) : (
                                                    <span className="badge-status-pill locked">
                                                        {badge.currentValue}/{badge.targetValue}
                                                    </span>
                                                )}
                                            </div>
                                            <h3 className="heading-xs badge-title">{badge.title}</h3>
                                            <p className="badge-desc">{badge.description}</p>
                                            {badge.isUnlocked ? (
                                                <div className="badge-card-actions">
                                                    <button
                                                        type="button"
                                                        className={`badge-pin-btn ${isShowcased ? "is-pinned" : ""}`}
                                                        aria-pressed={isShowcased}
                                                        disabled={Boolean(badgePinBusyId) || isAtLimit}
                                                        title={isAtLimit ? `Unpin a badge first (max ${badgeShowcase.maxSlots})` : (isShowcased ? "Remove from profile showcase" : "Display in profile showcase")}
                                                        onClick={() => handleToggleBadgePin(badge)}
                                                    >
                                                        <Pin size={12} aria-hidden="true" />
                                                        <span>
                                                            {isPinning
                                                                ? "Saving..."
                                                                : isShowcased
                                                                    ? "Showcased"
                                                                    : isAtLimit
                                                                        ? "Max 3 Pinned"
                                                                        : "Pin to Profile"}
                                                        </span>
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="badge-progress-container">
                                                    <div className="badge-progress-track">
                                                        <div className="badge-progress-fill" style={{ width: `${badge.percentage}%` }} />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </details>

                {/* Quick Link Row: Inventory & Cosmetics (clean mobile access without crowding bottom bar) */}
                <Link
                    to="/inventory"
                    className="lasa-milestone-accordion lasa-settings-nav-card"
                    data-testid="settings-inventory-link"
                    onClick={() => playNavTapSound()}
                >
                    <div className="lasa-milestone-summary-left">
                        <span className="lasa-quest-icon tone-accent"><Sparkles size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                        <div className="lasa-milestone-summary-copy">
                            <span className="profile-expandable-heading">Inventory &amp; Cosmetics</span>
                            <p>Equip unlocked Pilly outfits, themes, avatars, and borders</p>
                        </div>
                    </div>
                    <ChevronRight size={18} className="settings-row-arrow" aria-hidden="true" />
                </Link>
            </section>

            {/* GROUP 2: ACCOUNT & PREFERENCES */}
            <section className="settings-group" aria-labelledby="settings-group-account">
                <div className="lasa-section-head"><h2 id="settings-group-account" className="lasa-section-title">Account &amp; Preferences</h2></div>

                {/* Dropdown 4: Account & Security (Personal Info + Password) */}
                <ProfileSettingsPanel
                    ref={settingsRef}
                    user={user}
                    authUser={authUser}
                    isOpen={settingsOpen}
                    onToggleOpen={setSettingsOpen}
                />

                {/* Dropdown 5: Audio & Sound Mixer */}
                <details className="lasa-milestone-accordion" data-testid="profile-audio-mixer">
                    <summary className="lasa-milestone-summary">
                        <div className="lasa-milestone-summary-left">
                            <span className="lasa-quest-icon tone-secondary"><Volume2 size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                            <div className="lasa-milestone-summary-copy">
                                <span className="profile-expandable-heading">Audio &amp; Sound Mixer</span>
                                <p>Adjust ambient music and sound effects independently</p>
                            </div>
                        </div>
                        <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                    </summary>

                    <div className="lasa-milestone-body">
                        <AudioMixerControls variant="panel" />
                    </div>
                </details>

                {/* Cohort / Class Code Tagging (Beta/Local only — hidden in deployed production builds) */}
                {FEATURE_FLAGS.cohortCode && (
                    <details className="lasa-milestone-accordion" data-testid="profile-cohort-card">
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-secondary"><GraduationCap size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                                <div className="lasa-milestone-summary-copy">
                                    <span className="profile-expandable-heading">Cohort / Class Code</span>
                                    <p>{user?.class_code ? `Current code: ${user.class_code}` : "Optional tag for instructor activity grouping"}</p>
                                </div>
                            </div>
                            <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                        </summary>

                        <div className="lasa-milestone-body">
                            <form
                                className="profile-cohort-form"
                                onSubmit={async (event) => {
                                    event.preventDefault();
                                    const res = await saveLearnerClassCode(user, effectiveClassCodeInput);
                                    if (res.ok) {
                                        setClassCodeDraft(null);
                                        setClassCodeSavedMsg(res.classCode ? `Saved cohort code ${res.classCode}` : "Cleared cohort code");
                                        setTimeout(() => setClassCodeSavedMsg(""), 3000);
                                    }
                                }}
                            >
                                <label>
                                    <span>Cohort / Class Code (Optional)</span>
                                    <input
                                        type="text"
                                        maxLength={24}
                                        placeholder="e.g. PHARM-2A"
                                        value={effectiveClassCodeInput}
                                        onChange={(e) => setClassCodeDraft(e.target.value)}
                                    />
                                </label>
                                <button type="submit" className="duo-button duo-button-secondary">Save Cohort Code</button>
                                {classCodeSavedMsg && <span className="profile-cohort-saved" role="status">{classCodeSavedMsg}</span>}
                            </form>
                        </div>
                    </details>
                )}
            </section>

            {/* GROUP 3: ADMINISTRATION (Admin-only dropdown — keeps mobile bottom nav clean at 5 tabs!) */}
            {workspaceRole === "admin" && (
                <section className="settings-group" aria-labelledby="settings-group-admin">
                    <div className="lasa-section-head"><h2 id="settings-group-admin" className="lasa-section-title">Administration</h2></div>

                    <details className="lasa-milestone-accordion settings-admin-card" data-testid="settings-admin-dropdown">
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-accent"><Wrench size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                                <div className="lasa-milestone-summary-copy">
                                    <span className="profile-expandable-heading">Admin Settings &amp; Workshop</span>
                                    <p>Analytics, curriculum levels, LASA pairs, and user accounts</p>
                                </div>
                            </div>
                            <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                        </summary>

                        <div className="lasa-milestone-body settings-admin-body">
                            <div className="settings-admin-grid">
                                <Link to="/admin/analytics" className="settings-admin-tile" onClick={() => playNavTapSound()}>
                                    <BarChart3 size={17} aria-hidden="true" />
                                    <div>
                                        <strong>Analytics &amp; Exports</strong>
                                        <span>Learner metrics, confusion matrix &amp; CSV</span>
                                    </div>
                                    <ChevronRight size={15} aria-hidden="true" />
                                </Link>
                                <Link to="/admin/content" className="settings-admin-tile" onClick={() => playNavTapSound()}>
                                    <Layers size={17} aria-hidden="true" />
                                    <div>
                                        <strong>Curriculum &amp; Levels</strong>
                                        <span>Adjust zones, stages &amp; questions</span>
                                    </div>
                                    <ChevronRight size={15} aria-hidden="true" />
                                </Link>
                                <Link to="/admin/pairs" className="settings-admin-tile" onClick={() => playNavTapSound()}>
                                    <BookOpen size={17} aria-hidden="true" />
                                    <div>
                                        <strong>LASA Drug Pairs</strong>
                                        <span>Edit pair entries and safety tips</span>
                                    </div>
                                    <ChevronRight size={15} aria-hidden="true" />
                                </Link>
                                <Link to="/admin/accounts" className="settings-admin-tile" onClick={() => playNavTapSound()}>
                                    <Users size={17} aria-hidden="true" />
                                    <div>
                                        <strong>Manage Accounts</strong>
                                        <span>Roles, rosters &amp; learner profiles</span>
                                    </div>
                                    <ChevronRight size={15} aria-hidden="true" />
                                </Link>
                            </div>

                            <div className="settings-admin-footer">
                                <Link to="/admin" className="duo-button duo-button-primary" onClick={() => playNavTapSound()}>
                                    <span>Open Admin Workshop</span>
                                    <ArrowRight size={15} aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </details>
                </section>
            )}

            {/* Demo-mode-only utility controls (collapsed cleanly so demo mode stays minimal) */}
            {IS_DEMO_MODE && (
                <section className="settings-group" aria-labelledby="settings-group-demo">
                    <div className="lasa-section-head"><h2 id="settings-group-demo" className="lasa-section-title">Local Demo</h2></div>
                    <details className="lasa-milestone-accordion">
                        <summary className="lasa-milestone-summary">
                            <div className="lasa-milestone-summary-left">
                                <span className="lasa-quest-icon tone-primary"><FlaskConical size={24} strokeWidth={2.3} aria-hidden="true" /></span>
                                <div className="lasa-milestone-summary-copy">
                                    <span className="profile-expandable-heading">Demo Workspace Controls</span>
                                    <p>Switch local role ({workspaceRole === "admin" ? "Admin" : "Learner"}) or reset demo data</p>
                                </div>
                            </div>
                            <span className="lasa-milestone-summary-right">
                            <ChevronDown size={18} className="lasa-milestone-chevron" aria-hidden="true" />
                        </span>
                        </summary>

                        <div className="lasa-milestone-body settings-demo-body">
                            <div className="workspace-role-switcher" role="group" aria-label="Workspace role">
                                {[["student", "Learner"], ["admin", "Admin"]].map(([role, label]) => (
                                    <button
                                        type="button"
                                        key={role}
                                        aria-pressed={(workspaceRole || "student") === role}
                                        onClick={() => switchRole(role)}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {roleError && <p className="profile-demo-error" role="alert">{roleError}</p>}
                            <button
                                type="button"
                                className="duo-button duo-button-secondary profile-reset-demo-btn"
                                onClick={() => {
                                    if (window.confirm("Reset local demo progress back to defaults?")) {
                                        resetDemoUserProgress();
                                    }
                                }}
                            >
                                <RotateCcw size={14} />
                                <span>Reset Local Demo</span>
                            </button>
                        </div>
                    </details>
                </section>
            )}

            <MasteredPairsModal
                isOpen={pairsModalState.open}
                initialFilter={pairsModalState.filter}
                user={user}
                onClose={() => setPairsModalState((prev) => ({ ...prev, open: false }))}
            />
        </div>
    );
}

export default Profile;
