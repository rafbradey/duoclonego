import { useEffect, useState } from "react";
import { getThemePillyFrames, getThemePillyPackId } from "../../config/themeMediaConfig.js";
import useActiveDocumentTheme from "../../hooks/useActiveDocumentTheme.js";
import "./DancingPillySprite.css";

const FRAME_INTERVAL_MS = 190;
const BASE_URL = ((typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/").replace(/\/?$/, "/");

const DEFAULT_DANCE_FRAME_URLS = [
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
 * 4-Frame Celebratory Dancing Pilly Sprite (theme-reactive for Rare/Epic/Legendary).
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
    themeId = null,
    className = ""
}) {
    const activeThemeId = useActiveDocumentTheme(themeId);
    const packId = getThemePillyPackId(activeThemeId);
    const themeFrames = getThemePillyFrames(activeThemeId);
    const [failedPack, setFailedPack] = useState(null);

    const useThemePack = Boolean(themeFrames && packId && failedPack !== packId);
    const frameUrls = useThemePack ? themeFrames : DEFAULT_DANCE_FRAME_URLS;
    const noteSymbols = packId === "cosmic"
        ? ["✦", "✧", "✦"]
        : packId === "royal"
        ? ["★", "✦", "★"]
        : packId === "cyber"
        ? ["◆", "⚡", "◆"]
        : ["♪", "♫", "♪"];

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
        for (const src of frameUrls) {
            const img = new window.Image();
            img.decoding = "async";
            img.src = src;
        }
    }, [frameUrls]);

    useEffect(() => {
        if (reducedMotion) return undefined;
        const id = window.setInterval(() => {
            setFrameIndex((prev) => (prev + 1) % frameUrls.length);
        }, FRAME_INTERVAL_MS);
        return () => window.clearInterval(id);
    }, [reducedMotion, frameUrls.length]);

    const visibleFrame = reducedMotion ? 0 : frameIndex % frameUrls.length;

    return (
        <div
            className={`dancing-pilly-stage${useThemePack ? ` is-pack-${packId}` : ""} ${className}`.trim()}
            style={{ "--pilly-dance-size": `${size}px` }}
            data-testid="dancing-pilly-sprite"
            data-pilly-pack={useThemePack ? packId : "default"}
        >
            {showNotes && (
                <>
                    <span className="dancing-pilly-note dancing-pilly-note-1" aria-hidden="true">{noteSymbols[0]}</span>
                    <span className="dancing-pilly-note dancing-pilly-note-2" aria-hidden="true">{noteSymbols[1]}</span>
                    <span className="dancing-pilly-note dancing-pilly-note-3" aria-hidden="true">{noteSymbols[2]}</span>
                </>
            )}

            <div className="dancing-pilly-box stage-loading-sprite-box" data-active-frame={visibleFrame + 1}>
                {frameUrls.map((src, idx) => {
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
                            onError={() => {
                                if (useThemePack && packId) {
                                    setFailedPack(packId);
                                }
                            }}
                            className={`dancing-pilly-frame stage-loading-frame ${isActive ? "is-active" : ""}`}
                        />
                    );
                })}
            </div>

            {showShadow && <div className="dancing-pilly-shadow stage-loading-shadow" aria-hidden="true" />}
        </div>
    );
}
