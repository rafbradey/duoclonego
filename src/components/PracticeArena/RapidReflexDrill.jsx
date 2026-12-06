import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Flame, RotateCcw, Trophy, X, Zap } from "lucide-react";
import lasaPairsRaw from "../../data/lasaPairs.json";
import AppIcon from "../icons/AppIcon.jsx";
import ConfettiBurst from "../ConfettiBurst/ConfettiBurst.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { getDistinguishingSegments, buildWarmupTiles } from "../../utils/orthographicDiff.js";
import { decomposeTallMan } from "../../services/questionGenerator.js";
import { calculateBalancedLessonRewards } from "../../services/lessonEngine.js";
import { getLocalTodayDate } from "../../services/streakService.js";
import { MAX_HEARTS, restoreHeart, updateUserProgress } from "../../services/userService.js";
import { recordPracticeOutcome } from "../../services/practiceService.js";
import { playVictorySound } from "../../utils/celebrationEffects.js";
import { playMatchMismatchSound, playNavTapSound, playStreakComboChime } from "../../utils/uiSfx.js";
import "./RapidReflexDrill.css";

const DURATION_SECONDS = 60;
const REFLEX_FILTER_STORAGE_KEY = "lasa_reflex_challenge_filters";
const CHALLENGE_TYPE_OPTIONS = [
    {
        id: "segment",
        label: "TML Segment Spot",
        example: "Tap the distinguishing Tall Man letters, e.g., hydr vs. ALAZINE"
    },
    {
        id: "spelling",
        label: "Multiple Choice Spelling",
        example: "Pick the official Tall Man spelling among look-alike distractors"
    },
    {
        id: "typing",
        label: "Typing Challenge",
        example: "Type the missing Tall Man letters—auto-uppercased with Enter submit"
    },
    {
        id: "partner",
        label: "Look-Alike Partner Match",
        example: "Pick the confusable look-alike partner for the target drug"
    }
];
const ALL_CHALLENGE_TYPES = CHALLENGE_TYPE_OPTIONS.map((opt) => opt.id);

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

const pairsByNormId = new Map(
    (lasaPairsRaw.pairs || []).map((p) => [String(p.id).toLowerCase().replace("-", "_"), p])
);

function getComboMultiplier(streak) {
    if (streak >= 9) return 4;
    if (streak >= 6) return 3;
    if (streak >= 3) return 2;
    return 1;
}

function getBestScoreKey(userId) {
    return `lasa_rapid_reflex_best_${userId || "guest"}`;
}

function readBestScore(userId) {
    try {
        return Math.max(0, Number(localStorage.getItem(getBestScoreKey(userId)) || 0) || 0);
    } catch {
        return 0;
    }
}

function shuffleList(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

const ALL_CANONICAL_DRUG_NAMES = Array.from(
    new Set(
        (lasaPairsRaw.pairs || []).flatMap((p) => [
            p.drugA?.tallManName,
            p.drugB?.tallManName
        ].filter(Boolean))
    )
);

function buildFallbackCapVariant(tallManName) {
    const lower = String(tallManName || "").toLowerCase();
    if (lower.length < 4) return tallManName.toUpperCase();
    const alt1 = lower.slice(0, 3).toUpperCase() + lower.slice(3);
    if (alt1 !== tallManName) return alt1;
    return lower.slice(0, lower.length - 3) + lower.slice(lower.length - 3).toUpperCase();
}

function resolveTypingPromptParts(targetTallMan, peerTallMan) {
    const decomp = decomposeTallMan(targetTallMan);
    if (decomp?.expectedSegment && /[A-Z]{2,}/.test(decomp.expectedSegment) && (decomp.prefix || decomp.suffix)) {
        return decomp;
    }
    const diffSeg = getDistinguishingSegments(targetTallMan, peerTallMan).find((s) => s.isDiff);
    if (diffSeg?.text && /[A-Z]/.test(diffSeg.text)) {
        const idx = targetTallMan.indexOf(diffSeg.text);
        if (idx >= 0) {
            const prefix = targetTallMan.slice(0, idx);
            const suffix = targetTallMan.slice(idx + diffSeg.text.length);
            if (prefix || suffix) {
                return { prefix, expectedSegment: diffSeg.text, suffix };
            }
        }
    }
    return null;
}

function buildReflexDeck(scopedPairs = [], enabledKinds = ALL_CHALLENGE_TYPES) {
    const kindSet = new Set(Array.isArray(enabledKinds) && enabledKinds.length > 0 ? enabledKinds : ALL_CHALLENGE_TYPES);
    const records = (scopedPairs || [])
        .map((entry) => pairsByNormId.get(String(entry.id || "").toLowerCase().replace("-", "_")))
        .filter(Boolean);
    const source = records.length > 0 ? records : (lasaPairsRaw.pairs || []);
    const rounds = [];

    source.forEach((pair, idx) => {
        const sides = [
            { target: pair.drugA, peer: pair.drugB, rawDistractors: pair.tallManDistractorsA || [] },
            { target: pair.drugB, peer: pair.drugA, rawDistractors: pair.tallManDistractorsB || [] }
        ];
        for (const { target, peer, rawDistractors } of sides) {
            if (!target?.tallManName || !peer?.tallManName) continue;

            // 1. TML Segment Spot
            if (kindSet.has("segment")) {
                const tiles = buildWarmupTiles(target.tallManName, peer.tallManName);
                rounds.push({
                    id: `${pair.id}_seg_${target.genericName}_${idx}`,
                    lasaId: pair.id,
                    kind: "segment",
                    target,
                    peer,
                    tiles,
                    riskSummary: pair.riskSummary
                });
            }

            // 2. Multiple Choice Spelling
            if (kindSet.has("spelling")) {
                const spellingSet = [target.tallManName];
                const preferredCapWrong = rawDistractors.find((d) => d && !spellingSet.includes(d));
                spellingSet.push(preferredCapWrong || buildFallbackCapVariant(target.tallManName));
                if (!spellingSet.includes(peer.tallManName)) {
                    spellingSet.push(peer.tallManName);
                } else {
                    const extraCapWrong = rawDistractors.find((d) => d && !spellingSet.includes(d))
                        || `${target.tallManName.toUpperCase()}`;
                    spellingSet.push(extraCapWrong);
                }
                rounds.push({
                    id: `${pair.id}_spell_${target.genericName}_${idx}`,
                    lasaId: pair.id,
                    kind: "spelling",
                    target,
                    peer,
                    choices: shuffleList(spellingSet.slice(0, 3)),
                    riskSummary: pair.riskSummary
                });
            }

            // 3. Look-Alike Partner Match
            if (kindSet.has("partner")) {
                const partnerChoices = [peer.tallManName];
                const partnerPool = shuffleList([
                    ...(pair.distractors || []),
                    ...ALL_CANONICAL_DRUG_NAMES
                ]);
                for (const candidate of partnerPool) {
                    if (partnerChoices.length >= 3) break;
                    if (
                        candidate &&
                        candidate.toLowerCase() !== target.tallManName.toLowerCase() &&
                        !partnerChoices.some((existing) => existing.toLowerCase() === candidate.toLowerCase())
                    ) {
                        partnerChoices.push(candidate);
                    }
                }
                rounds.push({
                    id: `${pair.id}_partner_${target.genericName}_${idx}`,
                    lasaId: pair.id,
                    kind: "partner",
                    target,
                    peer,
                    choices: shuffleList(partnerChoices.slice(0, 3)),
                    riskSummary: pair.riskSummary
                });
            }

            // 4. Typing Challenge
            if (kindSet.has("typing")) {
                const decomp = resolveTypingPromptParts(target.tallManName, peer.tallManName);
                if (decomp?.expectedSegment && /[A-Z]/.test(decomp.expectedSegment)) {
                    rounds.push({
                        id: `${pair.id}_type_${target.genericName}_${idx}`,
                        lasaId: pair.id,
                        kind: "typing",
                        target,
                        peer,
                        prefix: decomp.prefix,
                        expectedSegment: decomp.expectedSegment.toUpperCase(),
                        suffix: decomp.suffix,
                        riskSummary: pair.riskSummary
                    });
                }
            }
        }
    });

    // Edge-case fallback if a tiny pool had typing-only and neither side had canonical capitals
    if (rounds.length === 0 && kindSet.has("typing") && source.length > 0) {
        source.forEach((pair, idx) => {
            if (!pair?.drugA?.tallManName || !pair?.drugB?.tallManName) return;
            const seg = pair.drugA.tallManName.slice(0, Math.min(4, pair.drugA.tallManName.length));
            rounds.push({
                id: `${pair.id}_type_fb_${idx}`,
                lasaId: pair.id,
                kind: "typing",
                target: pair.drugA,
                peer: pair.drugB,
                prefix: "",
                expectedSegment: seg.toUpperCase(),
                suffix: pair.drugA.tallManName.slice(seg.length),
                riskSummary: pair.riskSummary
            });
        });
    }

    const shuffled = shuffleList(rounds);

    // Spread rounds so adjacent cards never repeat the same pair when >= 2 distinct pairs exist
    const distinctPairs = new Set(shuffled.map((r) => r.lasaId)).size;
    if (distinctPairs >= 2 && shuffled.length > 2) {
        const arranged = [];
        const remaining = [...shuffled];
        while (remaining.length > 0) {
            const lastId = arranged.length > 0 ? arranged[arranged.length - 1].lasaId : null;
            const pickIdx = remaining.findIndex((item) => item.lasaId !== lastId);
            const chosenIdx = pickIdx !== -1 ? pickIdx : 0;
            arranged.push(remaining.splice(chosenIdx, 1)[0]);
        }
        return arranged;
    }

    return shuffled;
}

export default function RapidReflexDrill({ pairs = [], scopeLabel = "All Zones", user = null, onClose, onCompleteUpdate }) {
    const [selectedKinds, setSelectedKinds] = useState(() => readSavedChallengeFilters());
    const [filterWarning, setFilterWarning] = useState("");
    const [deck, setDeck] = useState(() => buildReflexDeck(pairs, readSavedChallengeFilters()));
    const [secondsLeft, setSecondsLeft] = useState(DURATION_SECONDS);
    const [roundIdx, setRoundIdx] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [bestCombo, setBestCombo] = useState(1);
    const [answered, setAnswered] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [typedValue, setTypedValue] = useState("");
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [roundState, setRoundState] = useState(null); // { status: "correct"|"wrong", delta, multiplier, pickedText }
    const [phase, setPhase] = useState("setup"); // "setup" | "playing" | "summary"
    const [personalBest, setPersonalBest] = useState(() => readBestScore(user?.id));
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
    const userRef = useRef(user);
    const onCloseRef = useRef(onClose);
    const onCompleteUpdateRef = useRef(onCompleteUpdate);

    useEffect(() => {
        userRef.current = user;
        onCloseRef.current = onClose;
        onCompleteUpdateRef.current = onCompleteUpdate;
    }, [user, onClose, onCompleteUpdate]);

    useEffect(() => {
        scoreRef.current = score;
        answeredRef.current = answered;
        correctRef.current = correctCount;
    }, [score, answered, correctCount]);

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
        const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

        const prevBest = readBestScore(activeUser?.id);
        if (finalScore > prevBest) {
            setPersonalBest(finalScore);
            setIsNewBest(true);
            try {
                localStorage.setItem(getBestScoreKey(activeUser?.id), String(finalScore));
            } catch { /* ignore storage quota */ }
        }

        setPhase("summary");
        if (totalAnswered > 0) {
            victoryStopRef.current = playVictorySound(accuracy >= 85 ? 4 : 3);
        }

        if (totalAnswered === 0) {
            setRewardResult({ xpEarned: 0, diamondsEarned: 0, heartRestored: false });
            return;
        }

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

    const handlePick = useCallback((isCorrect, pickedText) => {
        if (phase !== "playing" || lockedRef.current || !currentRound) return;
        lockedRef.current = true;
        setIsTransitioning(true);
        if (advanceTimerRef.current) {
            window.clearTimeout(advanceTimerRef.current);
            advanceTimerRef.current = null;
        }
        answeredRef.current += 1;
        setAnswered((a) => a + 1);

        const activeLasaId = currentRound.lasaId;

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
            setRoundState({ status: "correct", delta: pts, multiplier: mult, pickedText });
            recordPracticeOutcome(`reflex_${activeLasaId}`, true, activeLasaId).catch(() => {});
            advanceTimerRef.current = window.setTimeout(() => {
                advanceToNextReflexPair(activeLasaId);
            }, 350);
        } else {
            playMatchMismatchSound();
            setStreak(0);
            setRoundState({ status: "wrong", delta: 0, multiplier: 1, pickedText });
            recordPracticeOutcome(`reflex_${activeLasaId}`, false, activeLasaId).catch(() => {});
            advanceTimerRef.current = window.setTimeout(() => {
                advanceToNextReflexPair(activeLasaId);
            }, 650);
        }
    }, [phase, currentRound, streak, advanceToNextReflexPair]);

    const startRunWithFilters = useCallback((kindsToUse = selectedKinds) => {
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
        const activeKinds = Array.isArray(kindsToUse) && kindsToUse.length > 0 ? kindsToUse : ALL_CHALLENGE_TYPES;
        setDeck(buildReflexDeck(pairs, activeKinds));
        setSecondsLeft(DURATION_SECONDS);
        setRoundIdx(0);
        setScore(0);
        setStreak(0);
        setBestCombo(1);
        setAnswered(0);
        setCorrectCount(0);
        setTypedValue("");
        setIsTransitioning(false);
        setRoundState(null);
        setIsNewBest(false);
        setRewardResult(null);
        setPhase("playing");
    }, [pairs, selectedKinds]);

    const handleResetPlay = () => {
        startRunWithFilters(selectedKinds);
    };

    const handleToggleChallengeKind = (kindId) => {
        playNavTapSound();
        const isSelected = selectedKinds.includes(kindId);
        if (isSelected && selectedKinds.length === 1) {
            setFilterWarning("Select at least 1 challenge type");
            return;
        }
        setFilterWarning("");
        const next = isSelected
            ? selectedKinds.filter((id) => id !== kindId)
            : ALL_CHALLENGE_TYPES.filter((id) => id === kindId || selectedKinds.includes(id));
        setSelectedKinds(next);
        saveChallengeFilters(next);
    };

    const handleSelectAllChallenges = () => {
        playNavTapSound();
        setFilterWarning("");
        setSelectedKinds(ALL_CHALLENGE_TYPES);
        saveChallengeFilters(ALL_CHALLENGE_TYPES);
    };

    const handleTypingSubmit = () => {
        if (phase !== "playing" || isTransitioning || !currentRound || currentRound.kind !== "typing") return;
        const normalized = typedValue.trim().toUpperCase();
        if (!normalized) return;
        const expected = String(currentRound.expectedSegment || "").toUpperCase();
        handlePick(normalized === expected, normalized);
    };

    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;

    const modal = (
        <div className="reflex-overlay" role="dialog" aria-modal="true" aria-label="Tall Man Rapid Reflex 60-second challenge" data-testid="rapid-reflex-drill">
            <div className="reflex-shell">
                <header className="reflex-topbar">
                    <button type="button" className="reflex-exit-btn" onClick={() => { playNavTapSound(); onClose?.(); }} aria-label="Exit Rapid Reflex">
                        <X size={20} />
                        <span>Exit</span>
                    </button>

                    <div className="reflex-timer-group">
                        <div className="reflex-timer-track" role="progressbar" aria-label="Time remaining" aria-valuenow={secondsLeft} aria-valuemin={0} aria-valuemax={DURATION_SECONDS}>
                            <span style={{ width: `${(secondsLeft / DURATION_SECONDS) * 100}%` }} />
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

                {phase === "setup" ? (
                    <main className="reflex-setup-panel duo-card" data-testid="reflex-setup-panel">
                        <div className="reflex-setup-header">
                            <div>
                                <span className="reflex-eyebrow">TALL MAN RAPID REFLEX</span>
                                <h1 className="reflex-setup-title">Choose Challenge Types</h1>
                                <p className="reflex-setup-sub">
                                    Pick the Tall Man discrimination drills for your 60-second sprint ({scopeLabel} · {pairs.length || lasaPairsRaw.pairs?.length || 50} pairs).
                                </p>
                            </div>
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
                        </div>

                        <div className="reflex-filter-grid" role="group" aria-label="Select Tall Man Rapid Reflex challenge formats">
                            {CHALLENGE_TYPE_OPTIONS.map((opt) => {
                                const isActive = selectedKinds.includes(opt.id);
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        data-testid={`reflex-filter-${opt.id}`}
                                        aria-pressed={isActive}
                                        className={`reflex-filter-chip${isActive ? " is-active" : ""}`}
                                        onClick={() => handleToggleChallengeKind(opt.id)}
                                    >
                                        <span className="reflex-filter-chip-top">
                                            <strong>{opt.label}</strong>
                                            <span className="reflex-filter-check" aria-hidden="true">
                                                {isActive && <Check size={13} strokeWidth={3} />}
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
                                onClick={() => startRunWithFilters(selectedKinds)}
                            >
                                <Zap size={17} aria-hidden="true" />
                                <span>LAUNCH 60S RUN</span>
                            </button>
                        </div>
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
                            <span className="reflex-scope-badge">{scopeLabel}</span>
                            <span className="reflex-streak-note">Streak: {streak} · Best: {personalBest}</span>
                        </div>

                        <section className={`reflex-pair-banner duo-card${roundState ? ` is-${roundState.status}` : ""}`}>
                            <div className="reflex-pair-drug is-target">
                                <span className="reflex-pair-role">
                                    {currentRound.kind === "spelling" ? "STANDARD NAME" : "TARGET"}
                                </span>
                                {currentRound.kind === "spelling" ? (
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
                                ) : currentRound.kind === "spelling" && !roundState ? (
                                    <strong>{currentRound.peer.tallManName.toLowerCase()}</strong>
                                ) : (
                                    <strong><TallManText name={currentRound.peer.tallManName} /></strong>
                                )}
                            </div>
                            {roundState?.status === "correct" && (
                                <span className="reflex-score-pop" role="status">+{roundState.delta} {roundState.multiplier > 1 ? `· ${roundState.multiplier}x COMBO!` : ""}</span>
                            )}
                        </section>

                        {currentRound.kind === "segment" && (
                            <section className="reflex-prompt-panel duo-card">
                                <p className="reflex-eyebrow">TML SEGMENT SPOT</p>
                                <h2 className="reflex-prompt-title">
                                    Tap the distinguishing Tall Man letters in <span className="reflex-target-name">{currentRound.target.tallManName}</span>
                                </h2>
                                <div className="reflex-tiles-row">
                                    {currentRound.tiles.map((tile) => {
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
                                                {tile.text}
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
                                        onChange={(e) => setTypedValue(e.target.value.toUpperCase())}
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
                                        autoCapitalize="characters"
                                        autoCorrect="off"
                                        spellCheck={false}
                                    />
                                    {currentRound.suffix && (
                                        <span className="reflex-typing-affix">{currentRound.suffix}</span>
                                    )}
                                </div>
                                {roundState?.status === "wrong" ? (
                                    <p className="reflex-typing-reveal" role="status">
                                        Correct segment: <strong>{currentRound.expectedSegment}</strong> ·{" "}
                                        <TallManText name={currentRound.target.tallManName} />
                                    </p>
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
                        <p className="reflex-summary-sub">{scopeLabel} · {accuracy}% accuracy ({correctCount}/{answered})</p>

                        <div className="reflex-summary-grid">
                            <div><strong>{score}</strong><span>Score</span></div>
                            <div><strong>{personalBest}</strong><span>Personal Best</span></div>
                            <div><strong>{bestCombo}x</strong><span>Top Combo</span></div>
                            <div><strong>+{rewardResult?.xpEarned ?? 0}</strong><span>XP Earned</span></div>
                        </div>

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
