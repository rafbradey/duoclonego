import { Children, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronDown, Info, LogIn, LogOut, RotateCcw } from "lucide-react";
import AppIcon from "../../components/icons/AppIcon.jsx";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import LearningAnalytics from "./LearningAnalytics.jsx";
import MasteredPairsModal from "./MasteredPairsModal.jsx";
import { getPillyAsset, getPillyCostumeAsset } from "../../config/pillyAssets.js";
import { playEquipWhooshSound, playNavTapSound } from "../../utils/uiSfx.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import { getLevelProgress } from "../../services/levelingService.js";
import { getAvatarShopCatalog, getPillyCostumeShopCatalog, getProfileBorderShopCatalog } from "../../services/shopService.js";
import { PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../../data/customizations.js";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import {
    getDueSrsPairs,
    getMasteredPairsCount,
    equipAvatar,
    equipPillyCostume,
    equipProfileBorder,
    resetDemoUserProgress,
    setUserRole
} from "../../services/userService.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { getUserBadges } from "../../services/badgeService.js";
import { allUnits, allLevels } from "../../data/levels/index.js";
import { getUnitMasteryStatus } from "../../services/lessonService.js";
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

function WardrobePod({ title, children }) {
    const trackId = useId();
    const trackRef = useRef(null);
    const [bounds, setBounds] = useState({ previous: false, next: false });
    const itemCount = Children.count(children);

    useEffect(() => {
        const track = trackRef.current;
        const updateBounds = () => {
            const previous = track.scrollLeft > 1;
            const next = track.scrollLeft < track.scrollWidth - track.clientWidth - 1;
            setBounds(current => current.previous === previous && current.next === next ? current : { previous, next });
        };
        const frame = requestAnimationFrame(updateBounds);
        const observer = new ResizeObserver(updateBounds);
        observer.observe(track);
        track.addEventListener("scroll", updateBounds, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            track.removeEventListener("scroll", updateBounds);
        };
    }, [itemCount]);

    const step = direction => {
        const track = trackRef.current;
        const card = track.querySelector(".profile-wardrobe-item");
        const distance = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
        playNavTapSound();
        track.scrollBy({ left: direction * distance,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };

    return (
        <section className="profile-wardrobe-pod" aria-label={title}>
            <div className="profile-wardrobe-pod-header">
                <h3>{title}</h3>
                <div className="profile-wardrobe-steppers">
                    <button type="button" aria-label={`Previous ${title} item`} aria-controls={trackId} disabled={!bounds.previous} onClick={() => step(-1)}>‹</button>
                    <button type="button" aria-label={`Next ${title} item`} aria-controls={trackId} disabled={!bounds.next} onClick={() => step(1)}>›</button>
                </div>
            </div>
            <div id={trackId} ref={trackRef} className="profile-wardrobe-track" role="region" aria-label={`${title} items`} tabIndex={0}>
                {children}
            </div>
        </section>
    );
}

function Profile() {
    const guideModalOpen = useGuideModalOpen();
    const { user, signOut } = useAuth();
    const containerRef = useRef(null);

    const [mobileViewport, setMobileViewport] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 768px)").matches));
    const [wardrobeExpanded, setWardrobeExpanded] = useState(false);
    const [openTipId, setOpenTipId] = useState(null);
    const [pairsModalState, setPairsModalState] = useState({ open: false, filter: "all" });
    const [roleChange, setRoleChange] = useState(null);
    const [roleError, setRoleError] = useState("");
    const [wardrobeBusy, setWardrobeBusy] = useState(false);
    const [wardrobeNotice, setWardrobeNotice] = useState("");
    const [justEquippedKey, pulseEquip] = useTransientFeedback(700);

    useEffect(() => {
        const media = window.matchMedia("(max-width: 768px)");
        const update = event => { setMobileViewport(event.matches); setOpenTipId(null); };
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);
    const wardrobeVisible = !mobileViewport || wardrobeExpanded;
    const toggleWardrobe = () => {
        playNavTapSound();
        setOpenTipId(null);
        setWardrobeExpanded(expanded => !expanded);
    };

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

    const equipWardrobe = async (category, id) => {
        if (wardrobeBusy) return;
        setWardrobeBusy(true);
        setWardrobeNotice("");
        try {
            const equip = { avatar: equipAvatar, pilly_costume: equipPillyCostume, border: equipProfileBorder }[category];
            await equip(id);
            setWardrobeNotice("Wardrobe updated.");
            playEquipWhooshSound();
            pulseEquip(`${category}:${id || "classic"}`);
        } catch (error) {
            setWardrobeNotice(error.message || "Could not equip this item.");
        } finally {
            setWardrobeBusy(false);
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
            <div className="profile-container">
                <div className="body-text-muted">Loading profile...</div>
            </div>
        );
    }

    const summaryStats = (
        <section className="profile-stats-grid" aria-label="Learning Summary">
                        <div className="profile-stat-card">
                            <div className="profile-stat-icon-wrapper flame-color">
                                <AppIcon name="streak" size={24} />
                            </div>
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

    return (
        <div ref={containerRef} className="profile-container">
            {shouldShowGuide({ user, guideId: "profile_analytics", modalOpen: guideModalOpen || pairsModalState.open }) && (
                <ContextualGuide key={user.id} guideId="profile_analytics" steps={CONTEXTUAL_GUIDES.profile_analytics} />
            )}

            {/* Clean Profile Header */}
            <section className="profile-hero-simple duo-card" aria-label="My Profile">
                <div className="profile-hero-top">
                    <div className="profile-identity-cluster">
                        <div className={`profile-avatar-wrap ${justEquippedKey ? "is-just-equipped" : ""}`}>
                            <UserAvatar
                                avatarId={user.equipped_avatar || user.avatar}
                                emblemId={user.equipped_emblem}
                                borderId={user.equipped_border}
                                displayName={/^(pharmacy\s+student|pharmacy\s+intern)$/i.test(String(user.display_name || "").trim()) ? "Learner" : (user.display_name || "Learner")}
                                size={82}
                            />
                        </div>

                        <div className="profile-identity-copy">
                            <span className="profile-eyebrow">My Profile</span>
                            <h1 className="profile-display-name">{/^(pharmacy\s+student|pharmacy\s+intern)$/i.test(String(user.display_name || "").trim()) ? "Learner" : (user.display_name || "Learner")}</h1>
                            <p className="profile-handle">@{user.username || "learner"}</p>
                        </div>
                    </div>

                    {!mobileViewport && summaryStats}
                    <div className="profile-top-actions">
                        {workspaceRole === "admin" && (
                            <Link className="duo-button duo-button-secondary profile-action-btn" to="/admin">
                                <span>Admin Workshop</span>
                                <ArrowRight size={15} />
                            </Link>
                        )}
                        {!IS_DEMO_MODE && (
                            user.is_cloud ? (
                                <button
                                    type="button"
                                    className="duo-button profile-signout-btn"
                                    onClick={() => signOut()}
                                >
                                    <LogOut size={15} />
                                    <span>Sign Out</span>
                                </button>
                            ) : (
                                <Link to="/login" className="duo-button duo-button-primary profile-action-btn">
                                    <LogIn size={15} />
                                    <span>Sign In</span>
                                </Link>
                            )
                        )}
                    </div>

                </div>

                {/* Simple Level & XP Progress Bar */}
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
                <button type="button" className="profile-wardrobe-toggle" aria-expanded={wardrobeVisible} aria-controls="profile-stats-wardrobe"
                    onClick={toggleWardrobe}>
                    <span>Stats &amp; Wardrobe</span><ChevronDown size={18} aria-hidden="true" />
                </button>
                <div id="profile-stats-wardrobe" className={"profile-integrated-drawer" + (wardrobeVisible ? " is-open" : "")} inert={!wardrobeVisible} aria-hidden={!wardrobeVisible}>
                    <div className="profile-integrated-drawer-inner">
                        {mobileViewport && summaryStats}

            {/* Compact Wardrobe Quick-Equip */}
            <section className={`profile-wardrobe-strip ${justEquippedKey ? "is-just-equipped" : ""}`} aria-label="Wardrobe Quick-Equip">
                <div className="profile-wardrobe-header">
                    <h2>Wardrobe Quick-Equip</h2>
                    <Link to="/shop" className="profile-wardrobe-shop-link">Visit Shop →</Link>
                </div>
                <WardrobePod title="Pilly">
                    <button
                        type="button"
                        aria-pressed={!user.equipped_pilly_costume}
                        className="profile-wardrobe-item"
                        disabled={wardrobeBusy || !user.equipped_pilly_costume}
                        onClick={() => equipWardrobe("pilly_costume", null)}
                    >
                        <img className="profile-costume-preview" src={getPillyAsset("happy")} alt="" width={56} height={56} />
                        <span className="profile-wardrobe-name">Classic Pilly</span>
                        <span className="profile-wardrobe-state">{!user.equipped_pilly_costume ? <><AppIcon name="check-seal" size={12} /> Equipped</> : "Equip"}</span>
                    </button>
                    {getPillyCostumeShopCatalog(user)
                        .filter((item) => item.isOwned)
                        .map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                className="profile-wardrobe-item"
                                aria-pressed={item.isEquipped}
                                disabled={wardrobeBusy || item.isEquipped}
                                onClick={() => equipWardrobe("pilly_costume", item.id)}
                            >
                                <img className="profile-costume-preview" src={getPillyCostumeAsset(item.id)} alt="" width={56} height={56} />
                                <span className="profile-wardrobe-name">{item.name}</span>
                                <span className="profile-wardrobe-state">{item.isEquipped ? <><AppIcon name="check-seal" size={12} /> Equipped</> : "Equip"}</span>
                            </button>
                        ))}
                </WardrobePod>
                <WardrobePod title="Frame">
                    {getProfileBorderShopCatalog(user)
                        .filter((item) => item.isOwned)
                        .map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                className="profile-wardrobe-item"
                                aria-pressed={item.isEquipped}
                                disabled={wardrobeBusy || item.isEquipped}
                                onClick={() => equipWardrobe("border", item.id)}
                            >
                                <span className="profile-frame-preview" aria-hidden="true"><UserAvatar avatarId={user.equipped_avatar || user.avatar} borderId={item.id} size={44} /></span>
                                <span className="profile-wardrobe-name">{item.name}</span>
                                <span className="profile-wardrobe-state">{item.isEquipped ? <><AppIcon name="check-seal" size={12} /> Equipped</> : "Equip"}</span>
                            </button>
                        ))}
                </WardrobePod>
                <WardrobePod title="Avatar">
                    {getAvatarShopCatalog(user)
                        .filter((item) => item.isOwned)
                        .map((item) => (
                            <button
                                type="button"
                                key={item.id}
                                className="profile-wardrobe-item"
                                aria-pressed={item.isEquipped}
                                disabled={wardrobeBusy || item.isEquipped}
                                onClick={() => equipWardrobe("avatar", item.id)}
                            >
                                <span className="profile-avatar-preview" aria-hidden="true"><UserAvatar avatarId={item.id} size={56} /></span>
                                <span className="profile-wardrobe-name">{item.name}</span>
                                <span className="profile-wardrobe-state">{item.isEquipped ? <><AppIcon name="check-seal" size={12} /> Equipped</> : "Equip"}</span>
                            </button>
                        ))}
                </WardrobePod>
                {wardrobeNotice && <p className="profile-wardrobe-notice" role="status">{wardrobeNotice}</p>}
            </section>

                    </div>
                </div>
            </section>

            {/* Interactive LASA Drug Pairs Card */}
            <section className="profile-section-block duo-card profile-pairs-card" aria-labelledby="lasa-pairs-title">
                <div className="profile-section-header">
                    <div className="profile-section-title-wrap">
                        <AppIcon name="practice" size={22} className="srs-header-icon" />
                        <div>
                            <div className="profile-heading-with-tip">
                                <h2 id="lasa-pairs-title" className="heading-md">LASA Drug Pairs</h2>
                                <ProfileInfoTip
                                    id="pairs"
                                    label="LASA Drug Pairs"
                                    text="Shows your progress across all 50 look-alike and sound-alike drug pairs: Learning → Practicing → Mastered."
                                    openTipId={openTipId}
                                    setOpenTipId={setOpenTipId}
                                />
                            </div>
                            <p className="body-text-muted profile-section-subtitle">
                                Tap any mastery tier below to inspect each pair by zone and see why their names get confused.
                            </p>
                        </div>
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

                <div className="srs-progress-card">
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
                            <span>{pairProgress.due > 0 ? `Review ${pairProgress.due} Due` : "Open Practice"}</span>
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Click-to-Expand: Zone Progress & Detailed Stats */}
            <details className="profile-expandable-card duo-card">
                <summary className="profile-expandable-summary">
                    <div className="profile-expandable-title">
                        <AppIcon name="guidebook" size={20} className="curriculum-header-icon" />
                        <div>
                            <h2>Zone Progress &amp; Detailed Stats</h2>
                            <p>{curriculumProgress.completedLevelsCount} / {curriculumProgress.totalLevelsCount} stages completed · Tap to view accuracy &amp; stage map</p>
                        </div>
                    </div>
                    <ChevronDown size={18} className="profile-expandable-chevron" aria-hidden="true" />
                </summary>

                <div className="profile-expandable-body">
                    <div className="profile-units-grid">
                        {curriculumProgress.unitsData.map((unit, idx) => (
                            <div key={unit.id} className="profile-unit-card">
                                <div className="profile-unit-top">
                                    <div className="profile-unit-title-group">
                                        <span className="profile-unit-tag">Zone {idx + 1}</span>
                                        <h3 className="heading-xs profile-unit-name">{unit.title}</h3>
                                    </div>
                                    {unit.isMastered ? (
                                        <div className="unit-badge-mastered">
                                            <span><AppIcon name="trophy" size={14} tone="gold" /> Mastered</span>
                                        </div>
                                    ) : unit.completedCount > 0 ? (
                                        <div className="unit-badge-progress">
                                            <span>{unit.completedCount}/{unit.totalCount} Done</span>
                                        </div>
                                    ) : (
                                        <div className="unit-badge-locked">
                                            <span>Not Started</span>
                                        </div>
                                    )}
                                </div>
                                <div className="profile-unit-bar-wrapper">
                                    <div
                                        className="profile-unit-bar-fill"
                                        style={{ width: `${unit.percentage}%`, backgroundColor: "var(--color-primary)" }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <LearningAnalytics user={user} />
                </div>
            </details>

            {/* Click-to-Expand: Achievements & Badges */}
            <details className="profile-expandable-card duo-card">
                <summary className="profile-expandable-summary">
                    <div className="profile-expandable-title">
                        <AppIcon name="trophy" size={20} className="badges-header-icon" />
                        <div>
                            <h2>Achievements &amp; Badges</h2>
                            <p>{badgeData.unlockedCount} / {badgeData.totalCount} unlocked ({badgeData.completionPercentage}%)</p>
                        </div>
                    </div>
                    <ChevronDown size={18} className="profile-expandable-chevron" aria-hidden="true" />
                </summary>

                <div className="profile-expandable-body">
                    <div className="profile-badges-grid">
                        {badgeData.badges.map((badge) => (
                            <div
                                key={badge.id}
                                className={`profile-badge-card ${badge.isUnlocked ? "unlocked" : "locked"} tier-${badge.tier}`}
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
                                    {!badge.isUnlocked && (
                                        <div className="badge-progress-container">
                                            <div className="badge-progress-track">
                                                <div className="badge-progress-fill" style={{ width: `${badge.percentage}%` }} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </details>

            {/* Demo-mode-only utility controls (never rendered on live accounts) */}
            {IS_DEMO_MODE && (
                <section className="profile-demo-bar" aria-label="Local demo controls">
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
