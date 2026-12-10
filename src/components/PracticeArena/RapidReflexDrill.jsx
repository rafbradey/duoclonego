import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, Clock, Flame, History, RotateCcw, Trophy, X, Zap } from "lucide-react";
import AppIcon from "../icons/AppIcon.jsx";
import ConfettiBurst from "../ConfettiBurst/ConfettiBurst.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { getDistinguishingSegments } from "../../utils/orthographicDiff.js";
import { MAX_TYPING_ANSWER_LENGTH } from "../../services/questionGenerator.js";
import { calculateBalancedLessonRewards } from "../../services/lessonEngine.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { MAX_HEARTS, restoreHeart, updateUserProgress } from "../../services/userService.js";
import { recordPracticeOutcome } from "../../services/practiceService.js";
import {
    fetchReflexHistory,
    readLegacyReflexBest,
    readLocalReflexRuns,
    saveReflexRun,
    summarizeReflexHistory
} from "../../services/reflexHistoryService.js";
import { playVictorySound } from "../../utils/celebrationEffects.js";
import { playMatchMismatchSound, playNavTapSound, playStreakComboChime } from "../../utils/uiSfx.js";
import { CHALLENGE_TYPE_OPTIONS, ALL_CHALLENGE_TYPES, buildReflexDeck } from "./rapidReflexDeck.js";
import PracticeScopeSelector from "./PracticeScopeSelector.jsx";
import { filterUnlockedPairsByScope } from "./practiceScopeUtils.js";
import "./RapidReflexDrill.css";

const DURATION_OPTIONS = [30, 60, 90];
const DEFAULT_DURATION_SECONDS = 60;
const REFLEX_FILTER_STORAGE_KEY = "lasa_reflex_challenge_filters";

function formatHistoryDate(iso) {
    if (!iso) return "Recent";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Recent";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function readSavedChallengeFilters() {
    if (typeof window === "undefined") return ALL_CHALLENGE_TYPES;
    try {
        const raw = localStorage.getItem(REFLEX_FILTER_STORAGE_KEY);
        if (!raw) return ALL_CHALLENGE_TYPES;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return ALL_CHALLENGE_TYPES;
        const valid = Array.from(new Set(parsed.filter((id) => ALL_CHALLENGE_TYPES.includes(id))));
        return valid.length > 0 ? valid : ALL_CHALLENGE_TYPES;
    } catch {
        return ALL_CHALLENGE_TYPES;
    }
}

function saveChallengeFilters(filters) {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(REFLEX_FILTER_STORAGE_KEY, JSON.stringify(filters));
    } catch {
        // ignore storage quota
    }
}

function getComboMultiplier(streak) {
    if (streak >= 9) return 4;
    if (streak >= 6) return 3;
    if (streak >= 3) return 2;
    return 1;
}

export default function RapidReflexDrill({ pairs = [], user = null, onClose, onCompleteUpdate }) {
    const [scopeZone, setScopeZone] = useState("all");
    const [scopeStage, setScopeStage] = useState("all");
    const [durationSeconds, setDurationSeconds] = useState(DEFAULT_DURATION_SECONDS);
    const [showHistoryView, setShowHistoryView] = useState(false);
    const [runHistory, setRunHistory] = useState(() => readLocalReflexRuns(user?.id));
    const [historySource, setHistorySource] = useState("local");

    const { pairs: scopedPairs, scopeLabel: activeScopeLabel, scope: practiceScope } = useMemo(
        () => filterUnlockedPairsByScope(pairs, user, scopeZone, scopeStage),
        [pairs, user, scopeZone, scopeStage]
    );
    const [selectedKinds, setSelectedKinds] = useState(() => readSavedChallengeFilters());
    const [filterWarning, setFilterWarning] = useState("");
    const [deck, setDeck] = useState(() => buildReflexDeck(scopedPairs, readSavedChallengeFilters()));
    const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION_SECONDS);
    const [roundIdx, setRoundIdx] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [bestCombo, setBestCombo] = useState(1);
    const [answered, setAnswered] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [missedPairs, setMissedPairs] = useState([]);
    const [lastAvgResponseMs, setLastAvgResponseMs] = useState(null);
    const [typedValue, setTypedValue] = useState("");
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [roundState, setRoundState] = useState(null); // { status: "correct"|"wrong", delta, multiplier, pickedText }
    const [phase, setPhase] = useState("setup"); // "setup" | "playing" | "summary"
    const [isNewBest, setIsNewBest] = useState(false);
    const [rewardResult, setRewardResult] = useState(null);

    const typingInputRef = useRef(null);
    const advanceTimerRef = useRef(null);
    const lockedRef = useRef(false);
    const savedRef = useRef(false);
    const victoryStopRef = useRef(null);
    const scoreRef = useRef(0);
    const answeredRef = useRef(0);
    const correctRef = useRef(0);
    const bestComboRef = useRef(1);
    const durationRef = useRef(DEFAULT_DURATION_SECONDS);
    const selectedKindsRef = useRef(selectedKinds);
    const scopeLabelRef = useRef(activeScopeLabel);
    const responseTimesRef = useRef([]);
    const roundStartedAtRef = useRef(0);
    const missedPairsRef = useRef([]);
    const userRef = useRef(user);
    const onCloseRef = useRef(onClose);
    const onCompleteUpdateRef = useRef(onCompleteUpdate);

    useEffect(() => {
        let mounted = true;
        fetchReflexHistory(user?.id, { limit: 15 })
            .then(({ runs, source }) => {
                if (!mounted) return;
                setRunHistory(runs);
                setHistorySource(source);
            })
            .catch(() => {});
        return () => { mounted = false; };
    }, [user?.id]);

    const legacyBest = useMemo(() => readLegacyReflexBest(user?.id), [user?.id]);
    const historyStats = useMemo(
        () => summarizeReflexHistory(runHistory, durationSeconds, legacyBest),
        [runHistory, durationSeconds, legacyBest]
    );
    const personalBest = historyStats.durationBest;

    useEffect(() => {
        userRef.current = user;
        onCloseRef.current = onClose;
        onCompleteUpdateRef.current = onCompleteUpdate;
    }, [user, onClose, onCompleteUpdate]);

    useEffect(() => {
        scoreRef.current = score;
        answeredRef.current = answered;
        correctRef.current = correctCount;
        bestComboRef.current = bestCombo;
        durationRef.current = durationSeconds;
        selectedKindsRef.current = selectedKinds;
        scopeLabelRef.current = activeScopeLabel;
    }, [score, answered, correctCount, bestCombo, durationSeconds, selectedKinds, activeScopeLabel]);

    const currentRound = deck.length > 0 ? deck[roundIdx % deck.length] : null;
    const hasMultiplePairs = useMemo(() => new Set(deck.map((r) => r.lasaId)).size >= 2, [deck]);
    const multiplier = getComboMultiplier(streak);

    const finalizeRun = useCallback(async () => {
        if (savedRef.current) return;
        savedRef.current = true;
        if (advanceTimerRef.current) {
            window.clearTimeout(advanceTimerRef.current);
            advanceTimerRef.current = null;
        }
        lockedRef.current = false;
        setIsTransitioning(false);

        const activeUser = userRef.current;
        const totalAnswered = answeredRef.current;
        const totalCorrect = correctRef.current;
        const finalScore = scoreRef.current;
        const finalBestCombo = bestComboRef.current;
        const activeDuration = durationRef.current;
        const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
        const rts = responseTimesRef.current;
        const avgResponseMs = rts.length > 0
            ? Math.round(rts.reduce((sum, ms) => sum + ms, 0) / rts.length)
            : null;
        setLastAvgResponseMs(avgResponseMs);

        const prevStats = summarizeReflexHistory(
            readLocalReflexRuns(activeUser?.id),
            activeDuration,
            readLegacyReflexBest(activeUser?.id)
        );
        if (finalScore > prevStats.durationBest && totalAnswered > 0) {
            setIsNewBest(true);
        }

        setPhase("summary");
        if (totalAnswered > 0) {
            victoryStopRef.current = playVictorySound(accuracy >= 85 ? 4 : 3);
        }

        if (totalAnswered === 0) {
            setRewardResult({ xpEarned: 0, diamondsEarned: 0, heartRestored: false });
            return;
        }

        // Persist detailed run (score, duration, avg response speed, missed pairs) to Supabase with safe local fallback
        saveReflexRun(activeUser?.id, {
            durationSeconds: activeDuration,
            score: finalScore,
            totalAnswered,
            totalCorrect,
            accuracy,
            bestCombo: finalBestCombo,
            avgResponseMs,
            scopeLabel: scopeLabelRef.current,
            challengeTypes: selectedKindsRef.current,
            missedPairs: missedPairsRef.current
        }).then(({ savedRun, persistedToDb }) => {
            if (savedRun) {
                setRunHistory((prev) => [savedRun, ...prev.filter((r) => r.id !== savedRun.id)].slice(0, 15));
                if (persistedToDb) setHistorySource("supabase");
            }
        }).catch(() => {});

        const balanced = calculateBalancedLessonRewards({
            lesson: { isPractice: true, xpReward: Math.max(8, Math.min(20, totalCorrect * 2)) },
            correctCount: totalCorrect,
            totalQuestions: totalAnswered,
            todayPracticeCount: activeUser?.daily_activity?.[getLocalTodayDate()]?.practiceSessions || 0
        });

        const countsAsPractice = totalAnswered >= 3;
        let heartRestored = false;
        try {
            const updated = await updateUserProgress({
                xpToAdd: balanced.xpEarned,
                diamondsToAdd: countsAsPractice ? balanced.practiceDiamonds : 0,
                practiceSessionCompleted: countsAsPractice,
                levelAttempt: {
                    level_id: "practice_reflex",
                    title: "Tall Man Rapid Reflex",
                    totalQuestions: totalAnswered,
                    isPractice: true,
                    score: totalCorrect,
                    accuracy
                }
            });
            if (countsAsPractice && (activeUser?.hearts ?? MAX_HEARTS) < MAX_HEARTS) {
                await restoreHeart(1);
                heartRestored = true;
            }
            if (updated) onCompleteUpdateRef.current?.(updated);
            setRewardResult({
                xpEarned: balanced.xpEarned,
                diamondsEarned: countsAsPractice ? balanced.practiceDiamonds : 0,
                heartRestored
            });
        } catch (err) {
            console.warn("Could not persist Rapid Reflex session:", err);
            setRewardResult({ xpEarned: balanced.xpEarned, diamondsEarned: 0, heartRestored: false });
        }
    }, []);

    useEffect(() => {
        if (phase !== "playing") return undefined;
        const id = window.setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    window.clearInterval(id);
                    finalizeRun();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => window.clearInterval(id);
    }, [phase, finalizeRun]);

    useEffect(() => {
        const onKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                playNavTapSound();
                onCloseRef.current?.();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            if (advanceTimerRef.current) {
                window.clearTimeout(advanceTimerRef.current);
                advanceTimerRef.current = null;
            }
            victoryStopRef.current?.();
        };
    }, []);

    const advanceToNextReflexPair = useCallback((prevLasaId) => {
        advanceTimerRef.current = null;
        lockedRef.current = false;
        setIsTransitioning(false);
        setRoundState(null);
        setTypedValue("");
        roundStartedAtRef.current = performance.now();
        setRoundIdx((prevIdx) => {
            if (deck.length <= 1) return prevIdx + 1;
            let step = 1;
            if (hasMultiplePairs) {
                while (step < deck.length && deck[(prevIdx + step) % deck.length]?.lasaId === prevLasaId) {
                    step += 1;
                }
            }
            return prevIdx + step;
        });
    }, [deck, hasMultiplePairs]);

    useEffect(() => {
        if (phase === "playing" && currentRound?.kind === "typing" && !isTransitioning) {
            const raf = window.requestAnimationFrame(() => {
                typingInputRef.current?.focus();
            });
            return () => window.cancelAnimationFrame(raf);
        }
        return undefined;
    }, [phase, currentRound?.id, currentRound?.kind, isTransitioning]);

    const handlePick = useCallback((isCorrect, pickedText, meta = null) => {
        if (phase !== "playing" || lockedRef.current || !currentRound) return;
        lockedRef.current = true;
        setIsTransitioning(true);
        if (advanceTimerRef.current) {
            window.clearTimeout(advanceTimerRef.current);
            advanceTimerRef.current = null;
        }
        if (roundStartedAtRef.current > 0) {
            const elapsed = Math.min(30_000, Math.max(120, Math.round(performance.now() - roundStartedAtRef.current)));
            responseTimesRef.current.push(elapsed);
        }
        answeredRef.current += 1;
        setAnswered((a) => a + 1);

        const activeLasaId = currentRound.lasaId;
        const isCaseMismatch = Boolean(meta?.isCaseMismatch);

        if (isCorrect) {
            const nextStreak = streak + 1;
            const mult = getComboMultiplier(nextStreak);
            const pts = 10 * mult;
            playStreakComboChime(nextStreak);
            correctRef.current += 1;
            scoreRef.current += pts;
            setCorrectCount((c) => c + 1);
            setStreak(nextStreak);
            setBestCombo((b) => Math.max(b, mult));
            setScore((s) => s + pts);
            setRoundState({ status: "correct", delta: pts, multiplier: mult, pickedText, isCaseMismatch: false });
            recordPracticeOutcome(`reflex_${activeLasaId}`, true, activeLasaId).catch(() => {});
            advanceTimerRef.current = window.setTimeout(() => {
                advanceToNextReflexPair(activeLasaId);
            }, 350);
        } else {
            playMatchMismatchSound();
            setStreak(0);
            const missItem = {
                lasaId: activeLasaId,
                targetName: currentRound.target?.tallManName || "",
                peerName: currentRound.peer?.tallManName || "",
                kind: currentRound.kind
            };
            if (!missedPairsRef.current.some((m) => m.lasaId === activeLasaId && m.targetName === missItem.targetName)) {
                missedPairsRef.current = [...missedPairsRef.current, missItem].slice(0, 12);
                setMissedPairs(missedPairsRef.current);
            }
            setRoundState({ status: "wrong", delta: 0, multiplier: 1, pickedText, isCaseMismatch });
            recordPracticeOutcome(`reflex_${activeLasaId}`, false, activeLasaId).catch(() => {});
            advanceTimerRef.current = window.setTimeout(() => {
                advanceToNextReflexPair(activeLasaId);
            }, isCaseMismatch ? 1100 : 650);
        }
    }, [phase, currentRound, streak, advanceToNextReflexPair]);

    // Working 1-4 keyboard shortcuts for all non-typing reflex rounds!
    useEffect(() => {
        if (phase !== "playing" || !currentRound || isTransitioning || currentRound.kind === "typing") {
            return undefined;
        }
        const onDigitKey = (event) => {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            const idx = Number(event.key) - 1;
            if (!Number.isInteger(idx) || idx < 0 || idx > 3) return;

            if (currentRound.kind === "segment") {
                const tile = currentRound.tiles?.[idx];
                if (!tile) return;
                event.preventDefault();
                handlePick(tile.isTarget, tile.text);
                return;
            }
            const choiceName = currentRound.choices?.[idx];
            if (!choiceName) return;
            event.preventDefault();
            const isRight = currentRound.kind === "partner"
                ? choiceName === currentRound.peer?.tallManName
                : choiceName === currentRound.target?.tallManName;
            handlePick(isRight, choiceName);
        };
        window.addEventListener("keydown", onDigitKey);
        return () => window.removeEventListener("keydown", onDigitKey);
    }, [phase, currentRound, isTransitioning, handlePick]);

    const startRunWithFilters = useCallback((kindsToUse = selectedKinds, dur = durationSeconds) => {
        playNavTapSound();
        if (advanceTimerRef.current) {
            window.clearTimeout(advanceTimerRef.current);
            advanceTimerRef.current = null;
        }
        victoryStopRef.current?.();
        lockedRef.current = false;
        savedRef.current = false;
        scoreRef.current = 0;
        answeredRef.current = 0;
        correctRef.current = 0;
        bestComboRef.current = 1;
        responseTimesRef.current = [];
        missedPairsRef.current = [];
        roundStartedAtRef.current = performance.now();
        const activeKinds = Array.isArray(kindsToUse) && kindsToUse.length > 0 ? kindsToUse : ALL_CHALLENGE_TYPES;
        setDeck(buildReflexDeck(scopedPairs, activeKinds));
        setSecondsLeft(dur);
        setRoundIdx(0);
        setScore(0);
        setStreak(0);
        setBestCombo(1);
        setAnswered(0);
        setCorrectCount(0);
        setMissedPairs([]);
        setLastAvgResponseMs(null);
        setTypedValue("");
        setIsTransitioning(false);
        setRoundState(null);
        setIsNewBest(false);
        setRewardResult(null);
        setShowHistoryView(false);
        setPhase("playing");
    }, [scopedPairs, selectedKinds, durationSeconds]);

    const handleResetPlay = () => {
        startRunWithFilters(selectedKinds);
    };

    const handleToggleChallengeKind = (kindId) => {
        playNavTapSound();
        setSelectedKinds((prev) => {
            const isSelected = prev.includes(kindId);
            if (isSelected && prev.length === 1) {
                setFilterWarning("Select at least 1 challenge type");
                return prev;
            }
            setFilterWarning("");
            const next = isSelected
                ? prev.filter((id) => id !== kindId)
                : ALL_CHALLENGE_TYPES.filter((id) => id === kindId || prev.includes(id));
            saveChallengeFilters(next);
            return next;
        });
    };

    const handleSelectAllChallenges = () => {
        playNavTapSound();
        setFilterWarning("");
        setSelectedKinds(ALL_CHALLENGE_TYPES);
        saveChallengeFilters(ALL_CHALLENGE_TYPES);
    };

    const handleTypingSubmit = () => {
        if (phase !== "playing" || isTransitioning || !currentRound || currentRound.kind !== "typing") return;
        const rawTyped = typedValue.trim();
        if (!rawTyped) return;
        const expected = String(currentRound.expectedSegment || "").trim();
        const fullTarget = String(currentRound.target?.tallManName || "").trim();
        const reconstructed = `${currentRound.prefix || ""}${rawTyped}${currentRound.suffix || ""}`;
        const isExactMatch = Boolean(
            (expected && rawTyped === expected) ||
            (fullTarget && (rawTyped === fullTarget || reconstructed === fullTarget))
        );
        const matchesIgnoringCase = Boolean(
            (expected && rawTyped.toLowerCase() === expected.toLowerCase()) ||
            (fullTarget && (rawTyped.toLowerCase() === fullTarget.toLowerCase() || reconstructed.toLowerCase() === fullTarget.toLowerCase()))
        );
        const isCaseMismatch = !isExactMatch && matchesIgnoringCase;
        handlePick(isExactMatch, rawTyped, { isCaseMismatch });
    };

    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;

    const modal = (
        <div className="reflex-overlay" role="dialog" aria-modal="true" aria-label="Tall Man Rapid Reflex 60-second challenge" data-testid="rapid-reflex-drill">
            <div className={`reflex-shell${phase === "setup" ? " is-setup" : ""}`}>
                {phase !== "setup" && (
                    <header className="reflex-topbar">
                        <button type="button" className="reflex-exit-btn" onClick={() => { playNavTapSound(); onClose?.(); }} aria-label="Exit Rapid Reflex">
                            <X size={20} />
                            <span>Exit</span>
                        </button>

                        <div className="reflex-timer-group">
                            <div className="reflex-timer-track" role="progressbar" aria-label="Time remaining" aria-valuenow={secondsLeft} aria-valuemin={0} aria-valuemax={durationSeconds}>
                                <span style={{ width: `${(secondsLeft / Math.max(1, durationSeconds)) * 100}%` }} />
                            </div>
                            <span className={`reflex-timer-value${secondsLeft <= 10 ? " is-urgent" : ""}`}>
                                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
                            </span>
                        </div>

                        <div className="reflex-hud-pills">
                            <span className={`reflex-combo-pill mult-${multiplier}`} data-testid="reflex-combo-pill">
                                <Flame size={14} aria-hidden="true" />
                                <span>{multiplier}x</span>
                            </span>
                            <span className="reflex-score-pill" data-testid="reflex-score-pill">
                                <Zap size={14} aria-hidden="true" />
                                <span>{score}</span>
                            </span>
                        </div>
                    </header>
                )}

                {phase === "setup" ? (
                    <main className="reflex-setup-panel duo-card" data-testid="reflex-setup-panel">
                        {showHistoryView ? (
                            <>
                                <div className="reflex-setup-header">
                                    <div className="reflex-setup-title-wrap">
                                        <span className="reflex-eyebrow">PERSONAL RUN LOG</span>
                                        <h1 className="reflex-setup-title">Recent Rapid Reflex Runs</h1>
                                        <p className="reflex-setup-sub">
                                            {historySource === "supabase"
                                                ? "Synced to your account across devices."
                                                : "Saved on this device (syncs automatically once cloud history is enabled)."}
                                        </p>
                                    </div>
                                    <div className="reflex-setup-header-controls">
                                        <button
                                            type="button"
                                            className="reflex-filter-all-btn"
                                            onClick={() => { playNavTapSound(); setShowHistoryView(false); }}
                                        >
                                            <ArrowLeft size={14} aria-hidden="true" />
                                            <span>Back to Setup</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="reflex-setup-close-btn"
                                            onClick={() => { playNavTapSound(); onClose?.(); }}
                                            aria-label="Close Rapid Reflex setup"
                                        >
                                            <X size={18} aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                {runHistory.length === 0 ? (
                                    <div className="reflex-history-empty">
                                        <History size={28} aria-hidden="true" />
                                        <p>No completed drills yet — finish your first sprint to track score, speed, and missed pairs!</p>
                                    </div>
                                ) : (
                                    <div className="reflex-history-list" data-testid="reflex-history-list">
                                        {runHistory.slice(0, 8).map((run) => (
                                            <article key={run.id} className="reflex-history-row">
                                                <div className="reflex-history-main">
                                                    <span className="reflex-history-dur">{run.durationSeconds}s</span>
                                                    <strong>{run.score} pts</strong>
                                                    <span className="reflex-history-meta">
                                                        {run.accuracy}% ({run.totalCorrect}/{run.totalAnswered})
                                                        {run.avgResponseMs ? ` · ${(run.avgResponseMs / 1000).toFixed(1)}s/Q` : ""}
                                                    </span>
                                                </div>
                                                <div className="reflex-history-right">
                                                    {run.missedPairs.length > 0 && (
                                                        <span className="reflex-history-miss-pill">
                                                            {run.missedPairs.length} missed
                                                        </span>
                                                    )}
                                                    <span className="reflex-history-date">{formatHistoryDate(run.createdAt)}</span>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}

                                <div className="reflex-setup-actions">
                                    <button
                                        type="button"
                                        className="duo-button duo-button-secondary"
                                        onClick={() => { playNavTapSound(); setShowHistoryView(false); }}
                                    >
                                        <ArrowLeft size={15} aria-hidden="true" />
                                        <span>Back to Setup</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="duo-button duo-button-primary"
                                        onClick={() => startRunWithFilters(selectedKinds, durationSeconds)}
                                    >
                                        <Zap size={17} aria-hidden="true" />
                                        <span>START {durationSeconds}-SECOND DRILL</span>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="reflex-setup-header">
                                    <div className="reflex-setup-title-wrap">
                                        <span className="reflex-eyebrow">TALL MAN RAPID REFLEX</span>
                                        <h1 className="reflex-setup-title">Choose Challenge Types &amp; Scope</h1>
                                        <p className="reflex-setup-sub">
                                            Pick your Tall Man formats and unlocked scope ({activeScopeLabel} · {scopedPairs.length} pairs).
                                        </p>
                                    </div>
                                    <div className="reflex-setup-header-controls">
                                        <button
                                            type="button"
                                            data-testid="reflex-history-btn"
                                            className="reflex-filter-all-btn"
                                            onClick={() => { playNavTapSound(); setShowHistoryView(true); }}
                                        >
                                            <History size={14} aria-hidden="true" />
                                            <span>History{historyStats.totalRuns > 0 ? ` (${historyStats.totalRuns})` : ""}</span>
                                        </button>
                                        <button
                                            type="button"
                                            data-testid="reflex-filter-all"
                                            aria-pressed={selectedKinds.length === ALL_CHALLENGE_TYPES.length}
                                            className={`reflex-filter-all-btn${selectedKinds.length === ALL_CHALLENGE_TYPES.length ? " is-active" : ""}`}
                                            onClick={handleSelectAllChallenges}
                                        >
                                            <Check size={14} aria-hidden="true" />
                                            <span>All Challenges</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="reflex-setup-close-btn"
                                            onClick={() => { playNavTapSound(); onClose?.(); }}
                                            aria-label="Close Rapid Reflex setup"
                                        >
                                            <X size={18} aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                <PracticeScopeSelector
                                    scope={practiceScope}
                                    zoneValue={scopeZone}
                                    stageValue={scopeStage}
                                    pairCount={scopedPairs.length}
                                    onChangeZone={setScopeZone}
                                    onChangeStage={setScopeStage}
                                />

                                <div className="reflex-filter-grid" role="group" aria-label="Select Tall Man Rapid Reflex challenge formats">
                                    {CHALLENGE_TYPE_OPTIONS.map((opt) => {
                                        const isActive = selectedKinds.includes(opt.id);
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                role="switch"
                                                data-testid={`reflex-filter-${opt.id}`}
                                                aria-checked={isActive}
                                                className={`reflex-filter-chip${isActive ? " is-active" : ""}`}
                                                onClick={() => handleToggleChallengeKind(opt.id)}
                                            >
                                                <span className="reflex-filter-chip-top">
                                                    <strong>{opt.label}</strong>
                                                    <span className={`reflex-block-switch${isActive ? " is-on" : ""}`} aria-hidden="true">
                                                        <span className="reflex-block-switch-label">{isActive ? "ON" : "OFF"}</span>
                                                        <span className="reflex-block-switch-thumb" />
                                                    </span>
                                                </span>
                                                <span className="reflex-filter-desc">{opt.example}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {filterWarning && (
                                    <p className="reflex-filter-warning" data-testid="reflex-filter-min-warning" role="status">
                                        {filterWarning}
                                    </p>
                                )}

                                {/* Compact Single-Row Duration + Personal Target + Scoring Bar */}
                                <div className="reflex-scoring-box" data-testid="reflex-scoring-summary">
                                    <div className="reflex-duration-group" role="group" aria-label="Choose drill duration">
                                        <Clock size={13} aria-hidden="true" />
                                        {DURATION_OPTIONS.map((sec) => (
                                            <button
                                                key={sec}
                                                type="button"
                                                data-testid={`reflex-duration-${sec}`}
                                                aria-pressed={durationSeconds === sec}
                                                className={`reflex-duration-pill${durationSeconds === sec ? " is-active" : ""}`}
                                                onClick={() => { playNavTapSound(); setDurationSeconds(sec); }}
                                            >
                                                {sec}s
                                            </button>
                                        ))}
                                    </div>
                                    <ul className="reflex-scoring-chips" aria-label="Personal best and drill rules">
                                        <li className="reflex-scoring-chip is-best">
                                            <Trophy size={12} aria-hidden="true" />
                                            <span>Best ({durationSeconds}s): {personalBest}</span>
                                        </li>
                                        {historyStats.avgResponseMs && (
                                            <li className="reflex-scoring-chip">Avg {historyStats.avgResponseLabel}</li>
                                        )}
                                        <li className="reflex-scoring-chip">Keys 1–4</li>
                                        <li className="reflex-scoring-chip is-safe">No Hearts lost</li>
                                    </ul>
                                </div>

                                <div className="reflex-setup-actions">
                                    <button
                                        type="button"
                                        data-testid="reflex-setup-cancel-btn"
                                        className="duo-button duo-button-secondary"
                                        onClick={() => { playNavTapSound(); onClose?.(); }}
                                    >
                                        <span>Cancel</span>
                                    </button>
                                    <button
                                        type="button"
                                        data-testid="reflex-launch-run-btn"
                                        className="duo-button duo-button-primary"
                                        onClick={() => startRunWithFilters(selectedKinds, durationSeconds)}
                                    >
                                        <Zap size={17} aria-hidden="true" />
                                        <span>START {durationSeconds}-SECOND DRILL</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </main>
                ) : phase === "playing" && currentRound ? (
                    <main
                        className="reflex-stage"
                        data-reflex-round-id={currentRound.id}
                        data-reflex-pair-id={currentRound.lasaId}
                        data-reflex-kind={currentRound.kind}
                        data-transitioning={isTransitioning ? "true" : "false"}
                    >
                        <div className="reflex-meta-strip">
                            <span className="reflex-scope-badge">{activeScopeLabel}</span>
                            <span className="reflex-streak-note">In a row: {streak} · Best: {personalBest}</span>
                        </div>

                        <section className={`reflex-pair-banner duo-card${roundState ? ` is-${roundState.status}` : ""}`}>
                            <div className="reflex-pair-drug is-target">
                                <span className="reflex-pair-role">
                                    {currentRound.kind === "spelling" ? "STANDARD NAME" : "TARGET"}
                                </span>
                                {currentRound.kind === "spelling" || currentRound.kind === "segment" ? (
                                    <strong>
                                        {roundState ? (
                                            <TallManText name={currentRound.target.tallManName} />
                                        ) : (
                                            currentRound.target.tallManName.toLowerCase()
                                        )}
                                    </strong>
                                ) : currentRound.kind === "typing" ? (
                                    <strong>
                                        {roundState ? (
                                            <TallManText name={currentRound.target.tallManName} />
                                        ) : (
                                            <span>{currentRound.prefix}____{currentRound.suffix}</span>
                                        )}
                                    </strong>
                                ) : (
                                    <strong><TallManText name={currentRound.target.tallManName} /></strong>
                                )}
                            </div>
                            <span className="reflex-pair-vs" aria-hidden="true">↔</span>
                            <div className="reflex-pair-drug">
                                <span className="reflex-pair-role">LOOK-ALIKE</span>
                                {currentRound.kind === "partner" && !roundState ? (
                                    <strong className="reflex-masked-partner" aria-label="Hidden partner until answered">? ? ?</strong>
                                ) : (currentRound.kind === "spelling" || currentRound.kind === "segment") && !roundState ? (
                                    <strong>{currentRound.peer.tallManName.toLowerCase()}</strong>
                                ) : (
                                    <strong><TallManText name={currentRound.peer.tallManName} /></strong>
                                )}
                            </div>
                            {roundState?.status === "correct" && (
                                <span className="reflex-score-pop" role="status">+{roundState.delta} {roundState.multiplier > 1 ? `· ${roundState.multiplier}× BONUS!` : ""}</span>
                            )}
                        </section>

                        {currentRound.kind === "segment" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">TML SEGMENT SPOT</p>
                                <h2 className="reflex-prompt-title">
                                    Tap the distinguishing Tall Man segment in{" "}
                                    <span className="reflex-target-name">
                                        {roundState ? <TallManText name={currentRound.target.tallManName} /> : currentRound.target.tallManName.toLowerCase()}
                                    </span>
                                </h2>
                                <div className="reflex-tiles-row">
                                    {currentRound.tiles.map((tile, idx) => {
                                        const isPicked = roundState?.pickedText === tile.text;
                                        const revealTarget = roundState?.status === "wrong" && tile.isTarget;
                                        return (
                                            <button
                                                key={`${currentRound.id}:${tile.id}`}
                                                type="button"
                                                disabled={isTransitioning}
                                                data-reflex-correct={tile.isTarget ? "true" : "false"}
                                                className={`reflex-tile-btn${isPicked && roundState?.status === "correct" ? " is-correct" : ""}${isPicked && roundState?.status === "wrong" ? " is-wrong" : ""}${revealTarget ? " is-reveal" : ""}`}
                                                onClick={() => handlePick(tile.isTarget, tile.text)}
                                            >
                                                <span className="reflex-choice-key">{idx + 1}</span>
                                                <span>{tile.text}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {currentRound.kind === "spelling" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">OFFICIAL TALL MAN SPELLING</p>
                                <h2 className="reflex-prompt-title">
                                    Pick the official Tall Man spelling for <span className="reflex-target-name">{currentRound.target.tallManName.toLowerCase()}</span>
                                </h2>
                                <div className="reflex-choices-row">
                                    {currentRound.choices.map((choiceName, idx) => {
                                        const isRight = choiceName === currentRound.target.tallManName;
                                        const isPicked = roundState?.pickedText === choiceName;
                                        const reveal = roundState?.status === "wrong" && isRight;
                                        return (
                                            <button
                                                key={`${currentRound.id}:sp:${idx}`}
                                                type="button"
                                                disabled={isTransitioning}
                                                data-reflex-correct={isRight ? "true" : "false"}
                                                className={`reflex-choice-btn${isPicked && roundState?.status === "correct" ? " is-correct" : ""}${isPicked && roundState?.status === "wrong" ? " is-wrong" : ""}${reveal ? " is-reveal" : ""}`}
                                                onClick={() => handlePick(isRight, choiceName)}
                                            >
                                                <span className="reflex-choice-key">{idx + 1}</span>
                                                <span className="reflex-choice-label">
                                                    <TallManText name={choiceName} />
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {currentRound.kind === "lowercase_spot" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">ALL-LOWERCASE BASELINE</p>
                                <h2 className="reflex-prompt-title">
                                    Which partner stays all-lowercase (no Tall Man capitals)?
                                </h2>
                                <div className="reflex-choices-row">
                                    {currentRound.choices.map((choiceName, idx) => {
                                        const isRight = choiceName === currentRound.target.tallManName;
                                        const isPicked = roundState?.pickedText === choiceName;
                                        const reveal = roundState?.status === "wrong" && isRight;
                                        return (
                                            <button
                                                key={`${currentRound.id}:low:${idx}`}
                                                type="button"
                                                disabled={isTransitioning}
                                                data-reflex-correct={isRight ? "true" : "false"}
                                                className={`reflex-choice-btn${isPicked && roundState?.status === "correct" ? " is-correct" : ""}${isPicked && roundState?.status === "wrong" ? " is-wrong" : ""}${reveal ? " is-reveal" : ""}`}
                                                onClick={() => handlePick(isRight, choiceName)}
                                            >
                                                <span className="reflex-choice-key">{idx + 1}</span>
                                                <span className="reflex-choice-label">
                                                    <TallManText name={choiceName} />
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {currentRound.kind === "partner" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">LOOK-ALIKE PARTNER</p>
                                <h2 className="reflex-prompt-title">
                                    Which medication is the look-alike partner of <span className="reflex-target-name">{currentRound.target.tallManName}</span>?
                                </h2>
                                <div className="reflex-choices-row">
                                    {currentRound.choices.map((choiceName, idx) => {
                                        const isRight = choiceName === currentRound.peer.tallManName;
                                        const isPicked = roundState?.pickedText === choiceName;
                                        const reveal = roundState?.status === "wrong" && isRight;
                                        return (
                                            <button
                                                key={`${currentRound.id}:pt:${idx}`}
                                                type="button"
                                                disabled={isTransitioning}
                                                data-reflex-correct={isRight ? "true" : "false"}
                                                className={`reflex-choice-btn${isPicked && roundState?.status === "correct" ? " is-correct" : ""}${isPicked && roundState?.status === "wrong" ? " is-wrong" : ""}${reveal ? " is-reveal" : ""}`}
                                                onClick={() => handlePick(isRight, choiceName)}
                                            >
                                                <span className="reflex-choice-key">{idx + 1}</span>
                                                <span className="reflex-choice-label">
                                                    {roundState && isRight ? (
                                                        getDistinguishingSegments(choiceName, currentRound.target.tallManName).map((s, sIdx) =>
                                                            s.isDiff ? <strong key={sIdx} className="tallman-highlight">{s.text}</strong> : <span key={sIdx}>{s.text}</span>
                                                        )
                                                    ) : (
                                                        <TallManText name={choiceName} />
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {currentRound.kind === "typing" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">TYPING CHALLENGE</p>
                                <h2 className="reflex-prompt-title">
                                    Type the missing Tall Man letters:
                                </h2>
                                <div className="reflex-typing-frame">
                                    {currentRound.prefix && (
                                        <span className="reflex-typing-affix">{currentRound.prefix}</span>
                                    )}
                                    <input
                                        ref={typingInputRef}
                                        type="text"
                                        data-testid="reflex-typing-input"
                                        data-reflex-expected={currentRound.expectedSegment}
                                        value={typedValue}
                                        disabled={isTransitioning}
                                        maxLength={MAX_TYPING_ANSWER_LENGTH}
                                        onChange={(e) => setTypedValue(e.target.value.slice(0, MAX_TYPING_ANSWER_LENGTH))}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleTypingSubmit();
                                            }
                                        }}
                                        placeholder="____"
                                        aria-label="Missing Tall Man uppercase letters"
                                        className={`reflex-typing-input${roundState?.status === "correct" ? " is-correct" : ""}${roundState?.status === "wrong" ? " is-wrong" : ""}`}
                                        style={{ "--reflex-seg-len": Math.max(4, (currentRound.expectedSegment || "").length + 1) }}
                                        autoComplete="off"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                        spellCheck={false}
                                    />
                                    {currentRound.suffix && (
                                        <span className="reflex-typing-affix">{currentRound.suffix}</span>
                                    )}
                                </div>
                                <p className="reflex-typing-hint">Use Shift or Caps Lock — exact capitalization counts</p>
                                {roundState?.status === "wrong" ? (
                                    <div className="reflex-typing-reveal" role="status" data-testid={roundState.isCaseMismatch ? "reflex-case-mismatch-hint" : undefined}>
                                        {roundState.isCaseMismatch && (
                                            <p className="reflex-typing-case-note">
                                                Right spelling, wrong Tall Man capitalization — capitalize the distinguishing letters!
                                            </p>
                                        )}
                                        <p>
                                            Expected: <strong>{currentRound.expectedSegment}</strong> ·{" "}
                                            <TallManText name={currentRound.target.tallManName} />
                                        </p>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        data-testid="reflex-typing-submit"
                                        className="duo-button duo-button-primary reflex-typing-submit-btn"
                                        disabled={isTransitioning || !typedValue.trim()}
                                        onClick={handleTypingSubmit}
                                    >
                                        <span>SUBMIT</span>
                                    </button>
                                )}
                            </section>
                        )}

                        {answered >= 1 && (
                            <div className="reflex-bottom-actions">
                                <button type="button" className="reflex-finish-early-btn" onClick={finalizeRun}>
                                    Finish Round Now
                                </button>
                            </div>
                        )}
                    </main>
                ) : (
                    <main className="reflex-summary duo-card" data-testid="rapid-reflex-summary">
                        {answered > 0 && <ConfettiBurst active />}
                        <img src={getPillyAsset("celebrating")} alt="Pilly celebrating" width={88} height={88} className="reflex-summary-pilly" />
                        <span className="reflex-summary-eyebrow">RAPID REFLEX COMPLETE</span>
                        <h1>{isNewBest ? "New Personal Best!" : `${score} Points`}</h1>
                        <p className="reflex-summary-sub">{activeScopeLabel} · {accuracy}% accuracy ({correctCount}/{answered})</p>

                        <div className="reflex-summary-grid">
                            <div><strong>{score}</strong><span>Score</span></div>
                            <div><strong>{Math.max(personalBest, score)}</strong><span>Best ({durationSeconds}s)</span></div>
                            <div><strong>{lastAvgResponseMs ? `${(lastAvgResponseMs / 1000).toFixed(1)}s` : `${bestCombo}x`}</strong><span>{lastAvgResponseMs ? "Avg / Question" : "Top Combo"}</span></div>
                            <div><strong>+{rewardResult?.xpEarned ?? 0}</strong><span>XP Earned</span></div>
                        </div>

                        {/* Actionable Missed-Pairs Review Strip (Shows exact confusable pairs that tripped you up!) */}
                        {missedPairs.length > 0 ? (
                            <section className="reflex-missed-review" data-testid="reflex-missed-review" aria-label="Pairs missed in this run">
                                <span className="reflex-missed-heading">
                                    Pairs to Review ({missedPairs.length})
                                </span>
                                <div className="reflex-missed-chips">
                                    {missedPairs.map((pair) => (
                                        <span key={`${pair.lasaId}:${pair.targetName}`} className="reflex-missed-chip">
                                            <TallManText name={pair.targetName} />
                                            {pair.peerName && (
                                                <>
                                                    <span className="reflex-missed-vs" aria-hidden="true">↔</span>
                                                    <TallManText name={pair.peerName} />
                                                </>
                                            )}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        ) : answered > 0 ? (
                            <p className="reflex-flawless-note">
                                <Check size={15} aria-hidden="true" />
                                <span>Flawless run — zero pairs missed!</span>
                            </p>
                        ) : null}

                        {(rewardResult?.diamondsEarned > 0 || rewardResult?.heartRestored) && (
                            <div className="reflex-reward-strip">
                                {rewardResult.diamondsEarned > 0 && (
                                    <span><AppIcon name="diamond" size={14} /> +{rewardResult.diamondsEarned} Diamonds</span>
                                )}
                                {rewardResult.heartRestored && (
                                    <span><Check size={14} /> +1 Heart Restored</span>
                                )}
                            </div>
                        )}

                        <div className="reflex-summary-actions">
                            <button type="button" className="duo-button duo-button-primary" onClick={handleResetPlay}>
                                <RotateCcw size={16} />
                                <span>Play Again</span>
                            </button>
                            <button
                                type="button"
                                className="duo-button duo-button-secondary"
                                onClick={() => {
                                    playNavTapSound();
                                    setPhase("setup");
                                }}
                            >
                                <span>Change Modes</span>
                            </button>
                            <button type="button" className="duo-button duo-button-secondary" onClick={() => { playNavTapSound(); onClose?.(); }}>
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
