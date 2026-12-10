import { X } from "lucide-react";
import { getPillyAsset } from "../../config/pillyAssets.js";
import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "../../styles/hubWorkspace.css";

/**
 * Calm full-screen Mistake-Review Interstitial shown inside LessonSession right before
 * replaying missed exercises at the end of a lesson.
 */
export default function MistakeReviewPeek({
    missedCount = 1,
    progressPct = 80,
    hearts = 5,
    showHearts = true,
    costumeId = null,
    onContinue,
    onExit
}) {
    const safeMissed = Math.max(1, Number(missedCount) || 1);
    const promptText = safeMissed === 1
        ? "Let's review the exercise you missed!"
        : `Let's review the ${safeMissed} exercises you missed!`;

    return (
        <div
            className="duo-immersive-screen"
            data-testid="mistake-review-peek"
            role="region"
            aria-label="Mistake review transition"
        >
            <header className="duo-review-top-bar">
                <button
                    type="button"
                    className="duo-review-close"
                    aria-label="Exit lesson"
                    onClick={() => {
                        playNavTapSound();
                        onExit?.();
                    }}
                >
                    <X size={24} aria-hidden="true" />
                </button>
                <div
                    className="duo-review-progress"
                    role="progressbar"
                    aria-label="Lesson progress"
                    aria-valuenow={Math.round(progressPct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <span style={{ width: `${Math.min(100, Math.max(10, progressPct))}%` }} />
                </div>
                {showHearts && (
                    <span className="duo-review-hearts" aria-label={`${hearts} hearts remaining`}>
                        <AppIcon name="heart" size={22} />
                        <span>{hearts}</span>
                    </span>
                )}
            </header>

            <main className="duo-peek-stage">
                <div className="duo-peek-group">
                    <div className="duo-peek-mascot-crop">
                        <img
                            src={getPillyAsset("default", costumeId)}
                            alt="Pilly peeks up to encourage you"
                            className="duo-peek-pilly-img is-rising"
                        />
                    </div>
                    <div className="duo-speech-bubble is-rising" role="status">
                        {promptText}
                    </div>
                </div>
            </main>

            <div className="duo-immersive-footer-wrap">
                <footer className="duo-immersive-footer is-single-action">
                    <button
                        type="button"
                        data-testid="mistake-review-continue-btn"
                        className="duo-button duo-button-primary"
                        onClick={() => {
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
