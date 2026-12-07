import AppIcon from "../icons/AppIcon.jsx";
import { playDialogueBlipSound, playNavTapSound } from "../../utils/uiSfx.js";
import NpcPortraitArt from "./NpcPortraitArt.jsx";
import useEquippedPillyCostume from "../../hooks/useEquippedPillyCostume.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { createPortal } from "react-dom";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { advancePillyDialogue } from "../../services/pillyService.js";
import "../PillyDialogue/PillyDialogueBox.css";
import "./VNDialogueBox.css";
import DialogueLogDrawer from "./DialogueLogDrawer.jsx";

// Normalize only spoken beats; prior choice entries retain their verification metadata.
// eslint-disable-next-line react-refresh/only-export-components -- Shared pure transcript API required by scene hosts.
export function buildDialogueTranscript(priorEntries = [], currentLines = [], currentLineIndex = 0, { stageLabel = "", activeLineIndex = null } = {}) {
    const count = Math.min(currentLines.length, Math.max(0, currentLineIndex + 1));
    const normalized = currentLines.slice(0, count).map((line, index) => {
        const speakerName = line.speakerName || "Pilly";
        const expression = line.expression || "default";
        return {
            speakerName,
            speakerRole: line.speakerRole || (speakerName === "Pilly" ? "Zone Guide" : ""),
            portraitSrc: Object.hasOwn(line, "portraitSrc") ? line.portraitSrc : speakerName === "Pilly" ? getPillyAsset(expression) : null,
            expression,
            accentColor: line.accentColor,
            text: line.text || "",
            kind: "dialogue",
            stageLabel: line.stageLabel || stageLabel || "",
            isCurrent: activeLineIndex !== null && index === activeLineIndex
        };
    });
    const clearedPrior = priorEntries.map((entry) => entry.isCurrent ? { ...entry, isCurrent: false } : entry);
    return [...clearedPrior, ...normalized].filter((entry, index, entries) => {
        const previous = entries[index - 1];
        return !previous || entry.speakerName !== previous.speakerName || entry.text !== previous.text || entry.kind !== previous.kind;
    });
}

export default function VNDialogueBox({
    lines = [],
    badgeText = "",
    actionPrompt = "",
    hideContinueButton = false,
    allowSkip = false,
    allowBack = false,
    allowMinimize = false,
    logTitle = "Dialogue Log",
    stageLabel = "",
    position = "bottom",
    onComplete,
    onSkip,
    onLineChange,
    style,
    sceneMode = false,
    topSlot = null,
    choices = [],
    onSelectChoice,
    footerSlot = null,
    onClose,
    transcript = null,
    showLogButton = true,
    stageCast = null,
    sceneClassName = "",
    headerActionSlot = null,
    embedDecisionInBox = false,
    decisionBodySlot = null,
    bareTopSlot = false
}) {
    const costumeId = useEquippedPillyCostume();
    const [isLogOpen, setIsLogOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const logButtonRef = useRef(null);
    const [state, setState] = useState({ lineIndex: 0, revealed: 0 });
    const [maxReachedIndex, setMaxReachedIndex] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(() => typeof window === "undefined" || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
    const completedRef = useRef(false);
    const cardRef = useRef(null);
    const currentLine = lines[state.lineIndex] || { text: "", expression: "default" };
    const expression = currentLine.expression || "default";
    const speakerName = currentLine.speakerName || "Pilly";
    const speakerRole = currentLine.speakerRole || (speakerName === "Pilly" ? "Zone Guide" : "");
    const portrait = Object.hasOwn(currentLine, "portraitSrc") ? currentLine.portraitSrc : (speakerName === "Pilly" ? getPillyAsset(expression, costumeId) : null);
    const pillyExpression = [...lines.slice(0, state.lineIndex + 1)].reverse().find((line) => (line.speakerName || "Pilly") === "Pilly")?.expression || "guide";
    const speakerSide = stageCast && speakerName !== (stageCast.left?.speakerName || stageCast.left?.name || "Pilly") ? "right" : "left";
    const fullText = currentLine.text || "";
    const revealed = reducedMotion ? fullText.length : state.revealed;
    const isTyping = revealed < fullText.length;
    const highestSpokenIndex = Math.max(maxReachedIndex, state.lineIndex);
    const transcriptEntries = buildDialogueTranscript(
        transcript || [],
        lines.map((line) => (line.speakerName || "Pilly") === "Pilly" && !Object.hasOwn(line, "portraitSrc")
            ? { ...line, portraitSrc: getPillyAsset(line.expression, costumeId) } : line),
        highestSpokenIndex,
        { stageLabel, activeLineIndex: state.lineIndex }
    );
    const closeLog = useCallback(() => { playNavTapSound(); setIsLogOpen(false); logButtonRef.current?.focus({ preventScroll: true }); }, []);
    const canMinimize = Boolean(allowMinimize || sceneMode);
    const showBackButton = Boolean((allowBack || sceneMode) && !hideContinueButton && lines.length > 1);

    useEffect(() => {
        onLineChange?.(state.lineIndex, highestSpokenIndex);
    }, [state.lineIndex, highestSpokenIndex, onLineChange]);

    useEffect(() => {
        const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        const handlePreference = (event) => setReducedMotion(event.matches);
        preference?.addEventListener("change", handlePreference);
        return () => preference?.removeEventListener("change", handlePreference);
    }, []);

    useEffect(() => {
        if (isLogOpen || reducedMotion || state.revealed >= fullText.length) return;
        const timer = setInterval(() => setState((previous) => ({ ...previous, revealed: Math.min(fullText.length, previous.revealed + 1) })), 22);
        return () => clearInterval(timer);
    }, [fullText, state.lineIndex, state.revealed, reducedMotion, isLogOpen]);

    useEffect(() => {
        const revealedNonSpace = fullText.slice(0, state.revealed).replace(/\s/g, "").length;
        if (!reducedMotion && !isLogOpen && state.revealed > 0 && state.revealed < fullText.length && revealedNonSpace % 3 === 0 && /\S/.test(fullText[state.revealed - 1])) playDialogueBlipSound({ side: speakerSide, kind: "type" });
    }, [reducedMotion, isLogOpen, state.revealed, fullText, speakerSide]);
    const advance = () => {
        if (isLogOpen || completedRef.current) return;
        if (isMinimized) {
            playNavTapSound();
            setIsMinimized(false);
            return;
        }
        playDialogueBlipSound({ side: speakerSide, kind: "advance" });
        const next = advancePillyDialogue(state, lines, { hideContinueButton, reducedMotion });
        if (next.complete) {
            completedRef.current = true;
            onComplete?.(highestSpokenIndex);
        } else {
            setIsMinimized(false);
            setState(next.state);
            setMaxReachedIndex((prev) => Math.max(prev, next.state.lineIndex));
        }
    };
    const goBack = () => {
        if (isLogOpen || state.lineIndex <= 0) return;
        playNavTapSound();
        completedRef.current = false;
        setIsMinimized(false);
        const prevIndex = state.lineIndex - 1;
        const prevText = lines[prevIndex]?.text || "";
        setState({ lineIndex: prevIndex, revealed: prevText.length });
    };
    const skip = () => {
        if (isLogOpen || !allowSkip || completedRef.current) return;
        playNavTapSound();
        completedRef.current = true;
        setIsMinimized(false);
        (onSkip || onComplete)?.(highestSpokenIndex);
    };
    const toggleMinimized = () => {
        playNavTapSound();
        setIsMinimized((prev) => !prev);
    };
    useEffect(() => {
        const handleKey = (event) => {
            if (event.defaultPrevented || isLogOpen) return;
            if (event.key === "Escape" && sceneMode && onClose) { event.preventDefault(); playNavTapSound(); onClose(); return; }
            if (event.key === "Tab" && sceneMode) {
                const nodes = [...cardRef.current?.closest("[data-vn-scene]")?.querySelectorAll('button:not(:disabled), a[href], input, textarea, select, [tabindex="0"]') || []];
                const index = nodes.indexOf(document.activeElement);
                event.preventDefault();
                nodes[index < 0 ? (event.shiftKey ? nodes.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + nodes.length) % nodes.length]?.focus();
                return;
            }
            if (event.key === "Escape" && allowSkip) {
                event.preventDefault();
                skip();
                return;
            }
            if (!["Enter", " "].includes(event.key) || (sceneMode && choices.length > 0)) return;
            const focused = document.activeElement;
            // Native controls keep their own activation behavior; the text surface has its own handler.
            if (focused?.closest("button, a, input, textarea, select, [role='button'], [contenteditable='true']")) return;
            event.preventDefault();
            advance();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    });

    useEffect(() => {
        if (sceneMode) (cardRef.current?.closest("[data-vn-scene]")?.querySelector("input") || cardRef.current?.querySelector('[tabindex="0"]'))?.focus({ preventScroll: true });
    }, [sceneMode]);
    const resolvedTopSlot = typeof topSlot === "function" ? topSlot({ lineIndex: state.lineIndex, totalLines: lines.length }) : topSlot;
    const choiceGrid = (choices.length > 0 && <div className="vn-choices" role="radiogroup" aria-label="Clinical decision choices">
                    {choices.map((choice, index) => <button type="button" role="radio" aria-checked={Boolean(choice.selected)} disabled={choice.disabled} key={choice.value} onClick={() => { playNavTapSound(); onSelectChoice?.(choice.value); }} className={`vn-choice ${choice.selected ? "selected" : ""} ${choice.status || ""}`}><span className="vn-choice-keycap">{String.fromCharCode(65 + index)}</span><span>{choice.renderLabel || choice.label}</span></button>)}
                </div>);
    const hasHeaderActions = Boolean(headerActionSlot || canMinimize);
    const card = (
        <section ref={cardRef} data-speaker-side={stageCast ? speakerSide : undefined} data-dual-cast={stageCast ? "true" : undefined} data-pilly-dialogue className={`pilly-dialogue-box pilly-position-${position} ${embedDecisionInBox ? "is-decision-embedded" : ""} ${hasHeaderActions ? "has-header-actions" : ""} ${isMinimized ? "is-minimized" : ""}`} style={{ "--vn-speaker-accent": `color-mix(in srgb, var(--vn-theme-primary, var(--color-primary)) 85%, ${currentLine.accentColor || "var(--color-primary)"} 15%)`, ...style }} role={sceneMode ? "group" : "dialog"} aria-label={`${speakerName}, ${speakerRole}${badgeText ? ` · ${badgeText}` : ""}`}>
            <div className="vn-header-controls">
                {headerActionSlot}
                {canMinimize && <button type="button" className="vn-minimize-button" onClick={toggleMinimized} aria-expanded={!isMinimized} aria-label={isMinimized ? "Expand dialogue box" : "Minimize dialogue box"}>
                    {isMinimized ? <><ChevronUp size={13} /><span>Show Dialogue</span></> : <><ChevronDown size={13} /><span>Minimize</span></>}
                </button>}
                {showLogButton && transcriptEntries.length > 0 && <button ref={logButtonRef} type="button" className="vn-log-button" onClick={() => { playNavTapSound(); setIsLogOpen(true); }} aria-label="Open dialogue log" aria-expanded={isLogOpen}><AppIcon name="vn-log" size={13} /><span>Log</span></button>}
            </div>
            <div className="pilly-nameplate" onClick={isMinimized ? toggleMinimized : undefined} role={isMinimized ? "button" : undefined} tabIndex={isMinimized ? 0 : undefined} onKeyDown={isMinimized ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleMinimized(); } } : undefined}>
                <strong>{speakerName}</strong><span>{speakerRole}</span>
            </div>
            {!stageCast && !isMinimized && <div className={`pilly-portrait expression-${expression}`}>{portrait ? <img key={`${speakerName}:${expression}`} src={portrait} alt={currentLine.portraitAlt || `${speakerName} · ${expression} expression`} /> : <AppIcon name="profile" key={`${speakerName}:${expression}`} className="vn-fallback-portrait" size={48} aria-label={`${speakerName} portrait`} />}</div>}
            {!isMinimized && <div className="pilly-dialogue-content">
                {badgeText && <span className="pilly-context-badge">{badgeText}</span>}
                <div className="pilly-dialogue-text" role="button" tabIndex={0} aria-label={isTyping ? `Reveal ${speakerName}’s full line` : hideContinueButton ? `${speakerName}’s instructions` : `Advance ${speakerName}’s dialogue`} onClick={advance} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); advance(); } }}>
                    <span aria-hidden="true">{fullText.slice(0, revealed)}{isTyping && <span className="pilly-type-cursor">▌</span>}</span>
                    <span className="pilly-screen-reader-text" aria-live="polite" aria-atomic="true">{fullText}</span>
                </div>
                {embedDecisionInBox && <>{decisionBodySlot}{choiceGrid}{footerSlot && <div className="vn-embedded-footer">{footerSlot}</div>}</>}
                {!embedDecisionInBox && <div className="pilly-dialogue-actions">
                    {showBackButton && <button type="button" className="pilly-back-button" disabled={state.lineIndex === 0} onClick={goBack} aria-label="Previous dialogue line">← Back</button>}
                    {hideContinueButton ? !isTyping && <span className="pilly-action-prompt">{actionPrompt || "Click the highlighted button to continue"}</span> : <button type="button" className="pilly-next-button" onClick={advance}>{isTyping ? "Reveal text" : "Next ▸"}</button>}
                    {allowSkip && <button type="button" className="pilly-skip-button" onClick={skip}>Skip</button>}
                </div>}
            </div>}
        </section>
    );
    const content = sceneMode ? <div className={`vn-scene-overlay ${sceneClassName}${isMinimized ? " is-dialogue-minimized" : ""}`} data-vn-scene role="dialog" aria-modal="true" aria-label={badgeText || "Clinical NPC encounter"}>
        <div className="vn-scene-stage">
            {typeof onClose === "function" && (
                <button className="vn-scene-close" type="button" onClick={() => { playNavTapSound(); onClose(); }} aria-label="Close NPC encounter"><X size={22} /></button>
            )}
            {(topSlot || (!embedDecisionInBox && choices.length > 0)) && <div className={bareTopSlot ? "vn-bare-top-slot" : "vn-clinical-slot"}>
                {resolvedTopSlot}
                {!embedDecisionInBox && choiceGrid}
            </div>}
            {stageCast && !isMinimized && <div className="vn-dual-stage" aria-label="Scene speakers">
                <div className={`vn-cast-slot slot-left ${speakerSide === "left" ? "is-speaking" : "is-listening"}`} style={{ "--vn-cast-accent": `color-mix(in srgb, var(--vn-theme-primary, var(--color-primary)) 85%, ${stageCast.left?.accentColor || "var(--color-primary)"} 15%)` }}><img src={getPillyAsset(pillyExpression, costumeId)} alt="Pilly, zone guide" /></div>
                <div className={`vn-cast-slot slot-right ${speakerSide === "right" ? "is-speaking" : "is-listening"}`} style={{ "--vn-cast-accent": `color-mix(in srgb, var(--vn-theme-secondary, var(--color-secondary)) 85%, ${stageCast.right?.accentColor || "var(--color-secondary)"} 15%)` }}><NpcPortraitArt npcId={stageCast.right?.npcId} alt={stageCast.right?.portraitAlt || stageCast.right?.speakerName || stageCast.right?.name || "Zone NPC"} /></div>
            </div>}
            {card}
            {footerSlot && !embedDecisionInBox && <div className="vn-scene-footer">{footerSlot}</div>}
        </div>
    </div> : card;
    const output = <>{content}<DialogueLogDrawer isOpen={isLogOpen} title={logTitle} entries={transcriptEntries} onClose={closeLog} /></>;
    return typeof document !== "undefined" ? createPortal(output, document.body) : output;
}
