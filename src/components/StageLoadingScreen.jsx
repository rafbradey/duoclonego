import { useEffect, useMemo, useState } from "react";
import { getPillyCostumeAsset, PILLY_COSTUME_PORTRAITS } from "../config/pillyAssets.js";
import useEquippedPillyCostume from "../hooks/useEquippedPillyCostume.js";
import "./StageLoadingScreen.css";

const FRAME_INTERVAL_MS = 190;

const BASE_URL = ((typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/").replace(/\/?$/, "/");

const PILLY_DANCE_FRAMES = [
    `${BASE_URL}assets/pilly/dance/dance-1.png`,
    `${BASE_URL}assets/pilly/dance/dance-2.png`,
    `${BASE_URL}assets/pilly/dance/dance-3.png`,
    `${BASE_URL}assets/pilly/dance/dance-4.png`
];

const STAGE_LOADING_TIPS = [
    "Read the whole drug name from start to finish — many mix-ups happen in the middle letters.",
    "Capitalized letters like predniSONE and prednisoLONE highlight the part that makes each name different.",
    "Sound-alike medicines can treat completely different things. Always double-check the spelling.",
    "When you hear a medicine name aloud, pause and picture its full spelling before picking.",
    "Checking what a medicine is used for is one of the fastest ways to spot a name mix-up.",
    "Slowing down the audio to 0.75x makes tricky endings much easier to hear clearly.",
    "Two medicines can start with the same five letters and still work in totally different ways.",
    "Take one extra second to check both the name and its purpose — small pauses prevent big mistakes."
];

function pickDeterministicTip(seed = "") {
    const str = String(seed || "");
    if (!str) return STAGE_LOADING_TIPS[0];
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
        hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
    }
    return STAGE_LOADING_TIPS[Math.abs(hash) % STAGE_LOADING_TIPS.length];
}

function getInitialReducedMotion() {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Duolingo-style Pre-Lesson Loading Screen featuring a 4-frame dancing Pilly
 * animation while stage audio files preload before Question 1 starts.
 */
function StageLoadingScreen({
    progress = 0,
    statusLabel = "Loading audio...",
    stageTitle = "",
    tipSeed = ""
}) {
    const [frameIndex, setFrameIndex] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(getInitialReducedMotion);
    const equippedCostume = useEquippedPillyCostume();
    const hasCustomCostume = Boolean(equippedCostume && Object.hasOwn(PILLY_COSTUME_PORTRAITS, equippedCostume));

    const clampedProgress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    const tipText = useMemo(() => pickDeterministicTip(tipSeed || stageTitle), [tipSeed, stageTitle]);

    // Track prefers-reduced-motion live changes
    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const handleChange = (event) => setReducedMotion(event.matches);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", handleChange);
            return () => mq.removeEventListener("change", handleChange);
        }
        mq.addListener(handleChange);
        return () => mq.removeListener(handleChange);
    }, []);

    // Preload all 4 dance frames eagerly so frame swaps never flicker
    useEffect(() => {
        if (typeof window === "undefined" || typeof window.Image !== "function") return;
        for (const src of PILLY_DANCE_FRAMES) {
            const img = new window.Image();
            img.decoding = "async";
            img.src = src;
        }
    }, []);

    // Cycle dance frames at ~5.25 FPS (190ms) unless reduced motion is enabled
    useEffect(() => {
        if (reducedMotion || hasCustomCostume) return undefined;
        const intervalId = window.setInterval(() => {
            setFrameIndex((prev) => (prev + 1) % PILLY_DANCE_FRAMES.length);
        }, FRAME_INTERVAL_MS);
        return () => window.clearInterval(intervalId);
    }, [reducedMotion, hasCustomCostume]);

    const visibleFrame = reducedMotion ? 0 : frameIndex;

    return (
        <section
            className="stage-loading-screen"
            data-testid="stage-loading-screen"
            aria-label="Preparing lesson stage"
        >
            <div className="stage-loading-inner">
                <div className="stage-loading-mascot-stage">
                    <span className="stage-loading-note stage-loading-note-1" aria-hidden="true">♪</span>
                    <span className="stage-loading-note stage-loading-note-2" aria-hidden="true">♫</span>
                    <span className="stage-loading-note stage-loading-note-3" aria-hidden="true">♪</span>

                    {hasCustomCostume ? (
                        <div className="stage-loading-sprite-box stage-loading-costume-wrap">
                            <img
                                src={getPillyCostumeAsset(equippedCostume)}
                                alt="Pilly dancing while stage audio loads"
                                width={180}
                                height={180}
                                className="stage-loading-costume-img"
                                decoding="async"
                            />
                        </div>
                    ) : (
                        <div
                            className="stage-loading-sprite-box"
                            data-active-frame={visibleFrame + 1}
                        >
                            {PILLY_DANCE_FRAMES.map((src, idx) => {
                                const isActive = idx === visibleFrame;
                                return (
                                    <img
                                        key={src}
                                        src={src}
                                        alt={isActive ? "Pilly dancing while stage audio loads" : ""}
                                        aria-hidden={isActive ? undefined : "true"}
                                        width={180}
                                        height={180}
                                        decoding="async"
                                        data-dance-frame={idx + 1}
                                        className={`stage-loading-frame ${isActive ? "is-active" : ""}`}
                                    />
                                );
                            })}
                        </div>
                    )}

                    <div className="stage-loading-shadow" aria-hidden="true" />
                </div>

                {stageTitle && (
                    <p className="stage-loading-stage-title">{stageTitle}</p>
                )}

                <div className="stage-loading-progress-group">
                    <label htmlFor="stage-audio-progress" className="stage-loading-status" role="status" aria-live="polite">
                        <span>{statusLabel}</span>
                        <span className="stage-loading-percent">{clampedProgress}%</span>
                    </label>
                    <progress
                        id="stage-audio-progress"
                        className="stage-loading-progress"
                        max={100}
                        value={clampedProgress}
                    />
                </div>

                <aside className="stage-loading-tip" aria-label="Quick Safety Tip">
                    <span className="stage-loading-tip-label">QUICK SAFETY TIP</span>
                    <p className="stage-loading-tip-text">{tipText}</p>
                </aside>
            </div>
        </section>
    );
}

export default StageLoadingScreen;
