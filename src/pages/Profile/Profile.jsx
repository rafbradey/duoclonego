import { setUserRole } from "../../services/userService.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { playEquipWhooshSound } from "../../utils/uiSfx.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import { getLevelProgress } from "../../services/levelingService.js";
import { getPillyCostumeShopCatalog, getProfileBorderShopCatalog } from "../../services/shopService.js";
import { PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../../data/customizations.js";
import HubHero from "../../components/HubHero/HubHero.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Calendar, Clock, ArrowRight, Cloud, LogOut, LogIn, RotateCcw } from "lucide-react";
import {
    getDueSrsPairs,
    getMasteredPairsCount,
    equipPillyCostume, equipProfileBorder,
    resetDemoUserProgress
} from "../../services/userService.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { getUserBadges } from "../../services/badgeService.js";
import { getThemeById } from "../../data/themes.js";
import { allUnits, allLevels } from "../../data/levels/index.js";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import LearningAnalytics from "./LearningAnalytics.jsx";
import { getEmblemById } from "../../data/customizations.js";
import { getUnitMasteryStatus } from "../../services/lessonService.js";
import "./Profile.css";


function BadgeIcon({ iconName, size = 24 }) {
    switch (iconName) {
        case "Pencil": return <AppIcon name="overview" size={size} />;
        case "Layers": return <AppIcon name="overview" size={size} />;
        case "ShieldAlert": return <AppIcon name="alert-seal" size={size} />;
        case "Sparkles": return <AppIcon name="xp" size={size} />;
        case "Award": return <AppIcon name="xp" size={size} />;
        case "Trophy": return <AppIcon name="trophy" size={size} />;
        case "Brain": return <AppIcon name="practice" size={size} />;
        case "Flame": return <AppIcon name="streak" size={size} />;
        case "CheckCircle": return <AppIcon name="check-seal" size={size} />;
        case "Crown": return <AppIcon name="trophy" size={size} />;
        default: return <AppIcon name="trophy" size={size} />;
    }
}

function Profile() {
    const guideModalOpen = useGuideModalOpen();
    const { user, signOut } = useAuth();
    const [roleChange, setRoleChange] = useState(null);
    const workspaceRole = roleChange?.owner === user ? roleChange.role : user?.role;
    const [roleError, setRoleError] = useState("");
    const switchRole = async (role) => { try { const updated = await setUserRole(role); setRoleChange({ owner: user, role: updated.role }); setRoleError(""); } catch (error) { setRoleError(error.message); } };
    const [wardrobeBusy, setWardrobeBusy] = useState(false);
    const [wardrobeNotice, setWardrobeNotice] = useState("");
    const leveling = getLevelProgress(user?.xp);
    const nextMilestone = [...PILLY_COSTUMES_CATALOG, ...PROFILE_BORDERS_CATALOG].filter((item) => item.milestoneOnly && item.minLevel > leveling.level).sort((a, b) => a.minLevel - b.minLevel)[0];
    const [justEquippedKey, pulseEquip] = useTransientFeedback(700);
    const equipWardrobe = async (category, id) => {
        if (wardrobeBusy) return;
        setWardrobeBusy(true);
        setWardrobeNotice("");
        try { await (category === "pilly_costume" ? equipPillyCostume : equipProfileBorder)(id); setWardrobeNotice("Wardrobe updated."); playEquipWhooshSound(); pulseEquip(`${category}:${id || "classic"}`); }
        catch (error) { setWardrobeNotice(error.message || "Could not equip this item."); }
        finally { setWardrobeBusy(false); }
    };

    // Unique verified LASA pairs across all curriculum units
    const totalVerifiedPairs = useMemo(() => {
        const pairIdSet = new Set();
        allUnits.forEach((u) => {
            (u.lasaPairs || []).forEach((p) => {
                if (p?.id) pairIdSet.add(p.id);
            });
        });
        return Math.max(pairIdSet.size, 50);
    }, []);

    // Achievements & Badges analytics
    const badgeData = useMemo(() => getUserBadges(user), [user]);

    // Memory Stage Analytics from live SRS records
    const srsAnalytics = useMemo(() => {
        if (!user) {
            return {
                mastered: 0,
                due: 0,
                stage2: 0,
                stage1: 0,
                stage0: 0,
                mistakes: 0,
                masteredPct: 0
            };
        }

        const mastered = getMasteredPairsCount(user);
        const due = getDueSrsPairs(user).length;
        const mistakes = (user.mistakes_queue || []).length;
        const srsRecords = Object.values(user.srs_records || {});

        const stage2 = srsRecords.filter((r) => r.stage === 2).length;
        const stage1 = srsRecords.filter((r) => r.stage === 1).length;
        const stage0 = srsRecords.filter((r) => r.stage === 0).length;
        const masteredPct = Math.min(100, Math.round((mastered / totalVerifiedPairs) * 100));

        return {
            mastered,
            due,
            stage2,
            stage1,
            stage0,
            mistakes,
            masteredPct
        };
    }, [user, totalVerifiedPairs]);

    // Curriculum progress analytics
    const curriculumProgress = useMemo(() => {
        if (!user) {
            return {
                completedLevelsCount: 0,
                totalLevelsCount: allLevels.length,
                completedUnitsCount: 0,
                totalUnitsCount: allUnits.length,
                overallPct: 0,
                unitsData: []
            };
        }

        const completedLessons = user.completed_lessons || [];
        const completedLevelsCount = allLevels.filter((lvl) =>
            completedLessons.includes(lvl.id)
        ).length;

        const unitsData = allUnits.map((unit) => {
            const unitLevels = unit.levels || [];
            const completedInUnit = unitLevels.filter((lvl) =>
                completedLessons.includes(lvl.id)
            ).length;
            const isMastered = getUnitMasteryStatus(unit, user).isUnitMastered;
            const pct = unitLevels.length > 0
                ? Math.round((completedInUnit / unitLevels.length) * 100)
                : 0;

            return {
                id: unit.id,
                title: unit.title,
                subtitle: unit.subtitle || unit.description,
                color: unit.color || "#2dab69",
                completedCount: completedInUnit,
                totalCount: unitLevels.length,
                isMastered,
                percentage: pct
            };
        });

        const completedUnitsCount = unitsData.filter((u) => u.isMastered).length;
        const overallPct = allLevels.length > 0
            ? Math.round((completedLevelsCount / allLevels.length) * 100)
            : 0;

        return {
            completedLevelsCount,
            totalLevelsCount: allLevels.length,
            completedUnitsCount,
            totalUnitsCount: allUnits.length,
            overallPct,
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

    const memberSince = new Date(user.created_at).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });

    return (
        <div className="profile-container">
            {shouldShowGuide({ user, guideId: "profile_analytics", modalOpen: guideModalOpen }) && <ContextualGuide key={user.id} guideId="profile_analytics" steps={CONTEXTUAL_GUIDES.profile_analytics} />}
            {/* Header Card */}
            <HubHero zoneKey="counseling_booth" eyebrow="INTERN SAFETY PASSPORT" title={user.display_name} subtitle={`@${user.username}`} iconName="profile" accentColor="#9b79d5" className="profile-hero-card" mascotSlot={<UserAvatar className={justEquippedKey ? "is-just-equipped" : ""} avatarId={user.equipped_avatar || user.avatar} emblemId={user.equipped_emblem} borderId={user.equipped_border} displayName={user.display_name} size={112} />}>
                <div className="profile-level-card"><strong>Lv. {leveling.level} · {leveling.title}</strong><span>{leveling.xpIntoLevel} / {leveling.xpRequiredForNext} XP</span><div className="profile-level-track" role="progressbar" aria-label="Player level progress" aria-valuemin={0} aria-valuemax={leveling.xpRequiredForNext} aria-valuenow={leveling.xpIntoLevel}><span style={{ width: `${leveling.progressPct}%` }} /></div><small>{nextMilestone ? `Next Milestone: Lv. ${nextMilestone.minLevel} · ${nextMilestone.name}` : "All milestone rewards unlocked"}</small></div>
                <span className="hub-kpi-chip profile-clearance-pill">{allUnits.reduce((sum, unit) => sum + getUnitMasteryStatus(unit, user).earnedStars, 0)} / 96 ★ Platinum</span>
                <div className="profile-info-block">
                    <div className="profile-name-row">
                        {IS_DEMO_MODE ? (
                            <span className="profile-sync-pill" style={{ backgroundColor: "var(--ui-soft)", color: "var(--ui-accent-ink)", borderColor: "var(--ui-accent-ink)" }} title="Demo mode active: All progress and shop purchases saved to local JSON">
                                <AppIcon name="profile" size={13} />
                                <span>Demo JSON Mode</span>
                            </span>
                        ) : user.is_cloud ? (
                            <span className="profile-sync-pill cloud" title="Progress is synced to Supabase cloud">
                                <Cloud size={13} />
                                <span>Cloud Synced</span>
                            </span>
                        ) : (
                            <span className="profile-sync-pill" style={{ opacity: 0.85 }} title="Progress is saved on this device">
                                <AppIcon name="profile" size={13} />
                                <span>Guest Mode</span>
                            </span>
                        )}
                    </div>
                    <div className="profile-meta-row">
                        {getEmblemById(user.equipped_emblem) && <Link to="/shop" className="profile-equipped-theme-pill">{getEmblemById(user.equipped_emblem).name}</Link>}
                        <div className="profile-joined-date">
                            <Calendar size={15} />
                            <span>Joined {memberSince}</span>
                        </div>
                        <Link
                            to="/shop"
                            className="profile-equipped-theme-pill"
                            title="Equipped Theme — Click to customize in Item Shop"
                        >
                            <AppIcon name="theme-palette" size={13} />
                            <span>Theme: {getThemeById(user?.equipped_theme)?.name || "Classic LASA-Quest"}</span>
                        </Link>
                    </div>
                </div>


                <div className="profile-header-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <div className="workspace-role-switcher" role="group" aria-label="Workspace role">{[["student", "Pharmacy Intern"], ["admin", "Clinical Admin"]].map(([role, label]) => <button type="button" key={role} aria-pressed={(workspaceRole || "student") === role} onClick={() => switchRole(role)}>{label}</button>)}</div>
                    {workspaceRole === "admin" && <Link className="duo-button duo-button-secondary" to="/admin">Open Admin Console →</Link>}
                    {roleError && <p role="alert">{roleError}</p>}
                    <button
                        type="button"
                        className="duo-button duo-button-secondary profile-signout-btn"
                        onClick={() => {
                            if (window.confirm("Reset all progress back to pristine demo state (1,200 gems, 5 hearts from user.json)?")) {
                                equipPillyCostume, equipProfileBorder,
    resetDemoUserProgress();
                            }
                        }}
                        title="Reset progress to default demo JSON state"
                    >
                        <RotateCcw size={16} />
                        <span>Reset Demo Data</span>
                    </button>
                    {!IS_DEMO_MODE && (
                        user.is_cloud ? (
                            <button
                                type="button"
                                className="duo-button profile-signout-btn"
                                onClick={() => signOut()}
                                title="Sign out of your account"
                            >
                                <LogOut size={16} />
                                <span>Sign Out</span>
                            </button>
                        ) : (
                            <Link
                                to="/login"
                                className="duo-button duo-button-primary profile-signout-btn"
                                style={{ textDecoration: "none" }}
                                title="Sign in or create account to sync progress to cloud"
                            >
                                <LogIn size={16} />
                                <span>Sign In</span>
                            </Link>
                        )
                    )}
                </div>
            </HubHero>

            <section className={`profile-wardrobe-strip ${justEquippedKey ? "is-just-equipped" : ""}`} aria-label="Wardrobe Quick-Equip"><h2>Wardrobe Quick-Equip</h2>
                <div><span>Pilly</span><button type="button" disabled={wardrobeBusy || !user.equipped_pilly_costume} onClick={() => equipWardrobe("pilly_costume", null)}>Classic Pilly (Expressions)</button>{getPillyCostumeShopCatalog(user).filter((item) => item.isOwned).map((item) => <button type="button" key={item.id} aria-pressed={item.isEquipped} disabled={wardrobeBusy || item.isEquipped} onClick={() => equipWardrobe("pilly_costume", item.id)}>{item.name}</button>)}</div>
                <div><span>Frame</span>{getProfileBorderShopCatalog(user).filter((item) => item.isOwned).map((item) => <button type="button" key={item.id} aria-pressed={item.isEquipped} disabled={wardrobeBusy || item.isEquipped} onClick={() => equipWardrobe("border", item.id)}>{item.name}</button>)}</div>
                {wardrobeNotice && <p role="status">{wardrobeNotice}</p>}
            </section>

            {/* Core Motivation Stats Grid */}
            <section className="profile-stats-grid" aria-label="Learner Achievements">
                <div className="profile-stat-card duo-card">
                    <div className="profile-stat-icon-wrapper flame-color">
                        <AppIcon name="streak" size={26} />
                    </div>
                    <div className="profile-stat-text">
                        <span className="profile-stat-num">{user.streak}</span>
                        <span className="profile-stat-label">Day Streak</span>
                    </div>
                </div>

                <div className="profile-stat-card duo-card">
                    <div className="profile-stat-icon-wrapper gem-color">
                        <AppIcon name="diamond" size={26} />
                    </div>
                    <div className="profile-stat-text">
                        <span className="profile-stat-num">{user.diamonds}</span>
                        <span className="profile-stat-label">Gems Collected</span>
                    </div>
                </div>

                <div className="profile-stat-card duo-card">
                    <div className="profile-stat-icon-wrapper shield-color">
                        <AppIcon name="profile" size={26} />
                    </div>
                    <div className="profile-stat-text">
                        <span className="profile-stat-num">Level {user.level}</span>
                        <span className="profile-stat-label">Mastery Rank</span>
                    </div>
                </div>

                <div className="profile-stat-card duo-card">
                    <div className="profile-stat-icon-wrapper xp-color">
                        <AppIcon name="xp" size={26} />
                    </div>
                    <div className="profile-stat-text">
                        <span className="profile-stat-num">{user.xp} XP</span>
                        <span className="profile-stat-label">Total Experience</span>
                    </div>
                </div>
            </section>

            {/* SECTION 1: LASA MEMORY RETENTION & SRS MASTERY */}
            <section className="profile-section-block duo-card" aria-labelledby="srs-retention-title">
                <div className="profile-section-header">
                    <div className="profile-section-title-wrap">
                        <AppIcon name="practice" size={22} className="srs-header-icon" />
                        <div>
                            <h2 id="srs-retention-title" className="heading-md">LASA Memory &amp; Retention</h2>
                            <p className="body-text-muted profile-section-subtitle">
                                How well you retain all 50 verified look-alike and sound-alike drug pairs.
                            </p>
                        </div>
                    </div>
                    <div className="srs-mastery-badge">
                        <AppIcon name="xp" size={16} />
                        <span>{srsAnalytics.masteredPct}% Mastered</span>
                    </div>
                </div>

                {/* Big Mastery Progress Card */}
                <div className="srs-progress-card">
                    <div className="srs-progress-meta">
                        <div>
                            <span className="srs-progress-big-number">{srsAnalytics.mastered}</span>
                            <span className="srs-progress-total"> / {totalVerifiedPairs} Pairs</span>
                        </div>
                        <span className="srs-stage-label">Stage 3 (Mastered)</span>
                    </div>

                    {/* Multi-segment Memory Distribution Bar */}
                    <div
                        className="srs-multi-bar"
                        role="progressbar"
                        aria-valuenow={srsAnalytics.masteredPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="LASA memory strength progress"
                    >
                        <div
                            className="srs-bar-segment segment-mastered"
                            style={{ width: `${(srsAnalytics.mastered / totalVerifiedPairs) * 100}%` }}
                            title={`Stage 3 (Mastered): ${srsAnalytics.mastered}`}
                        />
                        <div
                            className="srs-bar-segment segment-stage2"
                            style={{ width: `${(srsAnalytics.stage2 / totalVerifiedPairs) * 100}%` }}
                            title={`Stage 2 (Consolidation): ${srsAnalytics.stage2}`}
                        />
                        <div
                            className="srs-bar-segment segment-stage1"
                            style={{ width: `${(srsAnalytics.stage1 / totalVerifiedPairs) * 100}%` }}
                            title={`Stage 1 (Initial Recall): ${srsAnalytics.stage1}`}
                        />
                        <div
                            className="srs-bar-segment segment-stage0"
                            style={{ width: `${(srsAnalytics.stage0 / totalVerifiedPairs) * 100}%` }}
                            title={`Stage 0 (Learning / Flagged): ${srsAnalytics.stage0}`}
                        />
                    </div>

                    {/* Legend */}
                    <div className="srs-legend-row">
                        <div className="srs-legend-item">
                            <span className="legend-dot dot-mastered" />
                            <span>Mastered ({srsAnalytics.mastered})</span>
                        </div>
                        <div className="srs-legend-item">
                            <span className="legend-dot dot-stage2" />
                            <span>Consolidating ({srsAnalytics.stage2})</span>
                        </div>
                        <div className="srs-legend-item">
                            <span className="legend-dot dot-stage1" />
                            <span>Initial ({srsAnalytics.stage1})</span>
                        </div>
                        <div className="srs-legend-item">
                            <span className="legend-dot dot-stage0" />
                            <span>Learning ({srsAnalytics.stage0})</span>
                        </div>
                    </div>
                </div>

                {/* SRS Action Cards Row */}
                <div className="srs-actions-grid">
                    <div className={`srs-action-card ${srsAnalytics.due > 0 ? "has-due" : ""}`}>
                        <div className="srs-action-top">
                            <Clock size={20} className="srs-action-icon clock-color" />
                            <span className="srs-action-num">{srsAnalytics.due}</span>
                        </div>
                        <span className="srs-action-label">Due for Review Today</span>
                        {srsAnalytics.due > 0 ? (
                            <Link to="/practice?mode=due" className="srs-action-btn btn-due">
                                <span>Practice Due</span>
                                <ArrowRight size={14} />
                            </Link>
                        ) : (
                            <span className="srs-action-uptodate">
                                <AppIcon name="check-seal" size={14} /> All caught up
                            </span>
                        )}
                    </div>

                    <div className={`srs-action-card ${srsAnalytics.mistakes > 0 ? "has-mistakes" : ""}`}>
                        <div className="srs-action-top">
                            <AppIcon name="alert-seal" size={20} className="srs-action-icon alert-color" />
                            <span className="srs-action-num">{srsAnalytics.mistakes}</span>
                        </div>
                        <span className="srs-action-label">Flagged Mistakes</span>
                        {srsAnalytics.mistakes > 0 ? (
                            <Link to="/practice?mode=mistakes" className="srs-action-btn btn-mistakes">
                                <span>Redeem Now</span>
                                <ArrowRight size={14} />
                            </Link>
                        ) : (
                            <span className="srs-action-uptodate">
                                <AppIcon name="check-seal" size={14} /> Zero active mistakes
                            </span>
                        )}
                    </div>

                    <div className="srs-action-card">
                        <div className="srs-action-top">
                            <AppIcon name="guidebook" size={20} className="srs-action-icon review-color" />
                            <span className="srs-action-num">{user.practice_sessions_completed || 0}</span>
                        </div>
                        <span className="srs-action-label">Reviews Completed</span>
                        <Link to="/practice" className="srs-action-btn btn-quick">
                            <span>Open Practice</span>
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* SECTION 2: CURRICULUM PROGRESSION */}
            <section className="profile-section-block duo-card" aria-labelledby="curriculum-title">
                <div className="profile-section-header">
                    <div className="profile-section-title-wrap">
                        <AppIcon name="guidebook" size={22} className="curriculum-header-icon" />
                        <div>
                            <h2 id="curriculum-title" className="heading-md">Pharmacy Rotation Progress</h2>
                            <p className="body-text-muted profile-section-subtitle">
                                Track your mastery across all four pharmacy workstations.
                            </p>
                        </div>
                    </div>
                    <div className="curriculum-overall-chip">
                        <span>{curriculumProgress.completedLevelsCount} / {curriculumProgress.totalLevelsCount} Stages ({curriculumProgress.overallPct}%)</span>
                    </div>
                </div>

                {/* Unit Cards List */}
                <div className="profile-units-grid">
                    {curriculumProgress.unitsData.map((unit, idx) => (
                        <div key={unit.id} className="profile-unit-card">
                            <div className="profile-unit-top">
                                <div className="profile-unit-title-group">
                                    <span className="profile-unit-tag">Station {idx + 1}</span>
                                    <h3 className="heading-xs profile-unit-name">{unit.title}</h3>
                                    <span className="profile-unit-desc">{unit.subtitle}</span>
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
                                        <span>Locked</span>
                                    </div>
                                )}
                            </div>

                            {/* Unit Progress Bar */}
                            <div className="profile-unit-bar-wrapper">
                                <div
                                    className="profile-unit-bar-fill"
                                    style={{
                                        width: `${unit.percentage}%`,
                                        backgroundColor: "var(--color-primary)"
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                <div className="profile-footer-nav">
                    <Link to="/learn" className="profile-learn-link">
                        <span>Back to Pharmacy Map</span>
                        <ArrowRight size={16} />
                    </Link>
                </div>
            </section>

            <LearningAnalytics user={user} />

            {/* SECTION 3: ACHIEVEMENTS & LASA BADGES */}
            <section className="profile-section-block duo-card" aria-labelledby="badges-title">
                <div className="profile-section-header">
                    <div className="profile-section-title-wrap">
                        <AppIcon name="trophy" size={22} className="badges-header-icon" />
                        <div>
                            <h2 id="badges-title" className="heading-md">Achievements & Badges</h2>
                            <p className="body-text-muted profile-section-subtitle">
                                Milestones earned as you master confusable drug pairs and clear each zone.
                            </p>
                        </div>
                    </div>
                    <div className="badges-overall-chip">
                        <span>{badgeData.unlockedCount} / {badgeData.totalCount} Unlocked ({badgeData.completionPercentage}%)</span>
                    </div>
                </div>

                <div className="profile-badges-grid">
                    {badgeData.badges.map((badge) => (
                        <div
                            key={badge.id}
                            className={`profile-badge-card ${badge.isUnlocked ? "unlocked" : "locked"} tier-${badge.tier}`}
                        >
                            <div className="badge-card-icon-wrap">
                                <div className={`badge-icon-disc tier-${badge.tier}`}>
                                    <BadgeIcon iconName={badge.iconName} size={24} />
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
                                            <div
                                                className="badge-progress-fill"
                                                style={{ width: `${badge.percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

export default Profile;
