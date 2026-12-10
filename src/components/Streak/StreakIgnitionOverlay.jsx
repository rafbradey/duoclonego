import { useEffect, useRef, useState } from "react";
import StreakFlame from "./StreakFlame.jsx";
import StreakCalendarCard from "./StreakCalendarCard.jsx";
import { playNavTapSound, playStreakIgniteSound } from "../../utils/uiSfx.js";
import "../../styles/hubWorkspace.css";

/**
 * Full-screen once-per-day Streak Ignition celebration shown when a learner
 * completes their first stage or practice drill of the day and lights/extends their streak.
 */
export default function StreakIgnitionOverlay({ user, prevStreak = 0, onContinue }) {
    const targetStreak = Math.max(1, Number(user?.streak) || 1);
    const startingStreak = Math.max(0, Math.min(targetStreak - 1, Number(prevStreak) || 0));
    const [phase, setPhase] = useState("dead"); // "dead" | "igniting" | "lit"
    const stopSfxRef = useRef(null);

    useEffect(() => {
        const t1 = window.setTimeout(() => {
            setPhase("igniting");
            stopSfxRef.current = playStreakIgniteSound();
        }, 480);
        const t2 = window.setTimeout(() => setPhase("lit"), 1260);
        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
            stopSfxRef.current?.();
            stopSfxRef.current = null;
        };
    }, []);

    const isDead = phase === "dead";
    const displayedCount = isDead ? startingStreak : targetStreak;

    return (
        <div
            className="duo-immersive-screen lasa-streak-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${targetStreak} day streak celebration`}
            data-testid="streak-ignition-overlay"
        >
            <main className="duo-streak-stage">
                <StreakFlame state={phase} size={116} />

                <h1 className={`duo-streak-big-number${isDead ? " is-dead" : ""}`}>
                    {displayedCount}
                </h1>
                <p className={`duo-streak-label${isDead ? " is-dead" : ""}`}>
                    day streak
                </p>

                <div className="duo-streak-calendar-shell">
                    <StreakCalendarCard
                        user={user}
                        daysCount={5}
                        todayLit={!isDead}
                        animateToday={phase === "igniting"}
                        caption="Practice each day so your streak won't reset!"
                    />
                </div>
            </main>

            <div className="duo-immersive-footer-wrap">
                <footer className="duo-immersive-footer is-single-action">
                    <button
                        type="button"
                        data-testid="streak-ignition-continue-btn"
                        className="duo-button duo-button-primary"
                        onClick={() => {
                            stopSfxRef.current?.();
                            stopSfxRef.current = null;
                            playNavTapSound();
                            onContinue?.();
                        }}
                    >
                        <span>Continue</span>
                    </button>
                </footer>
            </div>
        </div>
    );
}
