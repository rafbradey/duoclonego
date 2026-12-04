import AppIcon from "../icons/AppIcon.jsx";
import { useCallback } from "react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { useEffect } from "react";
import { X, ExternalLink } from "lucide-react";
import "./QuestionInfoModal.css";

function QuestionInfoModal({ question, onClose: closeModal }) {
    const onClose = useCallback(() => { playNavTapSound(); closeModal?.(); }, [closeModal]);
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
                e.preventDefault();
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    if (!question) return null;

    const pairTitle = question.pairDisplay || question.relatedDrug || "Medication Information";
    const sourceName = question.source || "FDA Name Differentiation Project & ISMP Tall Man List";
    const citation = question.sourceCitation || "ISMP List of Confused Drug Names";
    const sourceUrl = question.sourceUrl || "https://www.ismp.org/recommendations/tall-man-letters-list";
    const riskSummary = question.riskSummary || question.feedbackFact || "";

    return (
        <div className="info-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="info-modal-title">
            <div className="info-modal-card duo-card" onClick={(e) => e.stopPropagation()}>
                <header className="info-modal-header">
                    <div className="info-modal-header-icon">
                        <AppIcon name="citation" size={18} className="info-icon-shield" />
                    </div>
                    <div className="info-modal-header-text">
                        <h2 id="info-modal-title" className="heading-md info-modal-title">
                            Source Verification
                        </h2>
                        <span className="info-modal-subtitle">Verified Clinical Source</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="info-modal-close-btn"
                        aria-label="Close information dialog"
                    >
                        <X size={20} />
                    </button>
                </header>

                <div className="info-modal-body">
                    {/* LASA Medication / Pair Card */}
                    <div className="info-section-card">
                        <span className="info-section-label">LASA Medication / Pair</span>
                        <div className="info-pair-badge">
                            {pairTitle}
                        </div>
                    </div>

                    {/* Authoritative Source Card */}
                    <div className="info-section-card">
                        <span className="info-section-label">Authoritative Source</span>
                        <div className="info-source-value">
                            <AppIcon name="guidebook" size={17} className="info-inline-icon" />
                            <span className="info-source-name">{sourceName}</span>
                        </div>
                    </div>

                    {/* Citation / Reference Card */}
                    <div className="info-section-card">
                        <span className="info-section-label">Citation / Reference</span>
                        <div className="info-citation-text">
                            {citation}
                        </div>
                    </div>

                    {/* Patient Safety Takeaway Card */}
                    {riskSummary && (
                        <div className="info-section-card info-risk-card">
                            <div className="info-risk-header">
                                <AppIcon name="alert-seal" size={17} className="info-risk-icon" />
                                <span className="info-risk-label">Patient Safety Takeaway</span>
                            </div>
                            <p className="info-risk-text">
                                {riskSummary}
                            </p>
                        </div>
                    )}
                </div>

                <footer className="info-modal-footer">
                    {sourceUrl && (
                        <a
                            href={sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="duo-button duo-button-secondary info-verify-link"
                        >
                            <span>Verify Official Source</span>
                            <ExternalLink size={15} />
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="duo-button duo-button-primary info-done-btn"
                    >
                        GOT IT
                    </button>
                </footer>
            </div>
        </div>
    );
}

export default QuestionInfoModal;
