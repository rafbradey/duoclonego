import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import TallManText from "../TallManText/TallManText.jsx";
import QuestionInfoModal from "../QuestionCard/QuestionInfoModal.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { getDistinguishingSegments, lookupLasaDrugMeta } from "../../utils/orthographicDiff.js";
import "./FeedbackDrawer.css";

function renderDiffLockWord(word, peerWord, tone) {
    const segments = getDistinguishingSegments(word, peerWord);
    return (
        <span className="diff-lock-word">
            {segments.map((seg, idx) =>
                seg.isDiff ? (
                    <strong key={idx} className={`diff-lock-bracket is-${tone}`}>
                        {seg.text}
                    </strong>
                ) : (
                    <span key={idx} className="diff-lock-shared">
                        {seg.text}
                    </span>
                )
            )}
        </span>
    );
}

function formatCompactTip(rawText) {
    const clean = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length <= 130) return clean;
    const firstSentence = clean.match(/^[^.!?]+[.!?]/);
    if (firstSentence && firstSentence[0].length <= 130) {
        return firstSentence[0].trim();
    }
    return clean;
}

function renderCaseMismatchWord(word, compareWord, tone) {
    const chars = Array.from(String(word || ""));
    const peerChars = Array.from(String(compareWord || ""));
    return (
        <span className="diff-lock-word">
            {chars.map((char, idx) => {
                const isDiff = peerChars[idx] !== undefined && peerChars[idx] !== char;
                return isDiff ? (
                    <strong key={idx} className={`diff-lock-bracket is-${tone}`}>
                        {char}
                    </strong>
                ) : (
                    <span key={idx} className="diff-lock-shared">
                        {char}
                    </span>
                );
            })}
        </span>
    );
}

function FeedbackDrawer({ evaluation, question, onContinue, isFinalQuestion = false }) {
    const [showInfoModal, setShowInfoModal] = useState(false);

    if (!evaluation) return null;

    const { isCorrect, correctAnswer, selectedAnswer, explanation } = evaluation;
    const compactRiskSummary = formatCompactTip(evaluation.riskSummary);
    const showFallbackExplanation = Boolean(!compactRiskSummary && explanation);
    const cleanSelected = typeof selectedAnswer === "string" ? selectedAnswer.trim() : "";
    const cleanCorrect = typeof correctAnswer === "string" ? correctAnswer.trim() : "";
    const isJsonAnswer = cleanSelected.startsWith("{") || cleanSelected.startsWith("[");
    const isCaseMismatch = Boolean(
        !isCorrect && (
            evaluation.isCaseMismatch ||
            (cleanSelected && cleanCorrect && !isJsonAnswer && cleanSelected.toLowerCase() === cleanCorrect.toLowerCase() && cleanSelected !== cleanCorrect)
        )
    );
    const showDiffLock = Boolean(
        !isCorrect
        && cleanSelected
        && cleanCorrect
        && !isJsonAnswer
        && cleanSelected.toLowerCase() !== cleanCorrect.toLowerCase()
    );
    const selectedMeta = showDiffLock ? lookupLasaDrugMeta(cleanSelected) : null;
    const correctMeta = showDiffLock ? lookupLasaDrugMeta(cleanCorrect) : null;
    const wrongDisplay = selectedMeta?.tallManName || cleanSelected;
    const correctDisplay = correctMeta?.tallManName || cleanCorrect;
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

                        {isCaseMismatch && (
                            <div className="feedback-case-mismatch-box" data-testid="tallman-case-mismatch-hint" role="note">
                                <p className="feedback-case-mismatch-text">
                                    {evaluation.feedbackNote || "Right spelling, wrong Tall Man capitalization — capitalize the distinguishing letters!"}
                                </p>
                                <div className="feedback-diff-lock feedback-case-diff" aria-label="Exact capitalization comparison">
                                    <div className="diff-lock-col is-wrong">
                                        <span className="diff-lock-tag">Your typing</span>
                                        {renderCaseMismatchWord(cleanSelected, cleanCorrect, "wrong")}
                                    </div>
                                    <span className="diff-lock-vs" aria-hidden="true">↔</span>
                                    <div className="diff-lock-col is-correct">
                                        <span className="diff-lock-tag">Required Tall Man</span>
                                        {renderCaseMismatchWord(cleanCorrect, cleanSelected, "correct")}
                                    </div>
                                </div>
                            </div>
                        )}

                        {showDiffLock && (
                            <div className="feedback-diff-lock" data-testid="diff-lock-comparison" aria-label="Side-by-side medication comparison">
                                <div className="diff-lock-col is-wrong">
                                    <span className="diff-lock-tag">Your pick</span>
                                    {renderDiffLockWord(wrongDisplay, correctDisplay, "wrong")}
                                    {selectedMeta?.classOrIndication && (
                                        <span className="diff-lock-use-row">
                                            <span className="diff-lock-use">{selectedMeta.classOrIndication}</span>
                                            <TermInfoBadge term={selectedMeta.classOrIndication} />
                                        </span>
                                    )}
                                </div>
                                <span className="diff-lock-vs" aria-hidden="true">↔</span>
                                <div className="diff-lock-col is-correct">
                                    <span className="diff-lock-tag">Correct drug</span>
                                    {renderDiffLockWord(correctDisplay, wrongDisplay, "correct")}
                                    {correctMeta?.classOrIndication && (
                                        <span className="diff-lock-use-row">
                                            <span className="diff-lock-use">{correctMeta.classOrIndication}</span>
                                            <TermInfoBadge term={correctMeta.classOrIndication} />
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {showFallbackExplanation && (
                            <p className="feedback-explanation body-text-sm">
                                {explanation}
                                <TermInfoBadge text={explanation} maxTerms={2} />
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
                                    <TermInfoBadge
                                        text={compactRiskSummary}
                                        maxTerms={3}
                                        label="Explain medical terms in this note in plain English"
                                    />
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
                        <span>{isFinalQuestion ? "SEE RESULTS" : "CONTINUE"}</span>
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
