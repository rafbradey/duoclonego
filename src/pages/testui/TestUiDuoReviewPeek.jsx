import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";
import { RotateCcw, X } from "lucide-react";
import { PILLY_PORTRAITS } from "../../config/pillyAssets.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";

/**
 * Full-Screen Duolingo-Inspired Mistake Review Interstitial (Screenshot 3).
 * Vast calm dark canvas with Pilly peeking cleanly above the bottom divider line
 * beside a crisp rounded speech bubble before replaying missed LASA exercises.
 */
export default function TestUiDuoReviewPeek() {
    const navigate = useNavigate();
    const { user } = useOutletContext() || {};
    const [peekKey, setPeekKey] = useState(0);

    const missedCount = Array.isArray(user?.mistakes_queue) ? user.mistakes_queue.length : 0;
    const hearts = user?.hearts ?? 5;
    const promptText = missedCount > 0
        ? `Let's review the ${missedCount} LASA ${missedCount === 1 ? "pair" : "pairs"} you missed!`
        : "Let's review the exercises you missed!";

    return (
        <div className="duo-immersive-screen" data-testid="duo-review-peek-screen">
            <header className="duo-review-top-bar">
                <Link to="/testUI/practice" className="duo-review-close" aria-label="Exit review" onClick={() => playNavTapSound()}>
                    <X size={24} aria-hidden="true" />
                </Link>
                <div className="duo-review-progress" role="progressbar" aria-label="Lesson progress" aria-valuenow={84} aria-valuemin={0} aria-valuemax={100}>
                    <span />
                </div>
                <span className="duo-review-hearts" aria-label={`${hearts} hearts remaining`}>
                    <AppIcon name="heart" size={22} />
                    <span>{hearts}</span>
                </span>
            </header>

            <main className="duo-peek-stage">
                <div key={peekKey} className="duo-peek-group">
                    <div className="duo-peek-mascot-crop">
                        <img
                            src={PILLY_PORTRAITS.neutral}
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
                <footer className="duo-immersive-footer">
                    <button
                        type="button"
                        className="duo-button duo-button-secondary"
                        onClick={() => {
                            playNavTapSound();
                            setPeekKey((k) => k + 1);
                        }}
                    >
                        <RotateCcw size={15} aria-hidden="true" />
                        <span>Replay Peek</span>
                    </button>

                    <button
                        type="button"
                        className="duo-button duo-button-primary"
                        onClick={() => {
                            playNavTapSound();
                            navigate("/lesson/practice?mode=smart");
                        }}
                    >
                        <span>Continue</span>
                    </button>
                </footer>
            </div>
        </div>
    );
}
