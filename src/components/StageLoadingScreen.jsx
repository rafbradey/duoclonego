import { useMemo } from "react";
import DancingPillySprite from "./DancingPillySprite/DancingPillySprite.jsx";
import ThemeAmbientLayer from "./ThemeAmbientLayer/ThemeAmbientLayer.jsx";
import { getThemeLoadingSceneUrl } from "../config/themeMediaConfig.js";
import useActiveDocumentTheme from "../hooks/useActiveDocumentTheme.js";
import "./StageLoadingScreen.css";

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

/**
 * Duolingo-style Pre-Lesson Loading Screen featuring a 4-frame dancing Pilly
 * animation while stage audio or initial assets preload.
 */
function StageLoadingScreen({
    progress = 0,
    statusLabel = "Loading...",
    stageTitle = "",
    tipSeed = "",
    themeId = null,
    ariaLabel = "Preparing lesson stage"
}) {
    const activeThemeId = useActiveDocumentTheme(themeId);
    const loadingSceneUrl = getThemeLoadingSceneUrl(activeThemeId);
    const clampedProgress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    const tipText = useMemo(() => pickDeterministicTip(tipSeed || stageTitle), [tipSeed, stageTitle]);

    return (
        <section
            className={`stage-loading-screen${loadingSceneUrl ? " has-theme-scene" : ""}`}
            data-testid="stage-loading-screen"
            data-loading-theme={activeThemeId}
            aria-label={ariaLabel}
        >
            {loadingSceneUrl && (
                <div className="stage-loading-scene-layer" aria-hidden="true">
                    <img
                        src={loadingSceneUrl}
                        alt=""
                        className="stage-loading-scene-img"
                        decoding="async"
                    />
                    <div className="stage-loading-scene-scrim" />
                </div>
            )}
            <ThemeAmbientLayer themeId={activeThemeId} variant="loading" />

            <div className="stage-loading-inner">
                <DancingPillySprite
                    size={176}
                    themeId={activeThemeId}
                    alt="Pilly dancing while stage loads"
                    className="stage-loading-mascot-stage"
                />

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
