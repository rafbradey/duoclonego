import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { advancePillyDialogue } from "../../services/pillyService.js";
import "./PillyDialogueBox.css";

export default function PillyDialogueBox({ lines = [], badgeText = "", actionPrompt = "", hideContinueButton = false, allowSkip = false, position = "bottom", onComplete, onSkip, style }) {
    const [state, setState] = useState({ lineIndex: 0, revealed: 0 });
    const [reducedMotion, setReducedMotion] = useState(() => typeof window === "undefined" || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
    const completedRef = useRef(false);
    const cardRef = useRef(null);
    const currentLine = lines[state.lineIndex] || { text: "", expression: "default" };
    const expression = currentLine.expression || "default";
    const fullText = currentLine.text || "";
    const revealed = reducedMotion ? fullText.length : state.revealed;
    const isTyping = revealed < fullText.length;

    useEffect(() => {
        const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        const handlePreference = (event) => setReducedMotion(event.matches);
        preference?.addEventListener("change", handlePreference);
        return () => preference?.removeEventListener("change", handlePreference);
    }, []);

    useEffect(() => {
        if (reducedMotion || state.revealed >= fullText.length) return;
        const timer = setInterval(() => setState((previous) => ({ ...previous, revealed: Math.min(fullText.length, previous.revealed + 1) })), 22);
        return () => clearInterval(timer);
    }, [fullText, state.lineIndex, state.revealed, reducedMotion]);

    const advance = () => {
        if (completedRef.current) return;
        const next = advancePillyDialogue(state, lines, { hideContinueButton, reducedMotion });
        if (next.complete) {
            completedRef.current = true;
            onComplete?.();
        } else setState(next.state);
    };
    const skip = () => {
        if (!allowSkip || completedRef.current) return;
        completedRef.current = true;
        (onSkip || onComplete)?.();
    };
    useEffect(() => {
        const handleKey = (event) => {
            if (event.defaultPrevented) return;
            if (event.key === "Escape" && allowSkip) {
                event.preventDefault();
                skip();
                return;
            }
            if (!["Enter", " "].includes(event.key)) return;
            const focused = document.activeElement;
            // Native controls keep their own activation behavior; the text surface has its own handler.
            if (focused?.closest("button, a, input, textarea, select, [role='button'], [contenteditable='true']")) return;
            event.preventDefault();
            advance();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    });

    const card = (
        <section ref={cardRef} data-pilly-dialogue className={`pilly-dialogue-box pilly-position-${position}`} style={style} role="dialog" aria-label={`Pilly, Pharmacy Mentor${badgeText ? ` · ${badgeText}` : ""}`}>
            <div className="pilly-nameplate"><strong>Pilly</strong><span>Pharmacy Mentor</span></div>
            <div className={`pilly-portrait expression-${expression}`}><img key={expression} src={getPillyAsset(expression)} alt={`Pilly · ${expression} expression`} /></div>
            <div className="pilly-dialogue-content">
                {badgeText && <span className="pilly-context-badge">{badgeText}</span>}
                <div className="pilly-dialogue-text" role="button" tabIndex={0} aria-label={isTyping ? "Reveal Pilly’s full line" : hideContinueButton ? "Pilly’s instructions" : "Advance Pilly’s dialogue"} onClick={advance} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); advance(); } }}>
                    <span aria-hidden="true">{fullText.slice(0, revealed)}{isTyping && <span className="pilly-type-cursor">▌</span>}</span>
                    <span className="pilly-screen-reader-text" aria-live="polite" aria-atomic="true">{fullText}</span>
                </div>
                <div className="pilly-dialogue-actions">
                    {hideContinueButton ? !isTyping && <span className="pilly-action-prompt">{actionPrompt || "Click the highlighted button to continue"}</span> : <button type="button" className="pilly-next-button" onClick={advance}>{isTyping ? "Reveal text" : "Next ▸"}</button>}
                    {allowSkip && <button type="button" className="pilly-skip-button" onClick={skip}>Skip</button>}
                </div>
            </div>
        </section>
    );
    return typeof document !== "undefined" ? createPortal(card, document.body) : card;
}
