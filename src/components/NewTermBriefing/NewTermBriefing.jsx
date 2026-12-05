import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, X } from "lucide-react";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import DrugCategoryCue from "../DrugCategoryCue/DrugCategoryCue.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { getDistinguishingSegments } from "../../utils/orthographicDiff.js";
import { getHvptVoices, getSessionVoice, hasMedicationAudio, playMedicationAudio, stopSpeech } from "../../services/audioService.js";
import "./NewTermBriefing.css";

function renderSignaledName(drugName, peerName) {
    const segments = getDistinguishingSegments(drugName, peerName);
    return (
        <span className="tallman-text term-briefing-diff-name">
            {segments.map((seg, i) =>
                seg.isDiff ? (
                    <strong key={i} className="tallman-highlight term-diff-beam-run">
                        {seg.text}
                    </strong>
                ) : (
                    <span key={i} className="term-diff-shared-run">
                        {seg.text}
                    </span>
                )
            )}
        </span>
    );
}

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
    isCapstonePrep = false,
    stageVoiceKey = null
}) {
    const [index, setIndex] = useState(0);
    const [warmup, setWarmup] = useState(false);
    const [warmupDone, setWarmupDone] = useState(false);
    const [warmupHint, setWarmupHint] = useState("");
    // Strictly 1-by-1 audio-locked Tall Man highlight: only "A", "B", or null (never both at once)
    const [speakingSide, setSpeakingSide] = useState(null);
    const sequenceIdRef = useRef(0);
    const sequenceTimerRef = useRef(null);
    const dialog = useRef(null);

    const card = cards[index];
    const hvptVoices = getHvptVoices();
    // Respect the stage's blocked voice when active (1 consistent voice for the entire stage);
    // fall back to 1 consistent voice per pair if rendered standalone outside a regular stage.
    const activeStageVoice = stageVoiceKey || getSessionVoice();
    const pairVoiceKey = activeStageVoice || (hvptVoices.length > 0
        ? hvptVoices[index % hvptVoices.length]?.key || null
        : null);

    const cancelSequence = useCallback((shouldStopAudio = false) => {
        sequenceIdRef.current += 1;
        if (sequenceTimerRef.current) {
            window.clearTimeout(sequenceTimerRef.current);
            sequenceTimerRef.current = null;
        }
        setSpeakingSide(null);
        if (shouldStopAudio) {
            stopSpeech();
        }
    }, []);

    const playPairSequence = useCallback((targetCard, voiceKey = null) => {
        if (!targetCard || typeof window === "undefined") return;
        const keyA = targetCard.drugA?.canonicalAudioId || targetCard.drugA?.tallManName;
        const keyB = targetCard.drugB?.canonicalAudioId || targetCard.drugB?.tallManName;
        if (!hasMedicationAudio(keyA) && !hasMedicationAudio(keyB)) return;

        sequenceIdRef.current += 1;
        const seqId = sequenceIdRef.current;
        if (sequenceTimerRef.current) {
            window.clearTimeout(sequenceTimerRef.current);
            sequenceTimerRef.current = null;
        }
        setSpeakingSide(null);

        const playSecond = () => {
            if (sequenceIdRef.current !== seqId) return;
            if (!hasMedicationAudio(keyB)) {
                setSpeakingSide(null);
                return;
            }
            playMedicationAudio(keyB, {
                fallback: false,
                voiceId: voiceKey,
                voiceMode: voiceKey ? "default" : "hvpt",
                onStart: () => {
                    if (sequenceIdRef.current === seqId) setSpeakingSide("B");
                },
                onEnd: () => {
                    if (sequenceIdRef.current === seqId) setSpeakingSide(null);
                },
                onError: () => {
                    if (sequenceIdRef.current === seqId) setSpeakingSide(null);
                }
            });
        };

        if (!hasMedicationAudio(keyA)) {
            playSecond();
            return;
        }

        playMedicationAudio(keyA, {
            fallback: false,
            voiceId: voiceKey,
            voiceMode: voiceKey ? "default" : "hvpt",
            onStart: () => {
                if (sequenceIdRef.current === seqId) setSpeakingSide("A");
            },
            onEnd: () => {
                if (sequenceIdRef.current !== seqId) return;
                setSpeakingSide(null);
                sequenceTimerRef.current = window.setTimeout(playSecond, 260);
            },
            onError: () => {
                // Silent clean exit if browser autoplay policy blocks initial playback
                if (sequenceIdRef.current === seqId) setSpeakingSide(null);
            }
        });
    }, []);

    useEffect(() => {
        const previous = document.activeElement;
        dialog.current?.querySelector("button")?.focus();
        return () => {
            sequenceIdRef.current += 1;
            if (sequenceTimerRef.current) window.clearTimeout(sequenceTimerRef.current);
            stopSpeech();
            if (previous?.isConnected) previous.focus();
        };
    }, []);

    // Automatically walk through Drug 1 -> Drug 2 one-by-one when a pair card enters
    useEffect(() => {
        if (!card || warmup) {
            sequenceIdRef.current += 1;
            if (sequenceTimerRef.current) {
                window.clearTimeout(sequenceTimerRef.current);
                sequenceTimerRef.current = null;
            }
            stopSpeech();
            return undefined;
        }
        const timerId = window.setTimeout(() => {
            playPairSequence(card, pairVoiceKey);
        }, 220);
        return () => {
            window.clearTimeout(timerId);
            sequenceIdRef.current += 1;
            if (sequenceTimerRef.current) {
                window.clearTimeout(sequenceTimerRef.current);
                sequenceTimerRef.current = null;
            }
            stopSpeech();
            setSpeakingSide(null);
        };
    }, [card, pairVoiceKey, warmup, playPairSequence]);

    if (!card) return null;
    const warmupDrug = [card.drugA, card.drugB].find(drug => /[A-Z]{2}/.test(drug.segments.expectedSegment)) || card.drugA;
    const pairHasAudio = Boolean(
        hasMedicationAudio(card.drugA?.canonicalAudioId || card.drugA?.tallManName) ||
        hasMedicationAudio(card.drugB?.canonicalAudioId || card.drugB?.tallManName)
    );
    const handleKeyDown = event => {
        // Keep lesson-level number/Enter shortcuts from receiving dialog events.
        event.stopPropagation();
        if (event.key === "Escape") { event.preventDefault(); cancelSequence(true); onExit(); }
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
        ? `STEP ${cycleNumber} OF ${totalCycles} · PAIR PREVIEW`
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
            <section
                className="term-briefing"
                role="dialog"
                aria-modal="true"
                aria-labelledby="new-term-briefing-title"
                data-briefing-cycle={cycleNumber || 1}
                ref={dialog}
                onKeyDown={handleKeyDown}
            >
                <header className="term-briefing-header">
                    <button type="button" className="term-briefing-exit" aria-label="Exit to Map" onClick={() => { cancelSequence(true); onExit(); }}><X size={20} /><span>Exit to Map</span></button>
                    <button type="button" className="term-briefing-skip" onClick={() => { cancelSequence(true); onSkip(cards.map(c => c.id)); }}>Skip Briefing</button>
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
                    <div className="term-briefing-tags">
                        <span>{card.confusionLabel}</span>
                        {card.highAlert && <span className="term-briefing-alert">High-Alert</span>}
                        {pairHasAudio && !warmup && (
                            <button
                                type="button"
                                className={`term-briefing-listen-seq${speakingSide ? " is-playing" : ""}`}
                                onClick={() => playPairSequence(card, pairVoiceKey)}
                                aria-label="Listen to both medications one by one"
                            >
                                <Volume2 size={14} aria-hidden="true" />
                                <span>Listen 1 → 2</span>
                            </button>
                        )}
                    </div>
                    <div className="term-briefing-comparison">
                        {[
                            { drug: card.drugA, peer: card.drugB, sideKey: "A" },
                            { drug: card.drugB, peer: card.drugA, sideKey: "B" }
                        ].map(({ drug, peer, sideKey }) => {
                            const isSpokenActive = !warmup && speakingSide === sideKey;
                            return (
                                <div
                                    key={`${card.id}-${sideKey}`}
                                    className={`term-briefing-drug${isSpokenActive ? " is-diff-signaling" : ""}`}
                                    data-diff-signaling={isSpokenActive ? "true" : "false"}
                                >
                                    <div className="term-briefing-name">
                                        {renderSignaledName(drug.tallManName, peer.tallManName)}
                                        <AudioPronounceButton
                                            key={drug.canonicalAudioId}
                                            drug={drug.tallManName}
                                            canonicalId={drug.canonicalAudioId}
                                            size={17}
                                            voiceId={pairVoiceKey}
                                            voiceMode={pairVoiceKey ? "default" : "hvpt"}
                                            isExternallyPlaying={isSpokenActive}
                                            onPlayStart={() => {
                                                // Cancel any running 1 -> 2 sequence and highlight strictly this spoken drug
                                                sequenceIdRef.current += 1;
                                                if (sequenceTimerRef.current) {
                                                    window.clearTimeout(sequenceTimerRef.current);
                                                    sequenceTimerRef.current = null;
                                                }
                                                setSpeakingSide(sideKey);
                                            }}
                                            onPlayEnd={() => {
                                                setSpeakingSide((prev) => (prev === sideKey ? null : prev));
                                            }}
                                        />
                                    </div>
                                    <DrugCategoryCue
                                        classOrIndication={drug.classOrIndication}
                                        drugName={drug.tallManName}
                                    />
                                    <p>{drug.classOrIndication}</p>
                                </div>
                            );
                        })}
                        <span className="term-briefing-divider" aria-hidden="true">↔</span>
                    </div>
                    {/* Calm, static Pilly during encoding — zero decorative animation (Seductive Details avoidance) */}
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
                        if (warmup) { cancelSequence(true); onComplete(cards.map(c => c.id)); }
                        else if (index < cards.length - 1) setIndex(i => i + 1);
                        else if (withWarmup) { cancelSequence(true); setWarmup(true); setWarmupDone(false); setWarmupHint(""); }
                        else { cancelSequence(true); onComplete(cards.map(c => c.id)); }
                    }}>{warmup || (!withWarmup && index === cards.length - 1) ? finalActionLabel : index === cards.length - 1 ? "Quick Warm-Up →" : "Next Pair →"}</button>
                </footer>
            </section>
        </div>
    );
}
