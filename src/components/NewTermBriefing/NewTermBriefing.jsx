import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import TallManText from "../TallManText/TallManText.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import "./NewTermBriefing.css";

export default function NewTermBriefing({
    cards,
    zoneName,
    stageLabel,
    onComplete,
    onSkip,
    onExit,
    withWarmup = false,
    cycleNumber = null,
    totalCycles = null,
    isCapstonePrep = false
}) {
    const [index, setIndex] = useState(0);
    const [warmup, setWarmup] = useState(false);
    const [warmupDone, setWarmupDone] = useState(false);
    const [warmupHint, setWarmupHint] = useState("");
    const dialog = useRef(null);
    useEffect(() => {
        const previous = document.activeElement;
        dialog.current?.querySelector("button")?.focus();
        return () => { if (previous?.isConnected) previous.focus(); };
    }, []);
    const card = cards[index];
    if (!card) return null;
    const warmupDrug = [card.drugA, card.drugB].find(drug => /[A-Z]{2}/.test(drug.segments.expectedSegment)) || card.drugA;
    const handleKeyDown = event => {
        // Keep lesson-level number/Enter shortcuts from receiving dialog events.
        event.stopPropagation();
        if (event.key === "Escape") { event.preventDefault(); onExit(); }
        if (event.key === "Tab") {
            const buttons = [...dialog.current.querySelectorAll("button:not(:disabled), [href], [tabindex='0']")];
            const first = buttons[0], last = buttons.at(-1);
            if (event.shiftKey && (document.activeElement === first || !dialog.current.contains(document.activeElement))) {
                event.preventDefault(); last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first?.focus();
            }
        }
        if (event.target.matches("input, textarea, select, [contenteditable='true']")) return;
        if (warmup) return;
        if (event.key === "ArrowRight") { event.preventDefault(); setIndex(i => Math.min(cards.length - 1, i + 1)); }
        if (event.key === "ArrowLeft") { event.preventDefault(); setIndex(i => Math.max(0, i - 1)); }
    };
    const isMultiCycle = Number.isInteger(cycleNumber) && Number.isInteger(totalCycles) && totalCycles > 1;
    const counterPrefix = isMultiCycle
        ? `CYCLE ${cycleNumber} OF ${totalCycles} · PAIR PREVIEW`
        : "PAIR PREVIEW";
    const headingText = warmup
        ? "Spot the letters that stand out"
        : isCapstonePrep
        ? "Quick preview before the mixed check"
        : isMultiCycle && cycleNumber > 1
        ? "Meet your next pairs"
        : "Get to know this pair";
    const finalActionLabel = isMultiCycle
        ? "Continue to Practice →"
        : "START STAGE →";
    return (
        <div className="term-briefing-overlay">
            <section className="term-briefing" role="dialog" aria-modal="true" aria-labelledby="new-term-briefing-title" data-briefing-cycle={cycleNumber || 1} ref={dialog} onKeyDown={handleKeyDown}>
                <header className="term-briefing-header">
                    <button type="button" className="term-briefing-exit" aria-label="Exit to Map" onClick={onExit}><X size={20} /><span>Exit to Map</span></button>
                    <button type="button" className="term-briefing-skip" onClick={() => onSkip(cards.map(c => c.id))}>Skip Briefing</button>
                </header>
                <div className="term-briefing-heading">
                    <p className="term-briefing-counter" aria-live="polite">{counterPrefix} · {index + 1} OF {cards.length}</p>
                    <h1 id="new-term-briefing-title">{headingText}</h1>
                    <p>{[zoneName, stageLabel].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="term-briefing-progress" role="progressbar" aria-label="Pairs briefed" aria-valuenow={index + 1} aria-valuemin={0} aria-valuemax={cards.length}>
                    <span style={{ width: `${((index + 1) / cards.length) * 100}%` }} />
                </div>
                <article className="term-briefing-card">
                    <div className="term-briefing-tags"><span>{card.confusionLabel}</span>{card.highAlert && <span className="term-briefing-alert">High-Alert</span>}</div>
                    <div className="term-briefing-comparison">
                        {[card.drugA, card.drugB].map((drug, side) => (
                            <div className="term-briefing-drug" key={side}>
                                <div className="term-briefing-name"><TallManText name={drug.tallManName} /><AudioPronounceButton key={drug.canonicalAudioId} drug={drug.tallManName} canonicalId={drug.canonicalAudioId} size={17} /></div>
                                <p>{drug.classOrIndication}</p>
                            </div>
                        ))}
                        <span className="term-briefing-divider" aria-hidden="true">↔</span>
                    </div>
                    <div className="term-briefing-pearl"><img src={getPillyAsset("thinking")} alt="Pilly" width={34} height={34} /><p>{card.clinicalAnchor}</p></div>
                    {warmup && <div className="term-warmup">
                        <p>Tap the {/[A-Z]/.test(warmupDrug.segments.expectedSegment) ? "capitalized part" : "name"} of <strong>{warmupDrug.tallManName}</strong>. This is just practice—no Hearts or points involved.</p>
                        <div className="term-warmup-segments">{Object.entries(warmupDrug.segments).filter(([, value]) => value).map(([part, value]) => <button key={part} type="button" disabled={warmupDone} aria-pressed={warmupDone && part === "expectedSegment"} onClick={() => { const correct = part === "expectedSegment"; setWarmupDone(correct); setWarmupHint(correct ? "That's it! Take another look at both full names before starting." : "Try the capital letters. Take your time—no Hearts used."); }}>{value}</button>)}</div>
                        <p role="status">{warmupHint}</p>
                    </div>}
                </article>
                <footer className="term-briefing-footer">
                    <button type="button" className="term-briefing-previous" disabled={!warmup && index === 0} onClick={() => warmup ? setWarmup(false) : setIndex(i => i - 1)}>← Previous</button>
                    <button type="button" className="duo-button duo-button-primary" disabled={warmup && !warmupDone} onClick={() => {
                        if (warmup) onComplete(cards.map(c => c.id));
                        else if (index < cards.length - 1) setIndex(i => i + 1);
                        else if (withWarmup) { setWarmup(true); setWarmupDone(false); setWarmupHint(""); }
                        else onComplete(cards.map(c => c.id));
                    }}>{warmup || (!withWarmup && index === cards.length - 1) ? finalActionLabel : index === cards.length - 1 ? "Quick Warm-Up →" : "Next Pair →"}</button>
                </footer>
            </section>
        </div>
    );
}
