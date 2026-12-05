import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import TallManText from "../TallManText/TallManText.jsx";
import QuestionInfoModal from "../QuestionCard/QuestionInfoModal.jsx";
import "./FeedbackDrawer.css";

function formatCompactTip(rawText) {
    const clean = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length <= 130) return clean;
    const firstSentence = clean.match(/^[^.!?]+[.!?]/);
    if (firstSentence && firstSentence[0].length <= 130) {
        return firstSentence[0].trim();
    }
    return clean;
}

function FeedbackDrawer({ evaluation, question, onContinue }) {
    const [showInfoModal, setShowInfoModal] = useState(false);

    if (!evaluation) return null;

    const { isCorrect, correctAnswer, explanation } = evaluation;
    const compactRiskSummary = formatCompactTip(evaluation.riskSummary);
    const showFallbackExplanation = Boolean(!compactRiskSummary && explanation);
    const hasSourceInfo = Boolean(
        question && (
            question.sourceUrl ||
            question.sourceCitation ||
            question.source ||
            question.lasaId
        )
    );

    return (
        <aside
            className={`feedback-drawer ${isCorrect ? "feedback-correct" : "feedback-incorrect"}`}
            role="status"
            aria-live="polite"
        >
            <div className="feedback-drawer-container">
                <div className="feedback-message-block">
                    <div className="feedback-text-content">
                        <div className="feedback-header-row">
                            <span className="feedback-icon-wrapper" aria-hidden="true">
                                {isCorrect ? (
                                    <AppIcon name="check-seal" size={22} className="feedback-icon-correct" />
                                ) : (
                                    <AppIcon name="alert-seal" size={24} className="feedback-icon-incorrect" />
                                )}
                            </span>
                            <h3 className="feedback-heading heading-md">
                                {isCorrect ? "Excellent!" : "Correct Solution:"}
                            </h3>
                            {isCorrect && evaluation.tallManName && (
                                <span className="feedback-solution feedback-solution-inline">
                                    <TallManText name={evaluation.tallManName} />
                                </span>
                            )}
                            {!isCorrect && (
                                <span className="feedback-solution feedback-solution-inline">
                                    <TallManText name={correctAnswer} />
                                </span>
                            )}
                        </div>

                        {showFallbackExplanation && (
                            <p className="feedback-explanation body-text-sm">
                                {explanation}
                            </p>
                        )}

                        {compactRiskSummary && (
                            <div className="feedback-insight-box" role="note">
                                <span className="feedback-insight-title">
                                    <span className="feedback-insight-icon" aria-hidden="true"><AppIcon name="insight" size={16} tone="gold" /></span>
                                    <span>{isCorrect ? "Did you know?" : "Why does this matter?"}</span>
                                </span>
                                <p className="feedback-insight-text">
                                    {compactRiskSummary}
                                </p>
                            </div>
                        )}

                        {hasSourceInfo && (
                            <div className="feedback-citation-row">
                                <button
                                    type="button"
                                    onClick={() => { playNavTapSound(); setShowInfoModal(true); }}
                                    className="feedback-citation-btn"
                                    aria-label="View official citation and source verification"
                                >
                                    <AppIcon name="citation" size={14} className="feedback-citation-icon" />
                                    <span>Official Reference & Citation</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="feedback-action-block">
                    <button
                        type="button"
                        onClick={onContinue}
                        className={`duo-button ${isCorrect ? "duo-button-primary" : "feedback-continue-btn-danger"}`}
                        autoFocus
                    >
                        <span>CONTINUE</span>
                        <ArrowRight size={20} />
                    </button>
                </div>
            </div>

            {showInfoModal && (
                <QuestionInfoModal
                    question={question}
                    onClose={() => setShowInfoModal(false)}
                />
            )}
        </aside>
    );
}

export default FeedbackDrawer;
