import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
    ArrowLeft,
    Calendar,
    Clock,
    Flame,
    Play,
    RotateCcw,
    ShieldCheck,
    Snowflake,
    Sparkles,
    Volume2,
    Zap
} from "lucide-react";
import StreakFlame from "../../components/Streak/StreakFlame.jsx";
import StreakCalendarCard from "../../components/Streak/StreakCalendarCard.jsx";
import StreakIgnitionOverlay from "../../components/Streak/StreakIgnitionOverlay.jsx";
import StreakStatusOverlay from "../../components/Streak/StreakStatusOverlay.jsx";
import {
    calculateStreakOnActivity,
    evaluateStreakOnLogin,
    getLocalTodayDate,
    getOffsetLocalDate,
    hasRecordedActivityOnDate
} from "../../services/streakService.js";
import { getCurrentUser } from "../../services/userService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "../../styles/hubWorkspace.css";
import "./StreakLab.css";

const LOCAL_STORAGE_KEY = "duoclongo_user_progress";
const BACKUP_STORAGE_KEY = "lasa_streak_lab_profile_backup_v1";

const GAP_OPTIONS = [
    { value: -1, label: "Never (Brand New)" },
    { value: 0, label: "Today (0d)" },
    { value: 1, label: "Yesterday (1d)" },
    { value: 2, label: "Missed 1 Day (2d ago)" },
    { value: 3, label: "Missed 2 Days (3d ago)" },
    { value: 4, label: "Missed 3 Days (4d ago)" }
];

const SCENARIO_PRESETS = [
    {
        id: "brand_new",
        title: "Brand-New Learner (0 Streak)",
        desc: "Starts at 0 streak, 0/2 freezes, never practiced. Verifies unlit HUD and clean 0 → 1 ignition on first drill.",
        badge: "0 → 1 Start",
        badgeTone: "is-primary",
        streak: 0,
        freezes: 0,
        gapDays: -1
    },
    {
        id: "consecutive_pending",
        title: "Active Streak Pending Today",
        desc: "Practiced yesterday (3-day streak) with 1/2 Freeze. Today is unlit until 1 stage or drill finishes (3 → 4).",
        badge: "Pending Today",
        badgeTone: "is-gold",
        streak: 3,
        freezes: 1,
        gapDays: 1
    },
    {
        id: "freeze_1_day",
        title: "Missed 1 Day · Saved by 1 Freeze",
        desc: "5-day streak, 1/2 Freeze equipped, last active 2 days ago. Consumes 1 Freeze (0/2 left) and shows icy snowflake on yesterday.",
        badge: "1 Freeze Saved",
        badgeTone: "is-ice",
        streak: 5,
        freezes: 1,
        gapDays: 2
    },
    {
        id: "freeze_2_days",
        title: "Missed 2 Days · Saved by 2 Freezes",
        desc: "7-day streak, 2/2 Freezes equipped, last active 3 days ago. Tests the multi-day 2-Freeze bridge (2 icy shields on calendar!).",
        badge: "2 Freezes Saved",
        badgeTone: "is-ice",
        streak: 7,
        freezes: 2,
        gapDays: 3
    },
    {
        id: "insufficient_freeze",
        title: "Missed 2 Days · Only 1 Freeze (Breaks)",
        desc: "6-day streak with only 1/2 Freeze across a 2-day gap. Streak resets to 0 cleanly WITHOUT wasting the 1 unused Freeze.",
        badge: "Freeze Preserved",
        badgeTone: "is-danger",
        streak: 6,
        freezes: 1,
        gapDays: 3
    },
    {
        id: "broken_zero_freeze",
        title: "Missed 1 Day · 0 Freezes (Reset)",
        desc: "4-day streak with 0/2 Freezes, last active 2 days ago. Triggers the full-screen Streak Reset recovery overlay.",
        badge: "Streak Reset",
        badgeTone: "is-danger",
        streak: 4,
        freezes: 0,
        gapDays: 2
    }
];

function buildSimulatedUser({ streak, freezes, gapDays }) {
    const lastActiveDate = gapDays < 0 ? null : getOffsetLocalDate(-gapDays);
    const dailyActivity = {};
    if (lastActiveDate && streak > 0) {
        for (let i = 0; i < Math.min(streak, 5); i += 1) {
            const dKey = getOffsetLocalDate(-(gapDays + i));
            dailyActivity[dKey] = { lessonsCompleted: 1, xpEarned: 25 };
        }
    }
    return {
        id: "streak_lab_sim",
        streak,
        streak_freeze_count: freezes,
        last_active_date: lastActiveDate,
        daily_activity: dailyActivity,
        completed_lessons: streak > 0 ? ["level_001"] : [],
        earned_diamonds: 50
    };
}

function buildPostLoginUser(simUser, loginEval) {
    const daily = { ...(simUser.daily_activity || {}) };
    for (const dateStr of loginEval.frozenDates || []) {
        daily[dateStr] = { ...(daily[dateStr] || {}), frozen: true };
    }
    return {
        ...simUser,
        streak: loginEval.streak ?? simUser.streak,
        streak_freeze_count: loginEval.streak_freeze_count ?? simUser.streak_freeze_count,
        last_active_date: loginEval.last_active_date ?? simUser.last_active_date,
        daily_activity: daily
    };
}

export default function StreakLab() {
    const navigate = useNavigate();
    const today = getLocalTodayDate();

    const [liveUser, setLiveUser] = useState(null);
    const [hasBackup, setHasBackup] = useState(() => {
        try {
            return Boolean(localStorage.getItem(BACKUP_STORAGE_KEY));
        } catch {
            return false;
        }
    });
    const [simStreak, setSimStreak] = useState(5);
    const [simFreezes, setSimFreezes] = useState(2);
    const [simGapDays, setSimGapDays] = useState(3);
    const [sadExpression, setSadExpression] = useState("heartbroken");
    const [statusMessage, setStatusMessage] = useState("");
    const [activeOverlay, setActiveOverlay] = useState(null); // { kind: "ignite" | "status", ... }

    useEffect(() => {
        let mounted = true;
        getCurrentUser()
            .then((u) => { if (mounted) setLiveUser(u); })
            .catch(() => {});
        const onUpdate = (e) => {
            if (mounted && e.detail?.user) setLiveUser(e.detail.user);
        };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, []);

    const simUser = useMemo(
        () => buildSimulatedUser({ streak: simStreak, freezes: simFreezes, gapDays: simGapDays }),
        [simStreak, simFreezes, simGapDays]
    );
    const loginEval = useMemo(() => evaluateStreakOnLogin(simUser), [simUser]);
    const postLoginUser = useMemo(() => buildPostLoginUser(simUser, loginEval), [simUser, loginEval]);
    const activityEval = useMemo(() => calculateStreakOnActivity(postLoginUser), [postLoginUser]);

    const outcomeMeta = useMemo(() => {
        if (loginEval.freezeConsumed) {
            return {
                label: `FREEZE PROTECTED (${loginEval.freezesConsumedCount} used)`,
                tone: "is-ice"
            };
        }
        if (loginEval.streakBroken) {
            return { label: "STREAK BROKEN → 0", tone: "is-danger" };
        }
        if (simStreak === 0) {
            return { label: "UNLIT · READY TO IGNITE 0 → 1", tone: "is-primary" };
        }
        if (simGapDays === 0) {
            return { label: "LIT TODAY · SAFE", tone: "is-gold" };
        }
        return { label: "PENDING TODAY · SAFE", tone: "is-gold" };
    }, [loginEval, simStreak, simGapDays]);

    const launchLoginOverlayFor = (baseUser, evalResult) => {
        const afterUser = buildPostLoginUser(baseUser, evalResult);
        if (evalResult.freezeConsumed) {
            setActiveOverlay({
                kind: "status",
                user: afterUser,
                event: {
                    type: "freeze_protected",
                    previousStreak: evalResult.previousStreak,
                    currentStreak: evalResult.streak,
                    freezesConsumed: evalResult.freezesConsumedCount,
                    freezesRemaining: evalResult.streak_freeze_count,
                    frozenDates: evalResult.frozenDates
                }
            });
            return;
        }
        if (evalResult.streakBroken) {
            setActiveOverlay({
                kind: "status",
                user: afterUser,
                event: {
                    type: "streak_broken",
                    previousStreak: evalResult.previousStreak,
                    currentStreak: 0,
                    freezesConsumed: 0,
                    freezesRemaining: evalResult.streak_freeze_count,
                    frozenDates: []
                }
            });
            return;
        }
        // Otherwise preview completing today's activity -> Streak Ignition!
        const act = calculateStreakOnActivity(afterUser);
        const ignitedUser = {
            ...afterUser,
            streak: act.newStreak,
            streak_freeze_count: act.newFreezes,
            last_active_date: act.lastActiveDate,
            daily_activity: {
                ...(afterUser.daily_activity || {}),
                [today]: { lessonsCompleted: 1, xpEarned: 25 }
            }
        };
        setActiveOverlay({
            kind: "ignite",
            user: ignitedUser,
            prevStreak: afterUser.streak
        });
    };

    const handleSimulateActivityIgnite = () => {
        playNavTapSound();
        const ignitedUser = {
            ...postLoginUser,
            streak: activityEval.newStreak,
            streak_freeze_count: activityEval.newFreezes,
            last_active_date: activityEval.lastActiveDate,
            daily_activity: {
                ...(postLoginUser.daily_activity || {}),
                [today]: { lessonsCompleted: 1, xpEarned: 25 }
            }
        };
        setActiveOverlay({
            kind: "ignite",
            user: ignitedUser,
            prevStreak: postLoginUser.streak
        });
    };

    const handleApplyToLiveLocalApp = ({ streak, freezes, gapDays, title }) => {
        playNavTapSound();
        try {
            const existingRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (!localStorage.getItem(BACKUP_STORAGE_KEY) && existingRaw) {
                localStorage.setItem(BACKUP_STORAGE_KEY, existingRaw);
                setHasBackup(true);
            }
            const current = existingRaw ? JSON.parse(existingRaw) : {};
            const sim = buildSimulatedUser({ streak, freezes, gapDays });
            const nextProfile = {
                ...current,
                streak: sim.streak,
                streak_freeze_count: sim.streak_freeze_count,
                last_active_date: sim.last_active_date,
                daily_activity: sim.daily_activity,
                has_completed_onboarding: true,
                seen_guides: {
                    ...(current.seen_guides || {}),
                    learn: true,
                    practice_hub: true,
                    quests_board: true
                }
            };
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextProfile));
            // Clear prior seen/pending streak flags so the live app triggers freshly on reload!
            for (const key of Object.keys(localStorage)) {
                if (
                    key.startsWith("lasa_streak_ignited_seen_") ||
                    key.startsWith("lasa_pending_streak_event_") ||
                    key.startsWith("lasa_daily_review_done_")
                ) {
                    localStorage.removeItem(key);
                }
            }
            // Full reload into /practice so userService.loadPersistedGuestUser() runs evaluateStreakOnLogin() live!
            window.location.assign("/practice");
        } catch (err) {
            setStatusMessage(`Could not inject local scenario (${title}): ${err?.message || "storage blocked"}`);
        }
    };

    const handleRestoreBackup = () => {
        playNavTapSound();
        try {
            const backup = localStorage.getItem(BACKUP_STORAGE_KEY);
            if (!backup) return;
            localStorage.setItem(LOCAL_STORAGE_KEY, backup);
            localStorage.removeItem(BACKUP_STORAGE_KEY);
            for (const key of Object.keys(localStorage)) {
                if (key.startsWith("lasa_pending_streak_event_")) localStorage.removeItem(key);
            }
            setHasBackup(false);
            setStatusMessage("Restored your original local profile snapshot. Reloading…");
            window.setTimeout(() => window.location.reload(), 300);
        } catch {
            setStatusMessage("Could not restore backup.");
        }
    };

    const liveLitToday = hasRecordedActivityOnDate(liveUser, today);

    return (
        <div className="streak-lab-page">
            {activeOverlay?.kind === "ignite" && (
                <StreakIgnitionOverlay
                    user={activeOverlay.user}
                    prevStreak={activeOverlay.prevStreak}
                    onContinue={() => setActiveOverlay(null)}
                />
            )}

            {activeOverlay?.kind === "status" && (
                <StreakStatusOverlay
                    event={activeOverlay.event}
                    user={activeOverlay.user}
                    sadExpressionOverride={sadExpression}
                    allowReplay
                    onContinue={() => setActiveOverlay(null)}
                />
            )}

            <div className="streak-lab-shell">
                {/* Header */}
                <header className="streak-lab-header">
                    <div className="streak-lab-header-left">
                        <div className="streak-lab-nav-links">
                            <Link to="/learn" className="streak-lab-link-pill">
                                <ArrowLeft size={14} aria-hidden="true" />
                                <span>Back to App</span>
                            </Link>
                            <Link to="/practice" className="streak-lab-link-pill">
                                <Zap size={14} aria-hidden="true" />
                                <span>Practice Hub</span>
                            </Link>
                            <Link to="/sfx-lab" className="streak-lab-link-pill">
                                <Volume2 size={14} aria-hidden="true" />
                                <span>SFX Lab</span>
                            </Link>
                        </div>
                        <h1 className="streak-lab-title">Streak &amp; Freeze Testing Lab</h1>
                        <p className="streak-lab-subtitle">
                            Simulate any calendar gap, 1-freeze or 2-freeze rollover, streak break, or 0 → 1 ignition using the real production <code>streakService</code> engine — zero 24-hour waiting required.
                        </p>
                    </div>

                    <div className="streak-lab-live-snapshot" aria-label="Current live profile state">
                        <span className={`streak-lab-stat-pill ${liveLitToday ? "is-gold" : ""}`}>
                            <Flame size={13} aria-hidden="true" />
                            <span>Live Streak: <strong>{liveUser?.streak ?? 0}</strong></span>
                        </span>
                        <span className="streak-lab-stat-pill is-ice">
                            <Snowflake size={13} aria-hidden="true" />
                            <span>Freezes: <strong>{liveUser?.streak_freeze_count ?? 0}/2</strong></span>
                        </span>
                        <span className="streak-lab-stat-pill">
                            <Calendar size={13} aria-hidden="true" />
                            <span>Today Lit: <strong>{liveLitToday ? "Yes" : "No"}</strong></span>
                        </span>
                        {hasBackup && (
                            <button
                                type="button"
                                className="streak-lab-chip-btn is-active"
                                onClick={handleRestoreBackup}
                            >
                                <RotateCcw size={13} aria-hidden="true" />
                                <span>Restore Real Profile</span>
                            </button>
                        )}
                    </div>
                </header>

                {statusMessage && (
                    <div className="streak-lab-notice" role="status">
                        <span>{statusMessage}</span>
                    </div>
                )}

                {/* Section 1: Interactive Rollover Time-Machine Simulator */}
                <section className="streak-lab-section" aria-labelledby="streak-lab-sim-heading">
                    <h2 id="streak-lab-sim-heading" className="streak-lab-section-title">
                        <Clock size={18} aria-hidden="true" />
                        <span>Interactive Time-Machine Simulator</span>
                    </h2>

                    <div className="streak-lab-sim-grid">
                        {/* Left Controls */}
                        <div className="streak-lab-card" data-testid="streak-lab-controls">
                            <label className="streak-lab-field">
                                <span className="streak-lab-field-head">
                                    <span>Starting Streak Before Login</span>
                                    <strong>{simStreak} {simStreak === 1 ? "day" : "days"}</strong>
                                </span>
                                <input
                                    type="range"
                                    min="0"
                                    max="30"
                                    step="1"
                                    value={simStreak}
                                    onChange={(e) => setSimStreak(Number(e.target.value))}
                                    className="streak-lab-range"
                                />
                            </label>

                            <div className="streak-lab-field">
                                <span className="streak-lab-field-head">
                                    <span>Equipped Streak Freezes</span>
                                    <strong>{simFreezes} / 2</strong>
                                </span>
                                <div className="streak-lab-pill-row" role="group" aria-label="Equipped freezes">
                                    {[0, 1, 2].map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            className={`streak-lab-chip-btn${simFreezes === n ? " is-ice" : ""}`}
                                            onClick={() => setSimFreezes(n)}
                                        >
                                            <Snowflake size={13} aria-hidden="true" />
                                            <span>{n} / 2 Freezes</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="streak-lab-field">
                                <span className="streak-lab-field-head">
                                    <span>Last Active Date (Simulated Clock Gap)</span>
                                    <strong>{simUser.last_active_date || "NULL (Never)"}</strong>
                                </span>
                                <div className="streak-lab-pill-row" role="group" aria-label="Simulated day gap">
                                    {GAP_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`streak-lab-chip-btn${simGapDays === opt.value ? " is-active" : ""}`}
                                            onClick={() => setSimGapDays(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="streak-lab-field">
                                <span className="streak-lab-field-head">
                                    <span>Sad Pilly Expression (Streak Lost Scene)</span>
                                    <strong>{sadExpression}</strong>
                                </span>
                                <div className="streak-lab-pill-row" role="group" aria-label="Sad Pilly expression">
                                    {[
                                        { id: "heartbroken", label: "Heartbroken (Teardrop)" },
                                        { id: "shocked", label: "Shocked / Worried" },
                                        { id: "rebuilding", label: "Rebuilding / Determined" }
                                    ].map((expr) => (
                                        <button
                                            key={expr.id}
                                            type="button"
                                            className={`streak-lab-chip-btn${sadExpression === expr.id ? " is-active" : ""}`}
                                            onClick={() => setSadExpression(expr.id)}
                                        >
                                            {expr.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="streak-lab-actions-row">
                                <button
                                    type="button"
                                    data-testid="streak-lab-launch-overlay-btn"
                                    className="duo-button duo-button-primary"
                                    onClick={() => {
                                        playNavTapSound();
                                        launchLoginOverlayFor(simUser, loginEval);
                                    }}
                                >
                                    <Play size={15} aria-hidden="true" />
                                    <span>
                                        {loginEval.freezeConsumed
                                            ? "Launch Freeze Protected Scene"
                                            : loginEval.streakBroken
                                            ? "Launch Streak Lost Scene"
                                            : "Launch Ignite Scene"}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    data-testid="streak-lab-ignite-activity-btn"
                                    className="duo-button duo-button-secondary"
                                    onClick={handleSimulateActivityIgnite}
                                >
                                    <Flame size={15} aria-hidden="true" />
                                    <span>Simulate Activity ({postLoginUser.streak} → {activityEval.newStreak})</span>
                                </button>
                            </div>
                        </div>

                        {/* Right Live Engine Readout + Rolling 5-Day Calendar */}
                        <div className="streak-lab-card" data-testid="streak-lab-readout">
                            <div className="streak-lab-output-head">
                                <strong>Live Engine Evaluation</strong>
                                <span className={`streak-lab-stat-pill ${outcomeMeta.tone}`} data-testid="streak-lab-outcome-pill">
                                    {outcomeMeta.label}
                                </span>
                            </div>

                            <div className="streak-lab-output-grid">
                                <div className="streak-lab-metric-tile">
                                    <span>Post-Login Streak</span>
                                    <strong>{loginEval.streak ?? 0} days</strong>
                                </div>
                                <div className="streak-lab-metric-tile">
                                    <span>Freezes Left</span>
                                    <strong>{loginEval.streak_freeze_count ?? 0} / 2</strong>
                                </div>
                                <div className="streak-lab-metric-tile">
                                    <span>Frozen Dates Marked</span>
                                    <strong>{(loginEval.frozenDates || []).length > 0 ? loginEval.frozenDates.join(", ") : "None"}</strong>
                                </div>
                                <div className="streak-lab-metric-tile">
                                    <span>After 1 Activity Today</span>
                                    <strong>{activityEval.newStreak} {activityEval.newStreak === 1 ? "day" : "days"}</strong>
                                </div>
                            </div>

                            <StreakCalendarCard
                                user={postLoginUser}
                                daysCount={5}
                                todayLit={simGapDays === 0 && simStreak > 0}
                                frozenDatesOverride={loginEval.frozenDates}
                                freezeCount={loginEval.streak_freeze_count ?? 0}
                                caption="Live 5-day rolling calendar preview (3 past days + Today + Tomorrow)."
                            />

                            <div className="streak-lab-actions-row">
                                <button
                                    type="button"
                                    data-testid="streak-lab-inject-custom-btn"
                                    className="streak-lab-chip-btn is-gold"
                                    onClick={() => handleApplyToLiveLocalApp({
                                        streak: simStreak,
                                        freezes: simFreezes,
                                        gapDays: simGapDays,
                                        title: "Custom Simulator State"
                                    })}
                                >
                                    <Sparkles size={13} aria-hidden="true" />
                                    <span>Inject Into Live App &amp; Open /practice</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 2: One-Click Scenario Presets */}
                <section className="streak-lab-section" aria-labelledby="streak-lab-presets-heading">
                    <h2 id="streak-lab-presets-heading" className="streak-lab-section-title">
                        <ShieldCheck size={18} aria-hidden="true" />
                        <span>One-Click Edge-Case Presets</span>
                    </h2>

                    <div className="streak-lab-presets-grid">
                        {SCENARIO_PRESETS.map((preset) => (
                            <article key={preset.id} className="streak-lab-preset-card" data-testid={`streak-lab-preset-${preset.id}`}>
                                <div>
                                    <div className="streak-lab-output-head">
                                        <h3>{preset.title}</h3>
                                        <span className={`streak-lab-stat-pill ${preset.badgeTone}`}>{preset.badge}</span>
                                    </div>
                                    <p>{preset.desc}</p>
                                </div>

                                <div className="streak-lab-actions-row">
                                    <button
                                        type="button"
                                        className="streak-lab-chip-btn is-active"
                                        onClick={() => {
                                            playNavTapSound();
                                            setSimStreak(preset.streak);
                                            setSimFreezes(preset.freezes);
                                            setSimGapDays(preset.gapDays);
                                            const built = buildSimulatedUser(preset);
                                            launchLoginOverlayFor(built, evaluateStreakOnLogin(built));
                                        }}
                                    >
                                        <Play size={13} aria-hidden="true" />
                                        <span>Preview Scene</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="streak-lab-chip-btn"
                                        onClick={() => {
                                            playNavTapSound();
                                            setSimStreak(preset.streak);
                                            setSimFreezes(preset.freezes);
                                            setSimGapDays(preset.gapDays);
                                        }}
                                    >
                                        <span>Load in Sim</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="streak-lab-chip-btn is-gold"
                                        onClick={() => handleApplyToLiveLocalApp(preset)}
                                    >
                                        <span>Test Live in /practice</span>
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Section 3: All 5 Flame States Visual Reference */}
                <section className="streak-lab-section" aria-labelledby="streak-lab-flames-heading">
                    <h2 id="streak-lab-flames-heading" className="streak-lab-section-title">
                        <Flame size={18} aria-hidden="true" />
                        <span>All 5 Flame Visual States</span>
                    </h2>

                    <div className="streak-lab-flames-grid">
                        {[
                            { state: "dead", label: "Dormant (0 / Unlit)", desc: "Before first daily activity" },
                            { state: "igniting", label: "Igniting Burst", desc: "Flame sparks + fiery SFX" },
                            { state: "lit", label: "Lit Active", desc: "Warm swaying flame" },
                            { state: "frozen", label: "Freeze Protected", desc: "Crystalline icy shield" },
                            { state: "broken", label: "Streak Reset", desc: "Cracked ember + wisp" }
                        ].map((item) => (
                            <div key={item.state} className="streak-lab-flame-tile">
                                <StreakFlame state={item.state} size={74} />
                                <strong>{item.label}</strong>
                                <span>{item.desc}</span>
                            </div>
                        ))}
                    </div>

                    <div className="streak-lab-actions-row">
                        <button
                            type="button"
                            className="streak-lab-chip-btn"
                            onClick={() => navigate("/sfx-lab")}
                        >
                            <Volume2 size={13} aria-hidden="true" />
                            <span>Audition Fiery / Freeze / Broken SFX in /sfx-lab</span>
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
}
