import { useEffect, useState } from "react";
import "./DancingPillySprite.css";

const FRAME_INTERVAL_MS = 190;
const BASE_URL = ((typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/").replace(/\/?$/, "/");

const DANCE_FRAME_URLS = [
    `${BASE_URL}assets/pilly/dance/dance-1.png`,
    `${BASE_URL}assets/pilly/dance/dance-2.png`,
    `${BASE_URL}assets/pilly/dance/dance-3.png`,
    `${BASE_URL}assets/pilly/dance/dance-4.png`
];

function getInitialReducedMotion() {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 4-Frame Celebratory Dancing Pilly Sprite.
 *
 * Cognitive Load / Seductive Details Rule:
 * Use ONLY on Pre-Lesson Loading (`StageLoadingScreen`) and Stage Complete / Unit Mastery
 * Victory screens (`LessonCompletion`) — NEVER during Micro-Preview encoding or active questions.
 */
export default function DancingPillySprite({
    size = 176,
    alt = "Pilly dancing in celebration",
    showNotes = true,
    showShadow = true,
    className = ""
}) {
    const [frameIndex, setFrameIndex] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(getInitialReducedMotion);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onChange = (event) => setReducedMotion(event.matches);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            return () => mq.removeEventListener("change", onChange);
        }
        mq.addListener(onChange);
        return () => mq.removeListener(onChange);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.Image !== "function") return;
        for (const src of DANCE_FRAME_URLS) {
            const img = new window.Image();
            img.decoding = "async";
            img.src = src;
        }
    }, []);

    useEffect(() => {
        if (reducedMotion) return undefined;
        const id = window.setInterval(() => {
            setFrameIndex((prev) => (prev + 1) % DANCE_FRAME_URLS.length);
        }, FRAME_INTERVAL_MS);
        return () => window.clearInterval(id);
    }, [reducedMotion]);

    const visibleFrame = reducedMotion ? 0 : frameIndex;

    return (
        <div
            className={`dancing-pilly-stage ${className}`.trim()}
            style={{ "--pilly-dance-size": `${size}px` }}
            data-testid="dancing-pilly-sprite"
        >
            {showNotes && (
                <>
                    <span className="dancing-pilly-note dancing-pilly-note-1" aria-hidden="true">♪</span>
                    <span className="dancing-pilly-note dancing-pilly-note-2" aria-hidden="true">♫</span>
                    <span className="dancing-pilly-note dancing-pilly-note-3" aria-hidden="true">♪</span>
                </>
            )}

            <div className="dancing-pilly-box stage-loading-sprite-box" data-active-frame={visibleFrame + 1}>
                {DANCE_FRAME_URLS.map((src, idx) => {
                    const isActive = idx === visibleFrame;
                    return (
                        <img
                            key={src}
                            src={src}
                            alt={isActive ? alt : ""}
                            aria-hidden={isActive ? undefined : "true"}
                            width={size}
                            height={size}
                            decoding="async"
                            data-dance-frame={idx + 1}
                            className={`dancing-pilly-frame stage-loading-frame ${isActive ? "is-active" : ""}`}
                        />
                    );
                })}
            </div>

            {showShadow && <div className="dancing-pilly-shadow stage-loading-shadow" aria-hidden="true" />}
        </div>
    );
}
