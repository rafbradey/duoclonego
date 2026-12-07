import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { createPortal } from "react-dom";
import { ArrowRight, CheckCircle2, ChevronDown, ClipboardCheck, Info, Lock, LogIn, LogOut, RotateCcw } from "lucide-react";
import AppIcon from "../../components/icons/AppIcon.jsx";
import UserAvatar from "../../components/UserAvatar/UserAvatar.jsx";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import LearningAnalytics from "./LearningAnalytics.jsx";
import MasteredPairsModal from "./MasteredPairsModal.jsx";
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
    setUserRole
} from "../../services/userService.js";
import { IS_DEMO_MODE } from "../../services/supabaseClient.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { getUserBadges } from "../../services/badgeService.js";
import { allUnits, allLevels } from "../../data/levels/index.js";
import { getUnitMasteryStatus } from "../../services/lessonService.js";
import {
    getAssessmentSettings,
    getAssessmentWaveStates,
    getUserAssessmentAttempts,
    saveLearnerClassCode
} from "../../services/assessmentService.js";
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

function Profile() {
    const guideModalOpen = useGuideModalOpen();
    const { user, signOut } = useAuth();
    const containerRef = useRef(null);

    const [mobileViewport, setMobileViewport] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(max-width: 768px)").matches));
    const [openTipId, setOpenTipId] = useState(null);
    const [pairsModalState, setPairsModalState] = useState({ open: false, filter: "all" });
    const [roleChange, setRoleChange] = useState(null);
    const [roleError, setRoleError] = useState("");
    const [assessmentData, setAssessmentData] = useState({ settings: null, attempts: [] });
    const [classCodeDraft, setClassCodeDraft] = useState(null);
    const [classCodeSavedMsg, setClassCodeSavedMsg] = useState("");
    const effectiveClassCodeInput = classCodeDraft !== null ? classCodeDraft : (user?.class_code || "");

    useEffect(() => {
        if (!user?.id) return undefined;
        let active = true;
        const loadAssessments = async () => {
            try {
                const [cfg, attempts] = await Promise.all([
                    getAssessmentSettings(),
                    getUserAssessmentAttempts(user.id)
                ]);
                if (active) {
                    setAssessmentData({ settings: cfg, attempts: attempts || [] });
                }
            } catch {
                // Ignore assessment fetch failure
            }
        };
        loadAssessments();
        window.addEventListener("duoclongo:assessments-updated", loadAssessments);
        window.addEventListener("duoclongo:assessment-settings-updated", loadAssessments);
        return () => {
            active = false;
            window.removeEventListener("duoclongo:assessments-updated", loadAssessments);
            window.removeEventListener("duoclongo:assessment-settings-updated", loadAssessments);
        };
    }, [user?.id]);

    const waveStates = useMemo(() => {
        if (!user || !assessmentData.settings) return null;
        return getAssessmentWaveStates(user, assessmentData.attempts, assessmentData.settings);
    }, [user, assessmentData.attempts, assessmentData.settings]);

    useEffect(() => {
        const media = window.matchMedia("(max-width: 768px)");
        const update = event => { setMobileViewport(event.matches); setOpenTipId(null); };
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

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
                        <div className="profile-avatar-wrap">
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
                {mobileViewport && summaryStats}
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

            {/* Click-to-Expand: Accuracy & Practice Analytics */}
            <details className="profile-expandable-card duo-card">
                <summary className="profile-expandable-summary">
                    <div className="profile-expandable-title">
                        <AppIcon name="guidebook" size={20} className="curriculum-header-icon" />
                        <div>
                            <h2>Accuracy &amp; Practice Analytics</h2>
                            <p>Tap to view session accuracy &amp; LASA skill breakdown</p>
                        </div>
                    </div>
                    <ChevronDown size={18} className="profile-expandable-chevron" aria-hidden="true" />
                </summary>

                <div className="profile-expandable-body">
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

            {/* Research Assessments (Pre-Test, Post-Test & 1-Week Retention) */}
            {waveStates && (
                <section className="profile-section-block duo-card profile-assessments-card" data-testid="profile-assessments-card" aria-labelledby="profile-assessments-title">
                    <div className="profile-section-header">
                        <div className="profile-section-title-wrap">
                            <ClipboardCheck size={22} className="srs-header-icon" aria-hidden="true" />
                            <div>
                                <div className="profile-heading-with-tip">
                                    <h2 id="profile-assessments-title" className="heading-md">LASA Recognition Assessments</h2>
                                    <span className="profile-form-badge">Form Pair: {waveStates.counterbalance.preForm} → {waveStates.counterbalance.postForm}</span>
                                </div>
                                <p className="body-text-muted profile-section-subtitle">
                                    Baseline Calibration, Immediate Post-Test, and Delayed Retention checks evaluate Tall Man &amp; sound-alike transfer cleanly without Hints or Hearts.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="profile-assessment-grid">
                        {[waveStates.pre, waveStates.post, waveStates.retention].map((w) => (
                            <article key={w.wave} className={`profile-assessment-wave is-${w.status}`} data-testid={`profile-wave-${w.wave}`}>
                                <div className="profile-wave-top">
                                    <span className="profile-wave-form">Form {w.formId}</span>
                                    <span className={`profile-wave-status is-${w.status}`}>
                                        {w.status === "completed" ? (
                                            <><CheckCircle2 size={13} aria-hidden="true" /> Completed</>
                                        ) : w.status === "ready" ? (
                                            w.required ? "Required" : "Ready"
                                        ) : (
                                            <><Lock size={13} aria-hidden="true" /> Locked</>
                                        )}
                                    </span>
                                </div>
                                <h3>{w.title}</h3>
                                {w.attempt ? (
                                    <p className="profile-wave-metric">
                                        <strong>{w.attempt.score}/{w.attempt.max_score} ({Number(w.attempt.percentage).toFixed(1)}%)</strong> · {(w.attempt.mean_rt_ms / 1000).toFixed(2)}s avg RT
                                    </p>
                                ) : (
                                    <p className="profile-wave-desc">{w.lockReason || w.subtitle}</p>
                                )}
                                {w.status !== "locked" && (
                                    <Link
                                        to={`/assessment/${w.wave}`}
                                        data-testid={`profile-wave-cta-${w.wave}`}
                                        className={`duo-button ${w.status === "completed" ? "duo-button-secondary" : "duo-button-primary"} profile-wave-btn`}
                                        onClick={() => playNavTapSound()}
                                    >
                                        <span>{w.status === "completed" ? "View Summary" : "Start Check"}</span>
                                        <ArrowRight size={14} />
                                    </Link>
                                )}
                            </article>
                        ))}
                    </div>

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
                </section>
            )}

            {/* Audio & Sound Mixer */}
            <section className="profile-section-block profile-audio-mixer-card" data-testid="profile-audio-mixer" aria-label="Audio and Sound Mixer">
                <div className="profile-audio-mixer-header">
                    <h2 className="profile-audio-mixer-title">Audio &amp; Sound Mixer</h2>
                    <p className="profile-audio-mixer-sub">Adjust ambient music and sound effects independently.</p>
                </div>
                <AudioMixerControls variant="panel" />
            </section>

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
