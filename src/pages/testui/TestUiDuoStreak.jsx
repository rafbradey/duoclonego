import { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { Flame, RotateCcw } from "lucide-react";
import StreakFlame from "../../components/testui/StreakFlame.jsx";
import StreakCalendarCard from "../../components/testui/StreakCalendarCard.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";

/**
 * Full-Screen Duolingo-Inspired Streak Celebration & Dead -> Lit Flame Ignition Demo.
 * Matches Screenshot 4: extinguished slate flame -> ignites into warm amber-gold flame,
 * counter increments, and today's circle checks off in the 5-day Streak Calendar!
 */
export default function TestUiDuoStreak() {
    const navigate = useNavigate();
    const { user } = useOutletContext() || {};
    const targetStreak = Math.max(1, Number(user?.streak) || 1);

    const [phase, setPhase] = useState("dead"); // "dead" | "igniting" | "lit"
    const [cycleKey, setCycleKey] = useState(0);
    const timersRef = useRef([]);

    const clearTimers = () => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    };

    const runIgnitionSequence = () => {
        clearTimers();
        setPhase("dead");
        setCycleKey((k) => k + 1);
        const t1 = window.setTimeout(() => setPhase("igniting"), 550);
        const t2 = window.setTimeout(() => setPhase("lit"), 1350);
        timersRef.current = [t1, t2];
    };

    useEffect(() => {
        const t1 = window.setTimeout(() => setPhase("igniting"), 550);
        const t2 = window.setTimeout(() => setPhase("lit"), 1350);
        timersRef.current = [t1, t2];
        return clearTimers;
    }, []);

    const isDead = phase === "dead";
    const displayedCount = isDead ? Math.max(0, targetStreak - 1) : targetStreak;

    return (
        <div className="duo-immersive-screen" data-testid="duo-streak-screen">
            <main className="duo-streak-stage">
                <StreakFlame key={cycleKey} state={phase} size={116} />

                <h1 className={`duo-streak-big-number${isDead ? " is-dead" : ""}`}>
                    {displayedCount}
                </h1>
                <p className={`duo-streak-label${isDead ? " is-dead" : ""}`}>
                    {displayedCount === 1 ? "day streak" : "day streak"}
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
                <footer className="duo-immersive-footer">
                    <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="duo-button duo-button-secondary"
                            onClick={() => {
                                playNavTapSound();
                                runIgnitionSequence();
                            }}
                        >
                            <RotateCcw size={15} aria-hidden="true" />
                            <span>Replay Ignition</span>
                        </button>
                        <button
                            type="button"
                            className="duo-button duo-button-secondary"
                            onClick={() => {
                                playNavTapSound();
                                clearTimers();
                                setPhase((prev) => (prev === "dead" ? "igniting" : "dead"));
                                if (phase === "dead") {
                                    timersRef.current = [window.setTimeout(() => setPhase("lit"), 800)];
                                }
                            }}
                        >
                            <Flame size={15} aria-hidden="true" />
                            <span>{isDead ? "Light Flame" : "Show Dead Flame"}</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        className="duo-button duo-button-primary"
                        onClick={() => {
                            playNavTapSound();
                            navigate("/testUI/practice");
                        }}
                    >
                        <span>Continue</span>
                    </button>
                </footer>
            </div>
        </div>
    );
}
