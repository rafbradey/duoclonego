import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eye } from "lucide-react";
import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./PracticeContrastCard.css";

const AUTO_ADVANCE_SECONDS = 3;

/**
 * Lightweight, spoiler-free side-by-side Tall Man contrast preview shown
 * before a Practice question ONLY when the learner opts into Pair Preview.
 * Supports instant tap-to-continue or a calm 3-second auto-advance that
 * pauses automatically if the learner replays medication pronunciation audio.
 */
export default function PracticeContrastCard({
    card,
    questionNumber = 1,
    totalQuestions = 5,
    onContinue
}) {
    const [secondsLeft, setSecondsLeft] = useState(AUTO_ADVANCE_SECONDS);
    const [pausedForAudio, setPausedForAudio] = useState(false);
    const continuedRef = useRef(false);
    const onContinueRef = useRef(onContinue);

    useEffect(() => {
        onContinueRef.current = onContinue;
    }, [onContinue]);

    const triggerContinue = () => {
        if (continuedRef.current) return;
        continuedRef.current = true;
        onContinueRef.current?.();
    };

    useEffect(() => {
        if (pausedForAudio) return undefined;
        const timerId = window.setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    window.clearInterval(timerId);
                    if (!continuedRef.current) {
                        continuedRef.current = true;
                        window.setTimeout(() => onContinueRef.current?.(), 0);
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => window.clearInterval(timerId);
    }, [pausedForAudio]);

    if (!card?.drugA || !card?.drugB) return null;

    const handleAudioStart = () => {
        setPausedForAudio(true);
    };

    return (
        <section
            className="practice-contrast-card duo-card"
            data-testid="practice-contrast-card"
            aria-labelledby="practice-contrast-title"
        >
            <div className="practice-contrast-head">
                <span className="practice-contrast-eyebrow">
                    <Eye size={14} aria-hidden="true" />
                    <span>Pair Preview · Question {questionNumber} of {totalQuestions}</span>
                </span>
                <span className="practice-contrast-timer-pill" role="status" aria-live="polite">
                    {pausedForAudio ? "Tap Continue when ready" : `Auto-continuing in ${secondsLeft}s`}
                </span>
            </div>

            <div className="practice-contrast-intro">
                <h2 id="practice-contrast-title" className="practice-contrast-title">
                    Compare the Tall Man Spelling
                </h2>
                <p className="practice-contrast-sub">
                    Notice the highlighted capital letters that distinguish these two confusable names.
                </p>
            </div>

            <div className="practice-contrast-pair" role="group" aria-label="Side-by-side medication pair">
                <div className="practice-contrast-drug" data-testid="practice-contrast-drug-a">
                    <div className="practice-contrast-drug-top">
                        <span className="practice-contrast-side-label">Medication A</span>
                        <AudioPronounceButton
                            canonicalId={card.drugA.canonicalAudioId}
                            drug={card.drugA.tallManName}
                            size={17}
                            onPlayStart={handleAudioStart}
                        />
                    </div>
                    <div className="practice-contrast-name">
                        <TallManText name={card.drugA.tallManName} />
                    </div>
                    {card.drugA.classOrIndication && (
                        <p className="practice-contrast-class">{card.drugA.classOrIndication}</p>
                    )}
                </div>

                <span className="practice-contrast-vs" aria-hidden="true">↔</span>

                <div className="practice-contrast-drug" data-testid="practice-contrast-drug-b">
                    <div className="practice-contrast-drug-top">
                        <span className="practice-contrast-side-label">Medication B</span>
                        <AudioPronounceButton
                            canonicalId={card.drugB.canonicalAudioId}
                            drug={card.drugB.tallManName}
                            size={17}
                            onPlayStart={handleAudioStart}
                        />
                    </div>
                    <div className="practice-contrast-name">
                        <TallManText name={card.drugB.tallManName} />
                    </div>
                    {card.drugB.classOrIndication && (
                        <p className="practice-contrast-class">{card.drugB.classOrIndication}</p>
                    )}
                </div>
            </div>

            <div className="practice-contrast-footer">
                <button
                    type="button"
                    autoFocus
                    data-testid="practice-contrast-continue-btn"
                    className="duo-button duo-button-primary practice-contrast-continue-btn"
                    onClick={() => {
                        playNavTapSound();
                        triggerContinue();
                    }}
                >
                    <span>Continue to Question</span>
                    <ArrowRight size={17} aria-hidden="true" />
                </button>
            </div>
        </section>
    );
}
