import { useEffect, useRef, useState } from "react";

import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import "./TallManQuestion.css";

/**
 * TallManQuestion presents a constructed-response task where the learner
 * produces the required Tall Man capitalization rather than guessing among
 * multiple choice options.
 *
 * Supports two pedagogical modes:
 * 1. Guided Mode: Scaffolding with prefix/suffix framing and live reconstruction preview.
 * 2. Unit Mastery Mode: Independent retrieval requiring the complete drug name with
 *    exact case-sensitive Tall Man lettering, without any scaffolds or hints.
 *
 * @param {Object} props
 * @param {Object} props.question - Question object
 * @param {string} [props.selectedAnswer=""] - Currently entered value
 * @param {Function} props.onSelect - Callback invoked when the user updates the input
 * @param {Function} [props.onSubmit] - Callback to submit when Enter is pressed
 * @param {boolean} [props.isSubmitted=false] - Whether the question is in submitted/review state
 */
function TallManQuestion({
    question,
    selectedAnswer = "",
    onSelect,
    onSubmit,
    isSubmitted = false,
    compact = false
}) {
    const inputRef = useRef(null);
    const [capsLockOn, setCapsLockOn] = useState(false);

    const isMastery = Boolean(
        question.isFinalTask ||
        question.activityRole === "unit_mastery" ||
        question.scaffold === false
    );

    const targetTallMan = question.tallManName || question.relatedDrug || "";
    const rawStandard = question.standardName || "";
    const standardName = (targetTallMan && rawStandard.toLowerCase() !== targetTallMan.toLowerCase())
        ? targetTallMan.toLowerCase()
        : (rawStandard || targetTallMan.toLowerCase());
    const prefix = question.prefix || "";
    const suffix = question.suffix || "";
    const expectedSegment = question.expectedSegment || "";
    const currentValue = selectedAnswer || "";
    const hasUpper = /[A-Z]/.test(currentValue);
    const hasTyped = currentValue.trim().length > 0;

    // Auto-focus input on question load
    useEffect(() => {
        if (!isSubmitted && inputRef.current) {
            inputRef.current.focus();
        }
    }, [question.id, isSubmitted]);

    const handleInputChange = (e) => {
        if (isSubmitted) return;
        const raw = e.target.value;
        // Guided inline blank isolates the uppercase Tall Man segment: store uppercase
        // directly in React state so visual display and submitted value always match.
        onSelect(isMastery ? raw : raw.toUpperCase());
    };

    const updateCapsLock = (e) => {
        if (typeof e.getModifierState === "function") setCapsLockOn(e.getModifierState("CapsLock"));
    };

    const handleKeyDown = (e) => {
        updateCapsLock(e);
        if (e.key === "Enter" && !isSubmitted && currentValue.trim() && onSubmit) {
            e.preventDefault();
            onSubmit();
        }
    };

    // Calculate live reconstructed name for guided practice mode only
    const liveSegment = currentValue.trim().toUpperCase();
    const liveReconstructed = liveSegment
        ? `${prefix}${liveSegment}${suffix}`
        : `${prefix}${expectedSegment ? "____" : ""}${suffix}`;

    return (
        <div className={`tm-question-container ${isMastery ? "tm-mastery-mode" : "tm-guided-mode"} ${compact ? "tm-compact" : ""}`}>
            {/* Single Concise Directive */}
            <h2 className="tm-prompt">
                {isMastery
                    ? "Type the Tall Man medication name:"
                    : "Type the distinguishing Tall Man letters:"}
                <TermInfoBadge term="Tall Man Lettering" label="Explain Tall Man Lettering in plain English" />
            </h2>

            {/* Target Medication Card */}
            <div className={`tm-focal-card ${isMastery ? "tm-focal-mastery" : "tm-focal-guided"}`}>
            <div className="tm-target-card">
                <span aria-hidden="true" />
                <div className="tm-target-meta">
                    <span className="tm-target-label">GENERIC / BRAND NAME</span>
                    <span className="tm-target-name">{standardName}</span>
                </div>
                <AudioPronounceButton
                    drug={question.canonicalDrugId || standardName || question.relatedDrug}
                    size={19}
                />
            </div>

            {/* Input Section */}
            {isMastery ? (
                /* Unit Mastery Input: Full drug name, no hints */
                <div className="tm-input-section tm-mastery-input-section">
                    <div className="tm-input-wrapper">
                        <input
                            id="tm-mastery-input"
                            ref={inputRef}
                            type="text"
                            value={currentValue}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            onKeyUp={updateCapsLock}
                            disabled={isSubmitted}
                            placeholder="Type Tall Man capitalization…"
                            aria-label="Complete medication name with Tall Man capitalization"
                            className="tm-full-input"
                            autoComplete="off"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                        />
                    </div>
                    <div className="tm-live-bar">
                        <div className="tm-live-cue">
                            {hasTyped ? <span className="tm-live-preview" aria-live="polite">{Array.from(currentValue, (char, index) => /[A-Z]/.test(char) ? <strong key={index} className="tm-live-upper">{char}</strong> : <span key={index}>{char}</span>)}</span> : <span className="tm-hint-note">Lowercase or Tall Man capitals both accepted</span>}
                        </div>
                        <span className={`tm-caps-badge ${capsLockOn || hasUpper ? "is-active" : ""}`}>{capsLockOn ? "CAPS ON" : "SHIFT / CAPS"}</span>
                    </div>
                </div>
            ) : (
                /* Guided Practice: Affix frames + Live preview */
                <div className="tm-input-section tm-guided-input-section">
                    <div className="tm-guided-frame" onClick={() => inputRef.current?.focus()}>
                        {prefix && <span className="tm-affix tm-prefix">{prefix}</span>}
                        <div className="tm-guided-input-wrapper">
                            <input
                                ref={inputRef}
                                type="text"
                                value={currentValue}
                                onChange={handleInputChange}
                                onKeyDown={handleKeyDown}
                                disabled={isSubmitted}
                                placeholder="____"
                                aria-label="Tall Man capitalized letters"
                                className="tm-segment-input"
                                style={{ "--tm-seg-len": Math.max(4, expectedSegment.length || 5) }}
                                autoComplete="off"
                                autoCapitalize="characters"
                                autoCorrect="off"
                                spellCheck={false}
                            />
                        </div>
                        {suffix && <span className="tm-affix tm-suffix">{suffix}</span>}
                    </div>

                    <div className="tm-preview-deck">
                        <span className="tm-preview-label">Preview:</span>
                        <div className="tm-preview-value">
                            {liveSegment ? (
                                <TallManText name={liveReconstructed} />
                            ) : (
                                <span className="tm-preview-placeholder">{liveReconstructed}</span>
                            )}
                        </div>
                    </div>
                </div>
            )}
            </div>
        </div>
    );
}

export default TallManQuestion;
