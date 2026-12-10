import { useEffect, useRef, useState } from "react";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { playNavTapSound } from "../../utils/uiSfx.js";

/**
 * Multi-state expressive Pilly mascot for /testUI Hero, Login, and Sign Up stages.
 * Supports spring entrance, idle breathing, hover-wave, tap celebration burst,
 * and IntersectionObserver offscreen pausing.
 */
export default function AnimatedPilly({
    mood = "happy",
    costumeId = null,
    size = 220,
    caption = "",
    interactive = true,
    celebrating = false,
    className = ""
}) {
    const stageRef = useRef(null);
    const waveTimerRef = useRef(null);
    const [isWaving, setIsWaving] = useState(false);
    const [inView, setInView] = useState(true);

    useEffect(() => {
        if (!("IntersectionObserver" in window) || !stageRef.current) return undefined;
        const observer = new IntersectionObserver(
            ([entry]) => setInView(entry.isIntersecting),
            { threshold: 0.05 }
        );
        observer.observe(stageRef.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => () => {
        if (waveTimerRef.current) clearTimeout(waveTimerRef.current);
    }, []);

    const triggerWave = () => {
        if (!interactive) return;
        playNavTapSound();
        setIsWaving(true);
        if (waveTimerRef.current) clearTimeout(waveTimerRef.current);
        waveTimerRef.current = setTimeout(() => setIsWaving(false), 900);
    };

    const effectiveMood = celebrating || isWaving ? "happy" : mood;
    const src = getPillyAsset(effectiveMood, costumeId);

    return (
        <div
            ref={stageRef}
            className={`testui-pilly-stage${isWaving ? " is-waving" : ""}${celebrating ? " is-celebrating" : ""}${inView ? " is-in-view" : ""}${className ? ` ${className}` : ""}`}
            style={{ "--pilly-size": `${size}px` }}
            onMouseEnter={() => { if (interactive) setIsWaving(true); }}
            onMouseLeave={() => { if (interactive) setIsWaving(false); }}
        >
            <div className="testui-pilly-pedestal" aria-hidden="true" />
            <div className="testui-pilly-sparkles" aria-hidden="true">
                <span className="testui-pilly-spark s1">✦</span>
                <span className="testui-pilly-spark s2">✦</span>
                <span className="testui-pilly-spark s3">✦</span>
            </div>
            {interactive ? (
                <button
                    type="button"
                    className="testui-pilly-trigger"
                    onClick={triggerWave}
                    aria-label="Wave at Pilly"
                    title="Tap to wave at Pilly"
                >
                    <img
                        src={src}
                        alt="Pilly, your LASA-Quest study companion"
                        width={size}
                        height={size}
                        draggable="false"
                        className="testui-pilly-img"
                    />
                </button>
            ) : (
                <img
                    src={src}
                    alt="Pilly, your LASA-Quest study companion"
                    width={size}
                    height={size}
                    draggable="false"
                    className="testui-pilly-img"
                />
            )}
            {caption && (
                <div className="testui-pilly-speech" role="status">
                    <span>{isWaving ? "Ready when you are!" : caption}</span>
                </div>
            )}
        </div>
    );
}
