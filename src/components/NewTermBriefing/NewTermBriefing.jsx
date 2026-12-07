import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import DrugCategoryCue from "../DrugCategoryCue/DrugCategoryCue.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { buildWarmupTiles, getDistinguishingSegments, isAllLowercaseBaselineDrug } from "../../utils/orthographicDiff.js";
import { getHvptVoices, getSessionVoice, hasMedicationAudio, playMedicationAudio, stopSpeech } from "../../services/audioService.js";
import { playMatchMismatchSound, playMatchSuccessSound, playNavTapSound } from "../../utils/uiSfx.js";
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

const DEFAULT_CARD_WARMUP = {
    step: "A",
    lockedA: false,
    lockedB: false,
    wrongTileId: null,
    hint: ""
};

export default function NewTermBriefing({
    cards,
    zoneName,
    stageLabel,
    onComplete,
    onSkip,
    onExit,
    allowSkip = true,
    withWarmup = false,
    cycleNumber = null,
    totalCycles = null,
    isCapstonePrep = false,
    stageVoiceKey = null
}) {
    const [index, setIndex] = useState(0);
    const [warmupByCard, setWarmupByCard] = useState({});
    // Strictly 1-by-1 audio-locked Tall Man highlight: only "A", "B", or null (never both at once)
    const [speakingSide, setSpeakingSide] = useState(null);
    const sequenceIdRef = useRef(0);
    const sequenceTimerRef = useRef(null);
    const advanceStepTimerRef = useRef(null);
    const wrongClearTimerRef = useRef(null);
    const dialog = useRef(null);

    const card = cards[index];
    const hvptVoices = getHvptVoices();
    const activeStageVoice = stageVoiceKey || getSessionVoice();
    const pairVoiceKey = activeStageVoice || (hvptVoices.length > 0
        ? hvptVoices[index % hvptVoices.length]?.key || null
        : null);

    const clearWarmupTimers = useCallback(() => {
        if (advanceStepTimerRef.current) {
            window.clearTimeout(advanceStepTimerRef.current);
            advanceStepTimerRef.current = null;
        }
        if (wrongClearTimerRef.current) {
            window.clearTimeout(wrongClearTimerRef.current);
            wrongClearTimerRef.current = null;
        }
    }, []);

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
                sequenceTimerRef.current = window.setTimeout(playSecond, 350);
            },
            onError: () => {
                if (sequenceIdRef.current === seqId) setSpeakingSide(null);
            }
        });
    }, []);

    useEffect(() => {
        const previous = document.activeElement;
        dialog.current?.querySelector("button")?.focus();
        return () => {
            clearWarmupTimers();
            sequenceIdRef.current += 1;
            if (sequenceTimerRef.current) window.clearTimeout(sequenceTimerRef.current);
            stopSpeech();
            if (previous?.isConnected) previous.focus();
        };
    }, [clearWarmupTimers]);

    useEffect(() => {
        clearWarmupTimers();
        if (!card) {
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
            clearWarmupTimers();
            sequenceIdRef.current += 1;
            if (sequenceTimerRef.current) {
                window.clearTimeout(sequenceTimerRef.current);
                sequenceTimerRef.current = null;
            }
            stopSpeech();
            setSpeakingSide(null);
        };
    }, [card, pairVoiceKey, playPairSequence, clearWarmupTimers]);

    if (!card) return null;

    const cardWarmup = warmupByCard[card.id] || DEFAULT_CARD_WARMUP;
    const isCardDone = !withWarmup || (cardWarmup.lockedA && cardWarmup.lockedB && cardWarmup.step === "done");
    const pairHasAudio = Boolean(
        hasMedicationAudio(card.drugA?.canonicalAudioId || card.drugA?.tallManName) ||
        hasMedicationAudio(card.drugB?.canonicalAudioId || card.drugB?.tallManName)
    );

    const activeSide = cardWarmup.step === "B" ? "B" : "A";
    const activeDrug = activeSide === "B" ? card.drugB : card.drugA;
    const peerDrug = activeSide === "B" ? card.drugA : card.drugB;
    const isActiveAllLowercase = isAllLowercaseBaselineDrug(activeDrug.tallManName);
    const activeTiles = withWarmup && cardWarmup.step !== "done"
        ? buildWarmupTiles(activeDrug.tallManName, peerDrug.tallManName)
        : [];

    const handleWarmupTileTap = (tile) => {
        if (!withWarmup || cardWarmup.step === "done") return;
        if (cardWarmup.step === "A" && cardWarmup.lockedA) return;
        const targetCardId = card.id;
        clearWarmupTimers();

        if (tile.isTarget) {
            if (cardWarmup.step === "A") {
                playMatchSuccessSound({ matchedCount: 1, totalPairs: 2 });
                const nextIsLowercase = isAllLowercaseBaselineDrug(card.drugB.tallManName);
                setWarmupByCard((prev) => ({
                    ...prev,
                    [targetCardId]: {
                        ...(prev[targetCardId] || DEFAULT_CARD_WARMUP),
                        lockedA: true,
                        wrongTileId: null,
                        hint: tile.isAllLowercaseConfirm
                            ? `Confirmed ${card.drugA.tallManName} stays all-lowercase. Now spot ${card.drugB.tallManName}.`
                            : nextIsLowercase
                                ? `Nice! Highlighted ${tile.text} in ${card.drugA.tallManName}. Now confirm ${card.drugB.tallManName} stays all-lowercase.`
                                : `Nice! Highlighted ${tile.text} in ${card.drugA.tallManName}. Now spot ${card.drugB.tallManName}.`
                    }
                }));
                advanceStepTimerRef.current = window.setTimeout(() => {
                    setWarmupByCard((prev) => ({
                        ...prev,
                        [targetCardId]: {
                            ...(prev[targetCardId] || DEFAULT_CARD_WARMUP),
                            lockedA: true,
                            step: "B",
                            wrongTileId: null
                        }
                    }));
                }, 260);
            } else {
                playMatchSuccessSound({ matchedCount: 2, totalPairs: 2 });
                setWarmupByCard((prev) => ({
                    ...prev,
                    [targetCardId]: {
                        ...(prev[targetCardId] || DEFAULT_CARD_WARMUP),
                        lockedA: true,
                        lockedB: true,
                        step: "done",
                        wrongTileId: null,
                        hint: ""
                    }
                }));
            }
            return;
        }

        playMatchMismatchSound();
        setWarmupByCard((prev) => ({
            ...prev,
            [targetCardId]: {
                ...(prev[targetCardId] || DEFAULT_CARD_WARMUP),
                wrongTileId: tile.id,
                hint: `Check which letters set ${activeDrug.tallManName} apart from ${peerDrug.tallManName}—try another chunk.`
            }
        }));
        wrongClearTimerRef.current = window.setTimeout(() => {
            setWarmupByCard((prev) => {
                const cur = prev[targetCardId];
                if (!cur || cur.wrongTileId !== tile.id) return prev;
                return { ...prev, [targetCardId]: { ...cur, wrongTileId: null } };
            });
        }, 420);
    };

    const handleKeyDown = (event) => {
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
        if (withWarmup && !isCardDone) return;
        if (event.key === "ArrowRight") { event.preventDefault(); setIndex((i) => Math.min(cards.length - 1, i + 1)); }
        if (event.key === "ArrowLeft") { event.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
    };

    const isMultiCycle = Number.isInteger(cycleNumber) && Number.isInteger(totalCycles) && totalCycles > 1;
    const counterPrefix = isMultiCycle
        ? `STEP ${cycleNumber} OF ${totalCycles} · PAIR PREVIEW`
        : "PAIR PREVIEW";
    const headingText = isCapstonePrep
        ? "Quick preview before the mixed check"
        : isMultiCycle && cycleNumber > 1
        ? "Meet your next pairs"
        : "Compare & lock in both names";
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
                    <button type="button" className="term-briefing-exit" aria-label="Exit to Map" onClick={() => { cancelSequence(true); onExit?.(); }}><X size={18} /><span>Exit to Map</span></button>
                    {allowSkip && (
                        <button type="button" className="term-briefing-skip" onClick={() => { cancelSequence(true); onSkip?.(cards.map((c) => c.id)); }}>Skip Briefing</button>
                    )}
                </header>
                <div className="term-briefing-heading">
                    <p className="term-briefing-counter" aria-live="polite">{counterPrefix} · {index + 1} OF {cards.length}</p>
                    <h1 id="new-term-briefing-title">{headingText}</h1>
                    <div className="term-briefing-meta-row">
                        <p className="term-briefing-subtitle">{[zoneName, stageLabel].filter(Boolean).join(" · ")}</p>
                        {pairHasAudio && (
                            <button
                                type="button"
                                data-testid="pair-preview-compare-both"
                                className={`term-briefing-compare-btn${speakingSide ? " is-playing" : ""}`}
                                onClick={() => playPairSequence(card, pairVoiceKey)}
                                aria-label={`Compare both: pronounce ${card.drugA.tallManName} then ${card.drugB.tallManName}`}
                            >
                                <Volume2 size={14} aria-hidden="true" />
                                <span>Compare Both (A ↔ B)</span>
                            </button>
                        )}
                    </div>
                </div>
                <div className="term-briefing-progress" role="progressbar" aria-label="Pairs briefed" aria-valuenow={index + 1} aria-valuemin={0} aria-valuemax={cards.length}>
                    <span style={{ width: `${((index + 1) / cards.length) * 100}%` }} />
                </div>
                <article className="term-briefing-card">
                    <div className="term-briefing-tags">
                        <span className="term-briefing-tag-item">
                            <span>{card.confusionLabel}</span>
                            <TermInfoBadge term={card.confusionLabel} label={`Explain ${card.confusionLabel}`} />
                        </span>
                        {card.highAlert && (
                            <span className="term-briefing-tag-item term-briefing-alert">
                                <span>High-Alert</span>
                                <TermInfoBadge term="High-Alert" label="Explain High-Alert medication risk" />
                            </span>
                        )}
                    </div>
                    <div className="term-briefing-comparison">
                        {[
                            { drug: card.drugA, peer: card.drugB, sideKey: "A", locked: withWarmup && cardWarmup.lockedA },
                            { drug: card.drugB, peer: card.drugA, sideKey: "B", locked: withWarmup && cardWarmup.lockedB }
                        ].map(({ drug, peer, sideKey, locked }) => {
                            const isSpokenActive = speakingSide === sideKey;
                            return (
                                <div
                                    key={`${card.id}-${sideKey}`}
                                    data-briefing-side={sideKey}
                                    className={`term-briefing-drug${isSpokenActive ? " is-diff-signaling" : ""}${locked ? ` is-diff-locked is-side-${sideKey.toLowerCase()}` : ""}`}
                                    data-diff-signaling={isSpokenActive ? "true" : "false"}
                                >
                                    <div className="term-briefing-drug-top">
                                        <span className="term-briefing-side-group">
                                            <span className="term-drug-side-label">Drug {sideKey}</span>
                                            {locked && (
                                                <span className="term-drug-locked-chip">
                                                    <Check size={11} strokeWidth={3} aria-hidden="true" />
                                                    <span>Locked</span>
                                                </span>
                                            )}
                                        </span>
                                        <AudioPronounceButton
                                            key={drug.canonicalAudioId}
                                            drug={drug.tallManName}
                                            canonicalId={drug.canonicalAudioId}
                                            size={15}
                                            voiceId={pairVoiceKey}
                                            voiceMode={pairVoiceKey ? "default" : "hvpt"}
                                            isExternallyPlaying={isSpokenActive}
                                            onPlayStart={() => {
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
                                    <div className="term-briefing-name">
                                        {renderSignaledName(drug.tallManName, peer.tallManName)}
                                    </div>
                                    {isAllLowercaseBaselineDrug(drug.tallManName) && (
                                        <span className="term-briefing-lowercase-note" data-testid="lowercase-baseline-note">
                                            All-lowercase baseline name — contrast with {peer.tallManName}
                                        </span>
                                    )}
                                    <DrugCategoryCue
                                        classOrIndication={drug.classOrIndication}
                                        drugName={drug.tallManName}
                                    />
                                    <div className="term-briefing-class-row">
                                        <p>{drug.classOrIndication}</p>
                                        <TermInfoBadge
                                            term={drug.classOrIndication}
                                            label={`Explain ${drug.classOrIndication} in plain English`}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Static calm Pilly during encoding — zero decorative animation */}
                    <div className="term-briefing-pearl">
                        <img src={getPillyAsset("thinking")} alt="Pilly" width={30} height={30} />
                        <p>
                            {card.clinicalAnchor}
                            <TermInfoBadge text={card.clinicalAnchor} maxTerms={2} />
                        </p>
                    </div>

                    {withWarmup && (
                        <div className="term-warmup" data-testid="pair-warmup-dock">
                            {cardWarmup.step !== "done" ? (
                                <>
                                    <div className="term-warmup-prompt-row">
                                        <span className="term-warmup-step-pill">{activeSide === "A" ? "1 of 2" : "2 of 2"}</span>
                                        <p className="term-warmup-prompt">
                                            {isActiveAllLowercase ? (
                                                <>
                                                    Confirm <strong>{activeDrug.tallManName}</strong> stays all-lowercase (no Tall Man capitals)
                                                </>
                                            ) : (
                                                <>
                                                    {activeSide === "A" ? "Tap the distinguishing Tall Man letters in " : "Now tap the distinguishing Tall Man letters in "}
                                                    <strong>{activeDrug.tallManName}</strong>
                                                </>
                                            )}
                                        </p>
                                    </div>
                                    <div className="term-warmup-segments" role="group" aria-label={isActiveAllLowercase ? `Confirm ${activeDrug.tallManName} stays all-lowercase` : `Select distinguishing segment of ${activeDrug.tallManName}`}>
                                        {activeTiles.map((tile) => (
                                            <button
                                                key={`${card.id}:${activeSide}:${tile.id}`}
                                                type="button"
                                                data-warmup-target={tile.isTarget ? "true" : "false"}
                                                data-warmup-lowercase={tile.isAllLowercaseConfirm ? "true" : undefined}
                                                className={`term-warmup-tile${tile.isAllLowercaseConfirm ? " is-lowercase-confirm" : ""}${cardWarmup.wrongTileId === tile.id ? " is-wrong" : ""}`}
                                                onClick={() => handleWarmupTileTap(tile)}
                                            >
                                                {tile.text}
                                            </button>
                                        ))}
                                    </div>
                                    {cardWarmup.hint && <p className="term-warmup-hint" role="status">{cardWarmup.hint}</p>}
                                </>
                            ) : (
                                <div className="term-warmup-complete-badge" data-testid="warmup-both-locked" role="status">
                                    <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                                    <span>Both Terms Locked In!</span>
                                </div>
                            )}
                        </div>
                    )}
                </article>
                <footer className="term-briefing-footer">
                    <button
                        type="button"
                        className="term-briefing-previous"
                        disabled={index === 0}
                        onClick={() => {
                            playNavTapSound();
                            setIndex((i) => Math.max(0, i - 1));
                        }}
                    >
                        ← Previous
                    </button>
                    <button
                        type="button"
                        data-testid="pair-preview-continue-btn"
                        className={`duo-button duo-button-primary${withWarmup && isCardDone ? " is-ready-pulse" : ""}`}
                        disabled={!isCardDone}
                        onClick={() => {
                            playNavTapSound();
                            if (index < cards.length - 1) {
                                setIndex((i) => i + 1);
                            } else {
                                cancelSequence(true);
                                onComplete(cards.map((c) => c.id));
                            }
                        }}
                    >
                        {index === cards.length - 1 ? finalActionLabel : "Next Pair →"}
                    </button>
                </footer>
            </section>
        </div>
    );
}
