import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, RefreshCw, RotateCcw, Trophy, Volume2, X } from "lucide-react";
import lasaPairsRaw from "../../data/lasaPairs.json";
import AppIcon from "../icons/AppIcon.jsx";
import ConfettiBurst from "../ConfettiBurst/ConfettiBurst.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { getDistinguishingSegments } from "../../utils/orthographicDiff.js";
import { getHvptVoices, playMedicationAudio, stopSpeech } from "../../services/audioService.js";
import { calculateBalancedLessonRewards } from "../../services/lessonEngine.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { classifyQuestionDriver, MAX_HEARTS, recordAnswerAnalytics, restoreHeart, updateUserProgress } from "../../services/userService.js";
import { recordPracticeOutcome } from "../../services/practiceService.js";
import { playVictorySound } from "../../utils/celebrationEffects.js";
import { playMatchMismatchSound, playNavTapSound, playStreakComboChime } from "../../utils/uiSfx.js";
import PracticeScopeSelector from "./PracticeScopeSelector.jsx";
import { filterUnlockedPairsByScope } from "./practiceScopeUtils.js";
import "./EarTrainingDrill.css";

const ROUND_COUNT = 8;
const pairsByNormId = new Map(
    (lasaPairsRaw.pairs || []).map((p) => [String(p.id).toLowerCase().replace("-", "_"), p])
);

function buildEarDeck(scopedPairs = [], voices = []) {
    const records = (scopedPairs || [])
        .map((entry) => pairsByNormId.get(String(entry.id || "").toLowerCase().replace("-", "_")))
        .filter(Boolean);
    const pool = records.length > 0 ? records : (lasaPairsRaw.pairs || []);

    const soundPreferred = [...pool].sort((a, b) => Number(Boolean(b.verifiedSoundAlike)) - Number(Boolean(a.verifiedSoundAlike)));
    const shuffledTop = soundPreferred.slice(0, Math.max(ROUND_COUNT, Math.min(pool.length, 16)));
    for (let i = shuffledTop.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledTop[i], shuffledTop[j]] = [shuffledTop[j], shuffledTop[i]];
    }

    const rounds = [];
    let cursor = 0;
    while (rounds.length < ROUND_COUNT && shuffledTop.length > 0) {
        const pair = shuffledTop[cursor % shuffledTop.length];
        const useSideB = (cursor + rounds.length) % 2 === 1;
        const target = useSideB ? pair.drugB : pair.drugA;
        const peer = useSideB ? pair.drugA : pair.drugB;
        const sideSuffix = useSideB ? "b" : "a";
        const voiceIndex = voices.length > 0 ? rounds.length % voices.length : 0;

        rounds.push({
            id: `ear_${pair.id}_${sideSuffix}_${rounds.length}`,
            lasaId: pair.id,
            audioKey: `${pair.id}_${sideSuffix}`,
            target,
            peer,
            choices: Math.random() > 0.5 ? [pair.drugA, pair.drugB] : [pair.drugB, pair.drugA],
            riskSummary: pair.riskSummary,
            initialVoiceIndex: voiceIndex
        });
        cursor += 1;
    }
    return rounds;
}

export default function EarTrainingDrill({ pairs = [], user = null, onClose, onCompleteUpdate }) {
    const voices = useMemo(() => getHvptVoices(), []);
    const [scopeZone, setScopeZone] = useState("all");
    const [scopeStage, setScopeStage] = useState("all");
    const { pairs: scopedPairs, scopeLabel: activeScopeLabel, scope: practiceScope } = useMemo(
        () => filterUnlockedPairsByScope(pairs, user, scopeZone, scopeStage),
        [pairs, user, scopeZone, scopeStage]
    );
    const [rounds, setRounds] = useState(() => buildEarDeck(scopedPairs, voices));
    const [roundIndex, setRoundIndex] = useState(0);
    const [voiceIdx, setVoiceIdx] = useState(() => rounds[0]?.initialVoiceIndex || 0);
    const [rate, setRate] = useState(1.0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [compareSide, setCompareSide] = useState(null); // "A" | "B" | null
    const [pickedName, setPickedName] = useState(null);
    const [correctCount, setCorrectCount] = useState(0);
    const [phase, setPhase] = useState("setup"); // "setup" | "playing" | "summary"
    const [rewardResult, setRewardResult] = useState(null);

    const seqIdRef = useRef(0);
    const compareTimerRef = useRef(null);
    const victoryStopRef = useRef(null);
    const savedRef = useRef(false);

    const currentRound = rounds[roundIndex] || null;
    const activeVoice = useMemo(
        () => (voices.length > 0 ? voices[voiceIdx % voices.length] : { key: "jenny", label: "Voice 1" }),
        [voices, voiceIdx]
    );

    const stopCompare = useCallback(() => {
        seqIdRef.current += 1;
        if (compareTimerRef.current) {
            window.clearTimeout(compareTimerRef.current);
            compareTimerRef.current = null;
        }
        setCompareSide(null);
        setIsPlaying(false);
        stopSpeech();
    }, []);

    const playTargetVoice = useCallback((overrideVoiceKey = null, overrideRate = null) => {
        if (!currentRound) return;
        stopCompare();
        const voiceKey = overrideVoiceKey || activeVoice?.key || null;
        const speed = overrideRate ?? rate;
        setIsPlaying(true);
        playMedicationAudio(currentRound.audioKey, {
            rate: speed,
            voiceId: voiceKey,
            voiceMode: "default",
            fallback: false,
            onStart: () => setIsPlaying(true),
            onEnd: () => setIsPlaying(false),
            onError: () => setIsPlaying(false)
        });
    }, [currentRound, activeVoice, rate, stopCompare]);

    const handleCompareBoth = useCallback(() => {
        if (!currentRound) return;
        stopCompare();
        const seqId = seqIdRef.current;
        const voiceKey = activeVoice?.key || null;
        const playSecond = () => {
            if (seqIdRef.current !== seqId) return;
            playMedicationAudio(`${currentRound.lasaId}_b`, {
                voiceId: voiceKey,
                voiceMode: "default",
                fallback: false,
                onStart: () => { if (seqIdRef.current === seqId) setCompareSide("B"); },
                onEnd: () => { if (seqIdRef.current === seqId) setCompareSide(null); },
                onError: () => { if (seqIdRef.current === seqId) setCompareSide(null); }
            });
        };
        playMedicationAudio(`${currentRound.lasaId}_a`, {
            voiceId: voiceKey,
            voiceMode: "default",
            fallback: false,
            onStart: () => { if (seqIdRef.current === seqId) setCompareSide("A"); },
            onEnd: () => {
                if (seqIdRef.current !== seqId) return;
                setCompareSide(null);
                compareTimerRef.current = window.setTimeout(playSecond, 350);
            },
            onError: () => { if (seqIdRef.current === seqId) setCompareSide(null); }
        });
    }, [currentRound, activeVoice, stopCompare]);

    useEffect(() => {
        if (phase !== "playing" || !currentRound || pickedName) return undefined;
        const timer = window.setTimeout(() => {
            playTargetVoice();
        }, 260);
        return () => {
            window.clearTimeout(timer);
            stopCompare();
        };
    }, [roundIndex, phase, currentRound?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const onKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                stopCompare();
                onClose?.();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            stopCompare();
            victoryStopRef.current?.();
        };
    }, [onClose, stopCompare]);

    const handleChoose = (choice) => {
        if (!currentRound || pickedName) return;
        const isCorrect = choice.genericName === currentRound.target.genericName;
        setPickedName(choice.tallManName);
        if (isCorrect) {
            playStreakComboChime(roundIndex + 1);
            setCorrectCount((c) => c + 1);
        } else {
            playMatchMismatchSound();
        }
        recordPracticeOutcome(currentRound.id, isCorrect, currentRound.lasaId).catch(() => {});
        recordAnswerAnalytics({ driver: classifyQuestionDriver({ type: "sound_alike" }), isCorrect });
    };

    const finishSession = async (finalCorrect) => {
        stopCompare();
        setPhase("summary");
        const accuracy = rounds.length > 0 ? Math.round((finalCorrect / rounds.length) * 100) : 0;
        victoryStopRef.current = playVictorySound(accuracy >= 90 ? 4 : 3);
        if (savedRef.current) return;
        savedRef.current = true;

        const balanced = calculateBalancedLessonRewards({
            lesson: { isPractice: true, xpReward: 12 },
            correctCount: finalCorrect,
            totalQuestions: rounds.length,
            todayPracticeCount: user?.daily_activity?.[getLocalTodayDate()]?.practiceSessions || 0
        });

        let heartRestored = false;
        try {
            const updated = await updateUserProgress({
                xpToAdd: balanced.xpEarned,
                diamondsToAdd: balanced.practiceDiamonds,
                practiceSessionCompleted: true,
                levelAttempt: {
                    level_id: "practice_ear",
                    title: "Sound-Alike Ear Training",
                    totalQuestions: rounds.length,
                    isPractice: true,
                    score: finalCorrect,
                    accuracy
                }
            });
            if ((user?.hearts ?? MAX_HEARTS) < MAX_HEARTS) {
                await restoreHeart(1);
                heartRestored = true;
            }
            if (updated) onCompleteUpdate?.(updated);
            setRewardResult({
                xpEarned: balanced.xpEarned,
                diamondsEarned: balanced.practiceDiamonds,
                heartRestored
            });
        } catch (err) {
            console.warn("Could not save Ear Training progress:", err);
            setRewardResult({ xpEarned: balanced.xpEarned, diamondsEarned: 0, heartRestored: false });
        }
    };

    const handleNext = () => {
        playNavTapSound();
        stopCompare();
        if (roundIndex + 1 >= rounds.length) {
            finishSession(correctCount);
            return;
        }
        const nextIdx = roundIndex + 1;
        setPickedName(null);
        setRoundIndex(nextIdx);
        setVoiceIdx(rounds[nextIdx]?.initialVoiceIndex ?? nextIdx);
    };

    const handleStartRun = () => {
        playNavTapSound();
        victoryStopRef.current?.();
        savedRef.current = false;
        const freshRounds = buildEarDeck(scopedPairs, voices);
        setRounds(freshRounds);
        setRoundIndex(0);
        setVoiceIdx(freshRounds[0]?.initialVoiceIndex ?? 0);
        setPickedName(null);
        setCorrectCount(0);
        setRewardResult(null);
        setPhase("playing");
    };

    const handleRestart = () => {
        handleStartRun();
    };

    const isRevealed = Boolean(pickedName);
    const isRoundCorrect = isRevealed && pickedName === currentRound?.target?.tallManName;
    const accuracy = rounds.length > 0 ? Math.round((correctCount / rounds.length) * 100) : 0;

    const modal = (
        <div className="ear-overlay" role="dialog" aria-modal="true" aria-label="Sound-Alike Ear Training HVPT drill" data-testid="ear-training-drill">
            <div className="ear-shell">
                <header className="ear-topbar">
                    <button type="button" className="ear-exit-btn" onClick={() => { stopCompare(); onClose?.(); }} aria-label="Exit Ear Training">
                        <X size={20} />
                        <span>Exit</span>
                    </button>
                    <div className="ear-progress-track" role="progressbar" aria-label="Ear training progress" aria-valuenow={phase === "summary" ? rounds.length : roundIndex + 1} aria-valuemin={0} aria-valuemax={rounds.length}>
                        <span style={{ width: `${(((phase === "summary" ? rounds.length : roundIndex + 1)) / Math.max(1, rounds.length)) * 100}%` }} />
                    </div>
                    <span className="ear-count-pill">{phase === "summary" ? `${rounds.length}/${rounds.length}` : `${roundIndex + 1} / ${rounds.length}`}</span>
                </header>

                {phase === "setup" ? (
                    <main className="ear-setup-panel duo-card" data-testid="ear-setup-panel">
                        <div className="ear-setup-header">
                            <span className="ear-summary-eyebrow">SOUND-ALIKE EAR TRAINING</span>
                            <h1 className="ear-setup-title">Choose Unlocked Scope</h1>
                            <p className="ear-setup-sub">
                                Listen across rotating neural voices and match spoken Sound-Alike pairs ({activeScopeLabel} · {scopedPairs.length} pairs).
                            </p>
                        </div>

                        <PracticeScopeSelector
                            scope={practiceScope}
                            zoneValue={scopeZone}
                            stageValue={scopeStage}
                            pairCount={scopedPairs.length}
                            onChangeZone={setScopeZone}
                            onChangeStage={setScopeStage}
                        />

                        <div className="ear-setup-actions">
                            <button
                                type="button"
                                data-testid="ear-setup-cancel-btn"
                                className="duo-button duo-button-secondary"
                                onClick={() => { stopCompare(); playNavTapSound(); onClose?.(); }}
                            >
                                <span>Cancel</span>
                            </button>
                            <button
                                type="button"
                                data-testid="ear-launch-run-btn"
                                className="duo-button duo-button-primary"
                                onClick={handleStartRun}
                            >
                                <Volume2 size={17} aria-hidden="true" />
                                <span>START 8-ROUND DRILL</span>
                            </button>
                        </div>
                    </main>
                ) : phase === "playing" && currentRound ? (
                    <main className="ear-stage">
                        <div className="ear-meta-row">
                            <span className="ear-scope-badge">{activeScopeLabel} · HVPT Ear Training</span>
                            <span className="ear-voice-chip" data-testid="ear-voice-chip">Voice: {activeVoice?.label || "Neural Voice"} · {rate}x</span>
                        </div>

                        <section className="ear-audio-card duo-card">
                            <h2 className="ear-prompt">Listen carefully and tap the exact medication spoken</h2>
                            <div className="ear-audio-controls">
                                <button
                                    type="button"
                                    data-testid="ear-replay-btn"
                                    className={`duo-button duo-button-primary ear-replay-btn${isPlaying ? " is-playing" : ""}`}
                                    onClick={() => playTargetVoice()}
                                >
                                    <Volume2 size={18} />
                                    <span>{isPlaying ? "Playing…" : "Replay Voice"}</span>
                                </button>
                                <button
                                    type="button"
                                    className={`ear-util-btn${rate < 1 ? " is-active" : ""}`}
                                    onClick={() => {
                                        const nextRate = rate < 1 ? 1.0 : 0.75;
                                        setRate(nextRate);
                                        playTargetVoice(activeVoice?.key, nextRate);
                                    }}
                                >
                                    <RotateCcw size={14} />
                                    <span>{rate < 1 ? "0.75x Slow" : "1.0x Normal"}</span>
                                </button>
                                {voices.length > 1 && (
                                    <button
                                        type="button"
                                        data-testid="ear-switch-voice-btn"
                                        className="ear-util-btn"
                                        onClick={() => {
                                            const nextIdx = (voiceIdx + 1) % voices.length;
                                            setVoiceIdx(nextIdx);
                                            playTargetVoice(voices[nextIdx]?.key, rate);
                                        }}
                                    >
                                        <RefreshCw size={14} />
                                        <span>Switch Voice</span>
                                    </button>
                                )}
                            </div>
                        </section>

                        <div className="ear-choices-grid" role="radiogroup" aria-label="Sound-alike spelling choices">
                            {currentRound.choices.map((choice, idx) => {
                                const isTarget = choice.genericName === currentRound.target.genericName;
                                const isPicked = pickedName === choice.tallManName;
                                const sideCode = choice.genericName === pairsByNormId.get(currentRound.lasaId)?.drugA?.genericName ? "A" : "B";
                                const segs = getDistinguishingSegments(choice.tallManName, currentRound.peer.tallManName);
                                return (
                                    <button
                                        key={`${currentRound.id}:c:${idx}`}
                                        type="button"
                                        role="radio"
                                        aria-checked={isPicked}
                                        disabled={isRevealed}
                                        data-ear-target={isTarget ? "true" : "false"}
                                        className={`ear-choice-card duo-card${isRevealed && isTarget ? " is-target-reveal" : ""}${isPicked && !isTarget ? " is-wrong" : ""}${compareSide === sideCode ? " is-audio-active" : ""}`}
                                        onClick={() => handleChoose(choice)}
                                    >
                                        <span className="ear-choice-name">
                                            {isRevealed ? (
                                                segs.map((s, sIdx) =>
                                                    s.isDiff ? <strong key={sIdx} className="tallman-highlight ear-diff-beam">{s.text}</strong> : <span key={sIdx}>{s.text}</span>
                                                )
                                            ) : (
                                                <TallManText name={choice.tallManName} />
                                            )}
                                        </span>
                                        {isRevealed && (
                                            <span className="ear-choice-class">{choice.classOrIndication}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {isRevealed && (
                            <section className={`ear-diff-reveal duo-card${isRoundCorrect ? " is-correct" : " is-review"}`} data-testid="ear-diff-reveal" role="status">
                                <div className="ear-reveal-head">
                                    <strong>{isRoundCorrect ? "✓ Exact Acoustic Match!" : `Spoken term was ${currentRound.target.tallManName}`}</strong>
                                    <button type="button" className={`ear-compare-btn${compareSide ? " is-playing" : ""}`} onClick={handleCompareBoth}>
                                        <Volume2 size={14} />
                                        <span>Compare Both (A ↔ B)</span>
                                    </button>
                                </div>
                                <p>
                                    {currentRound.riskSummary}
                                    <TermInfoBadge
                                        text={`${currentRound.target?.classOrIndication || ""} ${currentRound.peer?.classOrIndication || ""} ${currentRound.riskSummary || ""}`}
                                        maxTerms={3}
                                        label="Explain medical terms in this round in plain English"
                                    />
                                </p>
                                <button type="button" data-testid="ear-next-btn" className="duo-button duo-button-primary ear-next-btn" onClick={handleNext}>
                                    <span>{roundIndex + 1 >= rounds.length ? "See Results" : "Next Sound"}</span>
                                    <ArrowRight size={16} />
                                </button>
                            </section>
                        )}
                    </main>
                ) : (
                    <main className="ear-summary duo-card" data-testid="ear-training-summary">
                        <ConfettiBurst active />
                        <img src={getPillyAsset("celebrating")} alt="Pilly celebrating" width={88} height={88} />
                        <span className="ear-summary-eyebrow">HVPT EAR TRAINING COMPLETE</span>
                        <h1>{accuracy}% Ear Accuracy</h1>
                        <p className="ear-summary-sub">{correctCount} of {rounds.length} sound-alike discriminations locked in ({activeScopeLabel})</p>
                        <div className="ear-reward-row">
                            <span>+{rewardResult?.xpEarned ?? 0} XP</span>
                            {(rewardResult?.diamondsEarned ?? 0) > 0 && (
                                <span><AppIcon name="diamond" size={14} /> +{rewardResult.diamondsEarned} Diamonds</span>
                            )}
                            {rewardResult?.heartRestored && <span><Check size={14} /> +1 Heart Restored</span>}
                        </div>
                        <div className="ear-summary-actions">
                            <button type="button" className="duo-button duo-button-primary" onClick={handleRestart}>
                                <RotateCcw size={16} />
                                <span>Train Again</span>
                            </button>
                            <button type="button" className="duo-button duo-button-secondary" onClick={() => { stopCompare(); onClose?.(); }}>
                                <Trophy size={16} />
                                <span>Back to Practice</span>
                            </button>
                        </div>
                    </main>
                )}
            </div>
        </div>
    );

    return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
