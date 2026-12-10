import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, RotateCcw, ShieldCheck, Snowflake } from "lucide-react";
import pillyStreakFrozen from "../../assets/pilly/streak/pilly-streak-frozen.png";
import pillyStreakSadSigh from "../../assets/pilly/streak/pilly-streak-sad-sigh.png";
import pillyWarning from "../../assets/pilly/pilly-warning.png";
import pillyThinking from "../../assets/pilly/pilly-thinking.png";
import StreakFlame from "./StreakFlame.jsx";
import StreakCalendarCard from "./StreakCalendarCard.jsx";
import { isShopUnlocked } from "../../services/userService.js";
import { playNavTapSound, playStreakBrokenSound, playStreakFreezeSound } from "../../utils/uiSfx.js";
import "../../styles/hubWorkspace.css";

const SAD_EXPRESSIONS = {
    heartbroken: {
        id: "heartbroken",
        image: pillyStreakSadSigh,
        alt: "Pilly looking heartbroken with a teardrop while hugging an extinguished gray flame",
        headline: (prev) => (prev > 1 ? `Your ${prev}-day streak ended` : "Your streak went out"),
        note: "Pilly tried to keep the embers glowing — finish one quick review today to spark a fresh streak!"
    },
    shocked: {
        id: "shocked",
        image: pillyWarning,
        alt: "Pilly looking worried and apologetic after the streak went out",
        headline: (prev) => (prev > 1 ? `Oh no — your ${prev}-day streak reset` : "Oh no — your streak reset"),
        note: "It happens on busy shifts! Complete a 1-minute review today and equip a Streak Freeze in the Shop."
    },
    rebuilding: {
        id: "rebuilding",
        image: pillyThinking,
        alt: "Pilly looking pensively determined to start a new streak",
        headline: (prev) => (prev > 1 ? `Ready to rebuild your ${prev}-day run?` : "Ready to light a fresh streak?"),
        note: "Every pharmacy rotation gets stronger with practice. Jump into one quick drill to start Day 1!"
    }
};

function resolveSadExpression(requestedKey, seedNumber = 0) {
    if (requestedKey && SAD_EXPRESSIONS[requestedKey]) {
        return SAD_EXPRESSIONS[requestedKey];
    }
    const keys = ["heartbroken", "shocked", "rebuilding"];
    // Default to our signature heartbroken teardrop Pilly on first reset, varying by previous streak count
    if (seedNumber <= 1 || seedNumber % 3 === 2) return SAD_EXPRESSIONS.heartbroken;
    return SAD_EXPRESSIONS[keys[Math.abs(seedNumber) % keys.length]] || SAD_EXPRESSIONS.heartbroken;
}

/**
 * Full-screen choreographed overlay shown on login when a learner's streak rollover either:
 * - "freeze_protected": Multi-phase Weak Flame -> Crystalline Freeze Shield Burst -> Living Frost Hover + Frozen Pilly
 * - "streak_broken": Multi-phase Dying Flame -> Crack & Smoke Extinguish -> Sad Pilly reaction (3 expressions)
 */
export default function StreakStatusOverlay({
    event,
    user,
    onContinue,
    sadExpressionOverride = null,
    allowReplay = false
}) {
    const stopSfxRef = useRef(null);
    const timersRef = useRef([]);
    const isFreeze = event?.type === "freeze_protected";
    const previousStreak = Math.max(0, Number(event?.previousStreak) || 0);
    const currentStreak = Math.max(0, Number(event?.currentStreak ?? user?.streak) || 0);
    const freezesConsumed = Math.max(1, Number(event?.freezesConsumed) || 1);
    const freezesRemaining = Math.max(0, Number(event?.freezesRemaining ?? user?.streak_freeze_count) || 0);
    const frozenDates = Array.isArray(event?.frozenDates) ? event.frozenDates : [];
    const shopReady = isShopUnlocked(user);

    const [phase, setPhase] = useState(() => (isFreeze ? "freeze_risk" : "dying"));
    const [replayTick, setReplayTick] = useState(0);

    const sadExpr = resolveSadExpression(sadExpressionOverride, previousStreak);

    useEffect(() => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
        stopSfxRef.current?.();
        stopSfxRef.current = null;

        if (isFreeze) {
            const t1 = window.setTimeout(() => {
                setPhase("freezing");
                stopSfxRef.current = playStreakFreezeSound();
            }, 520);
            const t2 = window.setTimeout(() => {
                setPhase("frozen");
            }, 1440);
            timersRef.current = [t1, t2];
        } else {
            const t1 = window.setTimeout(() => {
                setPhase("extinguishing");
                stopSfxRef.current = playStreakBrokenSound();
            }, 560);
            const t2 = window.setTimeout(() => {
                setPhase("broken");
            }, 1380);
            timersRef.current = [t1, t2];
        }

        return () => {
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
            stopSfxRef.current?.();
            stopSfxRef.current = null;
        };
    }, [isFreeze, replayTick]);

    const handleReplay = () => {
        playNavTapSound();
        setPhase(isFreeze ? "freeze_risk" : "dying");
        setReplayTick((n) => n + 1);
    };

    const handleClose = () => {
        stopSfxRef.current?.();
        stopSfxRef.current = null;
        playNavTapSound();
        onContinue?.();
    };

    const isPreTrigger = phase === "freeze_risk" || phase === "dying";
    const isFrozenActive = phase === "freezing" || phase === "frozen";
    const isExtinguished = phase === "extinguishing" || phase === "broken";

    const headline = isFreeze
        ? (isPreTrigger ? "Streak at risk…" : `Your ${currentStreak}-day streak was saved!`)
        : (isPreTrigger ? "Oh no — your flame is fading…" : sadExpr.headline(previousStreak));

    const description = isFreeze
        ? `${freezesConsumed === 1 ? "1 Streak Freeze protected yesterday." : `${freezesConsumed} Streak Freezes protected your missed days.`} You have ${freezesRemaining} of 2 Freezes left — finish a quick drill today to keep it burning!`
        : sadExpr.note;

    const displayedNumber = isFreeze
        ? currentStreak
        : (isPreTrigger ? previousStreak : 0);

    const pillySrc = isFreeze
        ? pillyStreakFrozen
        : (isPreTrigger ? pillyWarning : sadExpr.image);

    const pillyAlt = isFreeze
        ? "Pilly in a cozy winter scarf holding up a glowing ice snowflake shield"
        : (isPreTrigger ? "Pilly looking worried as the streak flame fades" : sadExpr.alt);

    return (
        <div
            className={`duo-immersive-screen lasa-streak-overlay${isFreeze ? " is-freeze-scene" : " is-broken-scene"}`}
            role="dialog"
            aria-modal="true"
            aria-label={headline}
            data-testid={isFreeze ? "streak-freeze-overlay" : "streak-broken-overlay"}
            data-streak-phase={phase}
        >
            <main className="duo-streak-stage">
                <span className={`lasa-streak-status-pill ${isFreeze ? "is-frozen" : "is-broken"}`}>
                    {isFreeze ? (
                        <>
                            <Snowflake size={14} aria-hidden="true" />
                            <span>{isPreTrigger ? "PROTECTING STREAK…" : "STREAK FREEZE ACTIVATED"}</span>
                        </>
                    ) : (
                        <span>{isPreTrigger ? "FLAME FADING…" : "STREAK RESET"}</span>
                    )}
                </span>

                {/* Choreographed Mascot + Flame Stage Lockup */}
                <div className="lasa-streak-visual-stage">
                    <StreakFlame key={`flame-${replayTick}`} state={phase} size={114} />
                    <img
                        key={`pilly-${isFreeze ? "frozen" : (isPreTrigger ? "warn" : sadExpr.id)}-${replayTick}`}
                        src={pillySrc}
                        alt={pillyAlt}
                        className={`lasa-streak-pilly-art${isFreeze ? (isFrozenActive ? " is-shield-pop" : " is-pre-freeze") : (isExtinguished ? " is-sad-droop" : " is-worried-tremble")}`}
                    />
                </div>

                <h1 className={`duo-streak-big-number ${isFreeze ? (isFrozenActive ? "is-frozen is-num-pop" : "") : (isExtinguished ? "is-dead is-num-drop" : "")}`}>
                    {displayedNumber}
                </h1>
                <p className={`duo-streak-label ${isFreeze ? (isFrozenActive ? "is-frozen" : "") : (isExtinguished ? "is-dead" : "")}`}>
                    {headline}
                </p>

                <p className="lasa-streak-status-desc">{description}</p>

                {isFreeze && (
                    <div className="lasa-streak-freeze-meter" role="status">
                        <ShieldCheck size={15} aria-hidden="true" />
                        <span>Streak Freezes Remaining: <strong>{freezesRemaining} / 2</strong></span>
                    </div>
                )}

                <div className="duo-streak-calendar-shell">
                    <StreakCalendarCard
                        user={user}
                        daysCount={5}
                        todayLit={false}
                        animateFrozen={phase === "freezing"}
                        frozenDatesOverride={isFreeze && isFrozenActive ? frozenDates : []}
                        caption={isFreeze
                            ? "Finish 1 stage or quick review today to relight your flame!"
                            : "Start a fresh streak today with any stage or Practice drill."}
                    />
                </div>
            </main>

            <div className="duo-immersive-footer-wrap">
                <footer className={`duo-immersive-footer${isFreeze && !allowReplay && !(freezesRemaining === 0 && shopReady) ? " is-single-action" : ""}`}>
                    {allowReplay && (
                        <button
                            type="button"
                            data-testid="streak-status-replay-btn"
                            className="duo-button duo-button-secondary"
                            onClick={handleReplay}
                        >
                            <RotateCcw size={15} aria-hidden="true" />
                            <span>Replay Animation</span>
                        </button>
                    )}

                    {isFreeze && freezesRemaining === 0 && shopReady && (
                        <Link
                            to="/shop"
                            className="duo-button duo-button-secondary"
                            onClick={handleClose}
                        >
                            <Snowflake size={16} aria-hidden="true" />
                            <span>Restock Freeze in Shop</span>
                        </Link>
                    )}

                    {!isFreeze && (
                        <button
                            type="button"
                            className="duo-button duo-button-secondary"
                            onClick={handleClose}
                        >
                            <span>Continue</span>
                        </button>
                    )}

                    {isFreeze ? (
                        <button
                            type="button"
                            data-testid="streak-status-continue-btn"
                            className="duo-button duo-button-primary"
                            onClick={handleClose}
                        >
                            <span>Continue</span>
                        </button>
                    ) : (
                        <Link
                            to="/practice"
                            data-testid="streak-broken-practice-btn"
                            className="duo-button duo-button-primary"
                            onClick={handleClose}
                        >
                            <span>Start Quick Review</span>
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                    )}
                </footer>
            </div>
        </div>
    );
}
