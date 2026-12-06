import NewTermBriefing from "../../components/NewTermBriefing/NewTermBriefing.jsx";
import { getPairPreviewEnabled } from "../../services/pairPreviewService.js";
import { getNewTermsForLesson, buildTermBriefingCard, extractLessonPairIds, buildMicroChunkPlan, buildZoneMasteryInterleavedQuestions } from "../../services/termPrimerService.js";
import { getPlayableClassZone, buildClassStageLesson, recordClassStageResult, normalizeClassCode } from "../../services/classZoneService.js";
import { synchronizeMatchingQuestion, getMatchingFeedback, isMatchingSelectionComplete, gradeMatchingSelection } from "../../services/questionGenerator.js";
import { buildTrialStageLesson, TRIAL_Q1_SPOTLIGHT_STEPS } from "../../data/trialStageData.js";
import NpcPortraitArt from "../../components/VNDialogue/NpcPortraitArt.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import ConfettiBurst from "../../components/ConfettiBurst/ConfettiBurst.jsx";
import { playVictorySound } from "../../utils/celebrationEffects.js";
import { playNavTapSound, playHeartLossSound } from "../../utils/uiSfx.js";
import VNDialogueBox from "../../components/VNDialogue/VNDialogueBox.jsx";
import { buildStageIntroScene } from "../../data/stageIntros.js";
import { allUnits } from "../../data/levels/index.js";
import { getZoneByUnitId } from "../../data/pharmacyZones.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide, getChallengeModeGuideId } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router";
import { X, Wrench, Check, ChevronUp, ChevronDown } from "lucide-react";
import { getLessonById, isLevelUnlocked } from "../../services/lessonService.js";
import { getMasteryLevelByUnitId } from "../../services/unitService.js";
import { createSession, recordSessionAnswer, prepareSessionLesson, evaluateAnswer } from "../../services/lessonEngine.js";
import { getCurrentUser, deductHeart, classifyQuestionDriver, recordAnswerAnalytics, markLasaPairsSeen } from "../../services/userService.js";
import { generatePracticeSession, recordQuestionOutcome } from "../../services/practiceService.js";
import { playCorrectSound, playIncorrectSound, collectStageAudioUrls, preloadStageAudio, resolveStageVoiceKey, setSessionVoice } from "../../services/audioService.js";
import { stopLegendaryBgm } from "../../services/bgmService.js";
import StageLoadingScreen from "../../components/StageLoadingScreen.jsx";
import QuestionRenderer from "../../components/QuestionCard/QuestionRenderer.jsx";
import FeedbackDrawer from "../../components/FeedbackDrawer/FeedbackDrawer.jsx";
import LessonCompletion from "../../components/LessonCompletion/LessonCompletion.jsx";
import "./LessonSession.css";

function TrialTipDock({ hint, stepIndex, initialExpanded, expanded, onToggle, onDismiss }) {
    const speakerName = hint.speakerName || "Alex";
    const speakerRole = hint.speakerRole || "Zone Guide";
    const isExpanded = expanded ?? initialExpanded;
    return (
        <section
            data-trial-tip-dock
            className={`trial-tip-dock ${isExpanded ? "is-expanded" : "is-collapsed"}`}
            aria-label={`${speakerName}, ${speakerRole} tip`}
        >
            {isExpanded ? (
                <div className="trial-tip-card">
                    <div className="trial-tip-portrait">
                        {hint.portraitSrc ? (
                            <img src={hint.portraitSrc} alt={hint.portraitAlt || `${speakerName} · ${speakerRole}`} />
                        ) : (
                            <NpcPortraitArt npcId="npc_storage_assistant" alt={`${speakerName} · ${speakerRole}`} />
                        )}
                    </div>
                    <div className="trial-tip-body">
                        <div className="trial-tip-header">
                            <div className="trial-tip-nameplate">
                                <strong>{speakerName}</strong>
                                <span>{speakerRole}</span>
                            </div>
                            <span className="trial-tip-badge">Safe Trial · Q{stepIndex + 1}</span>
                            <div className="trial-tip-controls">
                                <button
                                    type="button"
                                    className="trial-tip-toggle-btn"
                                    aria-expanded="true"
                                    onClick={() => { playNavTapSound(); onToggle(false); }}
                                >
                                    <span>Hide Tip</span>
                                    <ChevronDown size={14} />
                                </button>
                                <button
                                    type="button"
                                    className="trial-tip-dismiss-btn"
                                    aria-label="Dismiss tip"
                                    onClick={() => { playNavTapSound(); onDismiss(); }}
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                        <p className="trial-tip-text">{hint.text}</p>
                        <p className="trial-tip-prompt">Select or type your answer above, then click CHECK.</p>
                    </div>
                </div>
            ) : (
                <div className="trial-tip-pill-row">
                    <button
                        type="button"
                        className="trial-tip-pill-btn"
                        aria-expanded="false"
                        onClick={() => { playNavTapSound(); onToggle(true); }}
                    >
                        <span className="trial-tip-mini-avatar">
                            {hint.portraitSrc ? (
                                <img src={hint.portraitSrc} alt="" aria-hidden="true" />
                            ) : (
                                <NpcPortraitArt npcId="npc_storage_assistant" alt="" />
                            )}
                        </span>
                        <span className="trial-tip-pill-label">
                            <strong>{speakerName}</strong> · Safe Trial Tip
                        </span>
                        <span className="trial-tip-pill-action">
                            <span>Show Tip</span>
                            <ChevronUp size={14} />
                        </span>
                    </button>
                    <button
                        type="button"
                        className="trial-tip-dismiss-btn"
                        aria-label="Dismiss tip"
                        onClick={() => { playNavTapSound(); onDismiss(); }}
                    >
                        <X size={14} />
                    </button>
                </div>
            )}
        </section>
    );
}

function LessonSession() {
    const { lessonId, unitId, classCode, stageId } = useParams();
    const isClassZoneMode = Boolean(classCode);
    const [classError, setClassError] = useState("");
    const [classSave, setClassSave] = useState(null);
    const classSaved = useRef(false);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const launchRoute = classCode ? `/class/${classCode}/stage/${stageId}` : unitId ? `/unit/${unitId}/mastery` : `/lesson/${lessonId}`;
    const pairPreviewEnabled = searchParams.has("pairPreview") ? searchParams.get("pairPreview") !== "0" : getPairPreviewEnabled(launchRoute);

    const [introDismissedKey, setIntroDismissedKey] = useState(null);
    const [briefingSnapshot, setBriefingSnapshot] = useState({ runId: null, lessonKey: null, userId: null, cards: [], cycles: [], dismissedCycles: [], dismissed: false });
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const receivedUserUpdate = useRef(false);
    const [lesson, setLesson] = useState(null);
    const [session, setSession] = useState(null);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [trialGuideDone, setTrialGuideDone] = useState(false);
    const handleTrialGuideComplete = useCallback(() => setTrialGuideDone(true), []);
    const [dismissedTrialHintIndex, setDismissedTrialHintIndex] = useState(-1);
    const [trialTipState, setTrialTipState] = useState(() => ({
        questionIndex: -1,
        expanded: typeof window !== "undefined" ? !window.matchMedia?.("(max-width: 768px)").matches : true
    }));
    const [currentEvaluation, setCurrentEvaluation] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [hearts, setHearts] = useState(5);
    const [loading, setLoading] = useState(true);
    const [loadProgress, setLoadProgress] = useState(8);
    const answerRecordedRef = useRef(false);
    const soundSession = useRef(null);
    useEffect(() => {
        stopLegendaryBgm();
        const token = {}; soundSession.current = token;
        return () => { if (soundSession.current === token) soundSession.current = null; };
    }, [lessonId, unitId, classCode, stageId]);

    // Blocked-by-Stage HVPT: regular curriculum stages pin 1 consistent Standard American
    // voice across the entire stage; Unit Mastery & Practice Hub clear it for 4-voice HVPT transfer.
    useEffect(() => {
        if (!lesson) {
            setSessionVoice(null);
            return undefined;
        }
        setSessionVoice(resolveStageVoiceKey(lesson));
        return () => {
            setSessionVoice(null);
        };
    }, [lesson]);

    const isTrialMode = lessonId === "trial" || Boolean(lesson?.isTrial);
    const isPracticeMode = lessonId === "practice" || Boolean(lesson?.isPractice);
    const holdLoadingPreview = import.meta.env.DEV && searchParams.get("holdLoading") === "1";

    useEffect(() => {
        const handleUser = (event) => {
            receivedUserUpdate.current = true;
            setUser(event.detail?.user || null);
            if (event.detail?.user) setHearts(event.detail.user.hearts);
        };
        window.addEventListener("duoclongo:user-updated", handleUser);
        return () => window.removeEventListener("duoclongo:user-updated", handleUser);
    }, []);

    useEffect(() => {
        let isMounted = true;
        const preloadController = new AbortController();
        const captureBriefing = (prepared, userData, excluded = Boolean(prepared.isPractice || prepared.isTrial || prepared.isMasteryLevel), frozenPairs = null, rawPoolQuestions = null) => {
            const sampledIds = new Set(extractLessonPairIds(prepared));
            const records = frozenPairs ? frozenPairs.filter(pair => sampledIds.has(pair.id)) : getNewTermsForLesson(prepared, userData, { includeKnown: true });
            const cards = excluded || !pairPreviewEnabled ? [] : records.map(pair => {
                const card = buildTermBriefingCard(pair);
                // Frozen custom names must never play a library recording for a renamed drug.
                if (frozenPairs) for (const side of ["drugA", "drugB"]) card[side].canonicalAudioId = card[side].tallManName;
                return card;
            });
            let cycles = [];
            if (!excluded) {
                const plan = buildMicroChunkPlan(prepared, cards, { rawPoolQuestions });
                prepared.questions = plan.orderedQuestions;
                prepared.totalQuestions = plan.orderedQuestions.length;
                cycles = plan.cycles;
            }
            setBriefingSnapshot({ runId: crypto.randomUUID(), lessonKey: prepared.id, userId: userData?.id || null,
                cards, cycles, dismissedCycles: [], dismissed: excluded || cycles.length === 0 });
            return cards;
        };
        const preloadPreparedStage = async (prepared, briefingCards = []) => {
            const audioUrls = collectStageAudioUrls(prepared, briefingCards);
            if (!isMounted) return;
            await preloadStageAudio(audioUrls, {
                minDurationMs: 550,
                timeoutMs: 4500,
                signal: preloadController.signal,
                onProgress: ({ percent }) => {
                    if (!isMounted) return;
                    setLoadProgress(percent);
                }
            });
        };
        async function loadData() {
            setLoading(true);
            setLoadProgress(8);
            answerRecordedRef.current = false;
            classSaved.current = false;
            setClassSave(null); setClassError("");
            try {
                if (isClassZoneMode) {
                    const manifest = getPlayableClassZone(classCode);
                    const userData = await getCurrentUser();
                    if (!isMounted) return;
                    if (!manifest) throw Error("Class Zone Not Found");
                    if ((userData?.hearts ?? 5) <= 0) throw Error("Out of Hearts — restore a Heart in Practice before starting this class stage.");
                    const prepared = prepareSessionLesson({ ...buildClassStageLesson(manifest, stageId), classAttemptKey: searchParams.toString() });
                    prepared.questions = prepared.questions.map(synchronizeMatchingQuestion);
                    const briefingCards = captureBriefing(prepared, userData, false, manifest.frozenSnapshot.pairs);
                    setLesson(prepared); setSession(createSession(prepared));
                    setSelectedAnswer(null); setCurrentEvaluation(null); setIsSubmitted(false);
                    if (!receivedUserUpdate.current) { setUser(userData); setHearts(userData?.hearts ?? 5); }
                    await preloadPreparedStage(prepared, briefingCards);
                    if (isMounted) setLoading(false);
                } else if (unitId) {
                    const [masteryData, userData] = await Promise.all([
                        getMasteryLevelByUnitId(unitId),
                        getCurrentUser()
                    ]);
                    if (isMounted) {
                        if (masteryData && !isLevelUnlocked(masteryData, userData)) {
                            navigate("/learn", { replace: true });
                            return;
                        }
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        if (masteryData) {
                            const ownerUnit = allUnits.find((u) => u.id === (masteryData.unitId || unitId));
                            const interleavedZoneQs = buildZoneMasteryInterleavedQuestions(masteryData, ownerUnit);
                            const prepared = interleavedZoneQs.length > 0
                                ? { ...masteryData, isSessionPrepared: true, questions: interleavedZoneQs, totalQuestions: interleavedZoneQs.length }
                                : prepareSessionLesson(masteryData);
                            prepared.questions = prepared.questions.map(synchronizeMatchingQuestion);
                            const briefingCards = captureBriefing(prepared, userData);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                            await preloadPreparedStage(prepared, briefingCards);
                        }
                        if (isMounted) setLoading(false);
                    }
                } else if (lessonId === "trial") {
                    setTrialGuideDone(false); setDismissedTrialHintIndex(-1);
                    const userData = await getCurrentUser();
                    if (isMounted) {
                        const prepared = buildTrialStageLesson();
                        const briefingCards = captureBriefing(prepared, userData, true);
                        setLesson(prepared); setSession(createSession(prepared));
                        if (!receivedUserUpdate.current) { setUser(userData); setHearts(userData?.hearts ?? 5); }
                        setSelectedAnswer(null); setCurrentEvaluation(null); setIsSubmitted(false);
                        await preloadPreparedStage(prepared, briefingCards);
                        if (isMounted) setLoading(false);
                    }
                } else if (lessonId === "practice") {
                    const practiceMode = searchParams.get("mode") || "quick";
                    const scopeZone = searchParams.get("zone") || "all";
                    const scopeStage = searchParams.get("stage") || "all";
                    const [practiceData, userData] = await Promise.all([
                        generatePracticeSession({ mode: practiceMode, zone: scopeZone, stage: scopeStage }),
                        getCurrentUser()
                    ]);
                    if (isMounted) {
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        if (practiceData) {
                            const prepared = prepareSessionLesson(practiceData);
                            prepared.questions = prepared.questions.map(synchronizeMatchingQuestion);
                            const briefingCards = captureBriefing(prepared, userData);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                            await preloadPreparedStage(prepared, briefingCards);
                        }
                        if (isMounted) setLoading(false);
                    }
                } else {
                    const [lessonData, userData] = await Promise.all([
                        getLessonById(lessonId),
                        getCurrentUser()
                    ]);
                    if (isMounted) {
                        if (lessonData && !isLevelUnlocked(lessonData, userData)) {
                            navigate("/learn", { replace: true });
                            return;
                        }
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        if (lessonData) {
                            let prepared;
                            if (lessonData.isMasteryLevel || lessonData.type === "unit_mastery") {
                                const ownerUnit = allUnits.find((u) => u.id === lessonData.unitId || u.levels.some((l) => l.id === lessonData.id));
                                const interleavedZoneQs = buildZoneMasteryInterleavedQuestions(lessonData, ownerUnit);
                                prepared = interleavedZoneQs.length > 0
                                    ? { ...lessonData, isSessionPrepared: true, questions: interleavedZoneQs, totalQuestions: interleavedZoneQs.length }
                                    : prepareSessionLesson(lessonData);
                            } else {
                                prepared = prepareSessionLesson(lessonData);
                            }
                            prepared.questions = prepared.questions.map(synchronizeMatchingQuestion);
                            const briefingCards = captureBriefing(prepared, userData, undefined, null, lessonData.questions);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                            await preloadPreparedStage(prepared, briefingCards);
                        }
                        if (isMounted) setLoading(false);
                    }
                }
            } catch (err) {
                console.error("Failed to load lesson:", err);
                if (isMounted && isClassZoneMode) setClassError(err.message || "Class Zone Not Found");
                if (isMounted) setLoading(false);
            }
        }
        loadData();
        return () => { isMounted = false; preloadController.abort(); };
    }, [lessonId, unitId, classCode, stageId, isClassZoneMode, searchParams, navigate, pairPreviewEnabled]);

    const lessonUnit = allUnits.find((unit) => unit.id === (lesson?.unitId || unitId) || unit.levels.some((level) => level.id === lesson?.id));
    const lessonZone = getZoneByUnitId(lessonUnit?.id);
    const introScene = useMemo(() => buildStageIntroScene({ lesson, unit: lessonUnit, zone: lessonZone }), [lesson, lessonUnit, lessonZone]);
    const currentLessonKey = lesson?.id || unitId || lessonId || "";
    const stageIntroActive = Boolean(pairPreviewEnabled && !loading && lesson && !isPracticeMode && !isTrialMode && !isClassZoneMode && !session?.isCompleted && introScene && introDismissedKey !== currentLessonKey);
    const activeCycleBriefing = useMemo(() => {
        if (!briefingSnapshot.cycles?.length || session == null) return null;
        return briefingSnapshot.cycles.find(
            (cycle) => cycle.triggerIndex === session.currentIndex && !briefingSnapshot.dismissedCycles.includes(cycle.cycleIndex)
        ) || null;
    }, [briefingSnapshot.cycles, briefingSnapshot.dismissedCycles, session]);
    const termBriefingActive = Boolean(!loading && lesson && !isPracticeMode && !isTrialMode
        && !session?.isCompleted && !stageIntroActive && briefingSnapshot.lessonKey === lesson.id
        && briefingSnapshot.userId === user?.id && activeCycleBriefing && activeCycleBriefing.cards.length > 0 && !briefingSnapshot.dismissed);
    const handleFinishTermBriefing = (seenIds = null) => {
        const snapshot = briefingSnapshot;
        const cycle = activeCycleBriefing;
        if (!cycle) return;
        const completedIds = Array.isArray(seenIds) && seenIds.length ? seenIds : cycle.cards.map(card => card.id);
        setBriefingSnapshot(previous => {
            if (previous.runId !== snapshot.runId) return previous;
            const nextDismissed = previous.dismissedCycles.includes(cycle.cycleIndex)
                ? previous.dismissedCycles
                : [...previous.dismissedCycles, cycle.cycleIndex];
            return {
                ...previous,
                dismissedCycles: nextDismissed,
                dismissed: nextDismissed.length >= previous.cycles.length
            };
        });
        if (isClassZoneMode) return;
        getCurrentUser().then(current => {
            if (current?.id !== snapshot.userId) return;
            return markLasaPairsSeen(completedIds);
        }).catch(error => console.warn("Could not save seen terms:", error));
    };
    const currentQuestion = lesson?.questions[session?.currentIndex];
    const matchingFeedback = currentEvaluation && currentQuestion?.type === "matching" ? getMatchingFeedback(currentQuestion, selectedAnswer, currentEvaluation.isCorrect) : null;
    if (isClassZoneMode && matchingFeedback) { matchingFeedback.pearl = currentEvaluation.isCorrect ? currentQuestion.feedbackFact || currentQuestion.riskSummary || matchingFeedback.pearl : ""; matchingFeedback.sourceUrl = currentQuestion.sourceUrl || ""; matchingFeedback.sourceCitation = currentQuestion.sourceCitation || ""; }
    const activeModeGuideId = !loading && lesson && session && !session.isCompleted && !currentEvaluation && currentQuestion
        ? getChallengeModeGuideId({ lesson, question: currentQuestion, user }) : null;
    const modeGuideActive = pairPreviewEnabled && !isTrialMode && !isClassZoneMode && shouldShowGuide({ user, guideId: activeModeGuideId, modalOpen: guideModalOpen || stageIntroActive || termBriefingActive });

    const persistClassResult = useCallback(() => {
        if (!lesson?.isClassZone || !session?.isCompleted || classSaved.current || lesson.classCode !== normalizeClassCode(classCode) || lesson.classStageId !== stageId || lesson.classAttemptKey !== searchParams.toString()) return;
        classSaved.current = true;
        const result = recordClassStageResult({ code: lesson.classCode, revision: lesson.classRevision, stageId: lesson.classStageId, correctCount: session.correctCount, totalQuestions: session.initialQuestionCount });
        if (!result.ok) classSaved.current = false;
        setClassSave(result);
    }, [lesson, session, classCode, stageId, searchParams]);
    useEffect(() => {
        if (!isClassZoneMode || !session?.isCompleted || currentEvaluation) return;
        const timer = setTimeout(persistClassResult,0);
        return () => clearTimeout(timer);
    }, [isClassZoneMode, session?.isCompleted, currentEvaluation, persistClassResult]);

    const showSpecialComplete = Boolean((isTrialMode || isClassZoneMode) && session?.isCompleted && !currentEvaluation);
    useEffect(() => {
        if (!showSpecialComplete) return;
        const stop = playVictorySound(4);
        return () => stop?.();
    }, [showSpecialComplete]);

    const handleExit = () => {
        if (!session?.isCompleted && session?.currentIndex > 0) {
            const confirmExit = window.confirm(
                "Are you sure you want to quit? Your current session progress will not be saved."
            );
            if (!confirmExit) return;
        }
        if (isClassZoneMode) { navigate(`/learn?activeClass=${classCode}`); } else if (isPracticeMode) {
            navigate("/practice");
        } else {
            navigate("/learn");
        }
    };

    const handleCheckAnswer = () => {
        if (stageIntroActive) return;
        if (termBriefingActive) return;
        if (modeGuideActive || !selectedAnswer || isSubmitted || answerRecordedRef.current || !lesson || !session) return;
        if (typeof selectedAnswer === "string" && !selectedAnswer.trim()) return;
        const currentQuestion = lesson.questions[session.currentIndex];
        const matching = currentQuestion.type === "matching";
        if (matching && !isMatchingSelectionComplete(currentQuestion, selectedAnswer)) return;
        answerRecordedRef.current = true;
        const initialEval = matching ? gradeMatchingSelection(currentQuestion, selectedAnswer) : evaluateAnswer(currentQuestion, selectedAnswer);
        let nextQuestionsLength = lesson.questions.length;

        if (!initialEval.isCorrect) {
            if (!matching && !isClassZoneMode) {
            const retryQuestion = {
                ...currentQuestion,
                isRetry: true,
                _retryInstanceId: `${currentQuestion.id || "q"}_retry_${Date.now()}`
            };
            const updatedQuestions = [...lesson.questions, retryQuestion];
            nextQuestionsLength = updatedQuestions.length;
            setLesson((prev) => ({
                ...prev,
                questions: updatedQuestions,
                totalQuestions: nextQuestionsLength
            }));
            }

            if (!isTrialMode && (!isPracticeMode || matching)) {
                const beforeHearts = hearts;
                const soundToken = soundSession.current;
                deductHeart()
                    .then((newHearts) => {
                        if (soundToken !== soundSession.current || !soundToken) return;
                        if (newHearts < beforeHearts) playHeartLossSound();
                        setHearts(newHearts);
                    })
                    .catch((err) => console.error("Failed to deduct heart:", err));
            }
        }

        const { nextSession, evaluation } = recordSessionAnswer(
            session,
            currentQuestion,
            selectedAnswer,
            { nextTotalQuestions: nextQuestionsLength, ...(matching ? { forcedOutcome: initialEval.isCorrect ? "correct" : "incorrect" } : {}) }
        );

        if (!isTrialMode && !isClassZoneMode) recordAnswerAnalytics({ driver: classifyQuestionDriver(currentQuestion), isCorrect: evaluation.isCorrect });

        if (evaluation.isCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }

        if (!isTrialMode && !isClassZoneMode && (currentQuestion?.id || currentQuestion?.lasaId)) {
            recordQuestionOutcome({
                questionId: currentQuestion?.id,
                lasaId: currentQuestion?.lasaId,
                isCorrect: evaluation.isCorrect,
                isPractice: isPracticeMode
            }).catch((err) => {
                console.error("Failed to record question outcome:", err);
            });
        }

        setSession(nextSession);
        setCurrentEvaluation(evaluation);
        setIsSubmitted(true);
    };

    /**
     * Developer Override: forces the current question through
     * the answer evaluation flow as either correct or incorrect.
     * @param {"correct"|"incorrect"} forcedOutcome
     */
    const handleDeveloperOverride = (forcedOutcome) => {
        if (stageIntroActive) return;
        if (termBriefingActive) return;
        if (modeGuideActive || isSubmitted || answerRecordedRef.current || !lesson || !session) return;

        const currentQuestion = lesson.questions[session.currentIndex];
        if (!currentQuestion) return;
        answerRecordedRef.current = true;

        let devAnswer = selectedAnswer;
        if (!devAnswer) {
            if (currentQuestion.type === "matching" && Array.isArray(currentQuestion.pairs)) {
                const matchMap = {};
                if (forcedOutcome === "correct") {
                    currentQuestion.pairs.forEach((p) => {
                        matchMap[p.left] = p.right;
                    });
                } else {
                    if (currentQuestion.pairs.length >= 2) {
                        matchMap[currentQuestion.pairs[0].left] = currentQuestion.pairs[1].right;
                        matchMap[currentQuestion.pairs[1].left] = currentQuestion.pairs[0].right;
                    } else {
                        matchMap[currentQuestion.pairs[0].left] = "DEV_INCORRECT_MATCH";
                    }
                }
                devAnswer = JSON.stringify(matchMap);
            } else if (currentQuestion.type === "tall_man") {
                if (forcedOutcome === "correct") {
                    devAnswer = currentQuestion.tallManName || currentQuestion.expectedSegment || "CORRECT";
                } else {
                    devAnswer = currentQuestion.standardName || "WRONG";
                }
            } else {
                if (forcedOutcome === "correct") {
                    devAnswer = currentQuestion.correctAnswer || (currentQuestion.choices && currentQuestion.choices[0]) || "Correct";
                } else {
                    const wrongChoice = currentQuestion.choices?.find(
                        (c) => String(c).trim().toLowerCase() !== String(currentQuestion.correctAnswer).trim().toLowerCase()
                    );
                    devAnswer = wrongChoice || "Incorrect Option";
                }
            }
        }

        const willBeCorrect = forcedOutcome === "correct";
        let nextQuestionsLength = lesson.questions.length;

        if (!willBeCorrect) {
            if (!isClassZoneMode) {
            const retryQuestion = {
                ...currentQuestion,
                isRetry: true,
                _retryInstanceId: `${currentQuestion.id || "q"}_retry_${Date.now()}`
            };
            const updatedQuestions = [...lesson.questions, retryQuestion];
            nextQuestionsLength = updatedQuestions.length;
            setLesson((prev) => ({
                ...prev,
                questions: updatedQuestions,
                totalQuestions: nextQuestionsLength
            }));

            }
            if (!isPracticeMode && !isTrialMode) {
                const beforeHearts = hearts;
                const soundToken = soundSession.current;
                deductHeart()
                    .then((newHearts) => {
                        if (soundToken !== soundSession.current || !soundToken) return;
                        if (newHearts < beforeHearts) playHeartLossSound();
                        setHearts(newHearts);
                    })
                    .catch((err) => console.error("Failed to deduct heart:", err));
            }
        }

        const { nextSession, evaluation } = recordSessionAnswer(
            session,
            currentQuestion,
            devAnswer,
            { forcedOutcome, nextTotalQuestions: nextQuestionsLength }
        );

        if (!isTrialMode && !isClassZoneMode) recordAnswerAnalytics({ driver: classifyQuestionDriver(currentQuestion), isCorrect: evaluation.isCorrect });

        if (evaluation.isCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }

        if (!isTrialMode && !isClassZoneMode && (currentQuestion?.id || currentQuestion?.lasaId)) {
            recordQuestionOutcome({
                questionId: currentQuestion?.id,
                lasaId: currentQuestion?.lasaId,
                isCorrect: evaluation.isCorrect,
                isPractice: isPracticeMode
            }).catch((err) => {
                console.error("Failed to record question outcome:", err);
            });
        }

        setSelectedAnswer(devAnswer);
        setSession(nextSession);
        setCurrentEvaluation(evaluation);
        setIsSubmitted(true);
    };

    const handleContinue = () => {
        if (!session || !isSubmitted || stageIntroActive || termBriefingActive || modeGuideActive) return;
        playNavTapSound();

        // If completed, keep session state and clear evaluation drawer so completion screen renders
        if (session.isCompleted) {
            setCurrentEvaluation(null);
            setIsSubmitted(false);
            return;
        }

        answerRecordedRef.current = false;
        // Advance to next question
        setSession((prev) => ({
            ...prev,
            currentIndex: prev.currentIndex + 1
        }));
        setSelectedAnswer(null);
        setCurrentEvaluation(null);
        setIsSubmitted(false);
    };

    if (loading || holdLoadingPreview) {
        return (
            <StageLoadingScreen
                progress={holdLoadingPreview && !loading ? 68 : loadProgress}
                statusLabel="Loading..."
                stageTitle={lesson?.title || ""}
                tipSeed={lesson?.id || lessonId || unitId || stageId || ""}
            />
        );
    }

    if (isClassZoneMode && classError) return <div className="session-status-screen"><h1>{classError.startsWith("Out of Hearts") ? "Out of Hearts" : "Class Zone Not Found"}</h1><p>{classError}</p><Link className="duo-button duo-button-primary" to="/practice">Restore Hearts in Practice</Link><Link className="duo-button duo-button-secondary" to="/learn">Return to Map</Link></div>;
    if (!lesson || !session) {
        return (
            <div className="session-status-screen">
                <div className="session-error-card duo-card">
                    <AppIcon name="alert-seal" size={36} className="session-error-icon" />
                    <h1 className="heading-md">
                        {unitId ? "Unit Mastery Not Found" : "Lesson Not Found"}
                    </h1>
                    <p className="body-text-muted">
                        We couldn&apos;t find {isPracticeMode ? "practice questions" : unitId ? `mastery challenge for unit "${unitId}"` : `lesson "${lessonId}"`} in the learning curriculum.
                    </p>
                    <Link to={isPracticeMode ? "/practice" : "/learn"} className="duo-button duo-button-primary">
                        <AppIcon name="guidebook" size={18} />
                        <span>{isPracticeMode ? "RETURN TO PRACTICE" : "RETURN TO LEARN"}</span>
                    </Link>
                </div>
            </div>
        );
    }

    // Render completion celebration when all questions have been answered
    if (session.isCompleted && !currentEvaluation) {
        if (isClassZoneMode) return <div className="trial-complete-screen"><ConfettiBurst active /><section className="trial-complete-card"><div className="trial-complete-cast"><img src={getPillyAsset("celebrating")} alt="Pilly celebrating" width={120} height={120} /></div><h1>Class Stage Complete</h1><p>{session.correctCount} / {session.initialQuestionCount} Correct · {Math.round(session.correctCount / Math.max(1,session.initialQuestionCount) * 100)}%</p><p>{classSave?.ok ? "Core map stars unchanged · Class progress saved" : classSave?.error || "Saving class progress…"}</p>{classSave?.ok === false && <button className="duo-button duo-button-secondary" onClick={persistClassResult}>Retry Saving Class Progress</button>}<button className="duo-button duo-button-primary" onClick={() => navigate(`/class/${classCode}/stage/${stageId}?attempt=${Date.now()}`)}>PLAY AGAIN</button><Link className="duo-button duo-button-secondary" to={`/learn?activeClass=${classCode}`}>BACK TO CLASS ZONE</Link></section></div>;
        if (isTrialMode) return <div className="trial-complete-screen"><ConfettiBurst active /><section className="trial-complete-card"><div className="trial-complete-cast"><img src={getPillyAsset("celebrating")} alt="Pilly celebrating" /><NpcPortraitArt npcId="npc_storage_assistant" alt="Alex, Storage Lead" /></div><div className="trial-complete-seal"><AppIcon name="check-seal" size={34} /></div><h1>Orientation Complete!</h1><p className="trial-complete-score">{session.correctCount} / {session.initialQuestionCount} Correct</p><p className="trial-complete-note">No Hearts used · Stage 1 is ready whenever you are!</p><Link to="/learn#level_001" className="duo-button duo-button-primary">START STAGE 1</Link><Link to="/learn" className="duo-button duo-button-secondary">BACK TO MAP</Link></section></div>;
        return <LessonCompletion session={session} lesson={lesson} />;
    }

    const initialCount = session.initialQuestionCount || lesson.questions.length;
    const masteredCount = Array.isArray(session.masteredQuestionIds)
        ? session.masteredQuestionIds.length
        : session.correctCount;
    const progressPercent = initialCount > 0
        ? Math.min(100, Math.round((masteredCount / initialCount) * 100))
        : 0;
    const hasCheckableAnswer = currentQuestion?.type === "matching" ? isMatchingSelectionComplete(currentQuestion, selectedAnswer) : typeof selectedAnswer === "string" ? selectedAnswer.trim().length > 0 : Boolean(selectedAnswer);
    const showTrialGuide = isTrialMode && !loading && session?.currentIndex === 0 && !isSubmitted && !currentEvaluation && !trialGuideDone && !guideModalOpen;
    const showTrialHint = isTrialMode && !loading && session?.currentIndex > 0 && !isSubmitted && !currentEvaluation && currentQuestion?.trialHint && dismissedTrialHintIndex !== session.currentIndex && !guideModalOpen;
    const defaultTrialTipExpanded = typeof window !== "undefined" ? !window.matchMedia?.("(max-width: 768px)").matches : true;
    const trialTipExpanded = trialTipState.questionIndex === session?.currentIndex
        ? trialTipState.expanded
        : defaultTrialTipExpanded;

    return (
        <div className="lesson-runner-root">
            {stageIntroActive && <VNDialogueBox key={`stage-intro:${currentLessonKey}`} sceneMode stageCast={introScene.stageCast} lines={introScene.lines} badgeText={introScene.badgeText} allowSkip showLogButton onComplete={() => setIntroDismissedKey(currentLessonKey)} onSkip={() => setIntroDismissedKey(currentLessonKey)} onClose={() => setIntroDismissedKey(currentLessonKey)} />}
            {termBriefingActive && activeCycleBriefing && (
                <NewTermBriefing
                    withWarmup={true}
                    key={`${briefingSnapshot.runId}:cycle:${activeCycleBriefing.cycleIndex}`}
                    cards={activeCycleBriefing.cards}
                    cycleNumber={activeCycleBriefing.cycleNumber}
                    totalCycles={activeCycleBriefing.totalCycles}
                    isCapstonePrep={Boolean(activeCycleBriefing.isCapstonePrep)}
                    stageVoiceKey={resolveStageVoiceKey(lesson)}
                    zoneName={lessonZone?.zoneName}
                    stageLabel={lesson.isMasteryLevel ? "Unit Mastery" : "Stage " + (lesson.levelNumber || 1)}
                    onComplete={handleFinishTermBriefing}
                    onSkip={handleFinishTermBriefing}
                    onExit={() => navigate(isClassZoneMode ? `/learn?activeClass=${classCode}` : "/learn")}
                />
            )}
            {modeGuideActive && <ContextualGuide key={`${user.id}:${activeModeGuideId}`} guideId={activeModeGuideId} steps={CONTEXTUAL_GUIDES[activeModeGuideId]} badgePrefix="Mode Guide" />}
            <header inert={termBriefingActive} className="lesson-runner-header">
                <button
                    type="button"
                    onClick={handleExit}
                    className="lesson-runner-close-btn"
                    aria-label="Exit Lesson"
                >
                    <X size={26} />
                </button>

                <div data-guide-target="lesson-progress-header" className="lesson-runner-progress-track">
                    <div
                        className="lesson-runner-progress-bar"
                        style={{ width: `${progressPercent}%` }}
                        role="progressbar"
                        aria-valuenow={progressPercent}
                        aria-valuemin="0"
                        aria-valuemax="100"
                    />
                </div>

                <div className="lesson-runner-header-right">
                    {isClassZoneMode ? <span className="lesson-runner-practice-tag">CLASS DRILL · {lesson.classCode}</span> : isTrialMode ? <span className="lesson-runner-practice-tag"><AppIcon name="briefing" size={13} /><span>SAFE TRIAL</span></span> : isPracticeMode ? (
                        <span className="lesson-runner-practice-tag">
                            <AppIcon name="xp" size={13} />
                            <span>PRACTICE</span>
                        </span>
                    ) : lesson.isMasteryLevel ? (
                        <span className="lesson-runner-mastery-tag" data-stage-phase="mastery_interleaved" title="All Zone Pairs Mixed · No Previews">
                            <AppIcon name="xp" size={13} />
                            <span>UNIT MASTERY · ALL PAIRS</span>
                        </span>
                    ) : currentQuestion?._stagePhase === "interleaved_check" ? (
                        <span className="lesson-runner-phase-tag is-interleaved" data-stage-phase="interleaved_check">
                            <span>MIXED CHECK</span>
                        </span>
                    ) : currentQuestion?._cycleNumber && briefingSnapshot.cycles.length > 1 ? (
                        <span className="lesson-runner-phase-tag" data-stage-phase="cycle_practice">
                            <span>CYCLE {currentQuestion._cycleNumber}</span>
                        </span>
                    ) : null}
                    <div
                        className="lesson-runner-hearts"
                        title={isTrialMode ? "Trial Mode: Hearts are protected" : isPracticeMode && currentQuestion?.type !== "matching" ? "Practice Mode: Hearts are protected (no hearts lost)" : "Hearts Remaining"}
                    >
                        <AppIcon name="heart" size={20} tone="danger" className="lesson-runner-heart-icon" aria-label="Hearts" />
                        <span className="lesson-runner-heart-count">{hearts}</span>
                    </div>
                </div>
            </header>

            {/* Temporary Developer Testing Override Panel (Dev Mode Only) */}
            {import.meta.env.DEV && !termBriefingActive && (
                <aside className="dev-controls-panel duo-card" aria-label="Developer Testing Controls">
                    <div className="dev-controls-header">
                        <Wrench size={14} className="dev-controls-icon" />
                        <span className="dev-controls-title">Developer Controls</span>
                    </div>
                    <div className="dev-controls-actions">
                        <button
                            type="button"
                            onClick={() => handleDeveloperOverride("correct")}
                            disabled={isSubmitted || modeGuideActive || stageIntroActive || termBriefingActive}
                            className="duo-button dev-override-btn dev-btn-correct"
                            title="Force current question to evaluate as Correct"
                        >
                            <Check size={14} />
                            <span>ANSWER CORRECTLY</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDeveloperOverride("incorrect")}
                            disabled={isSubmitted || modeGuideActive || stageIntroActive || termBriefingActive}
                            className="duo-button dev-override-btn dev-btn-incorrect"
                            title="Force current question to evaluate as Incorrect"
                        >
                            <X size={14} />
                            <span>ANSWER INCORRECTLY</span>
                        </button>
                    </div>
                </aside>
            )}

            <main inert={stageIntroActive || modeGuideActive} className={`lesson-runner-content ${showTrialHint ? (trialTipExpanded ? "has-trial-hint-expanded" : "has-trial-hint-collapsed") : ""}`}>
                <div inert={termBriefingActive} data-guide-target="lesson-question-stage" className="lesson-question-column">
                {lesson.audioFallbackNote && <p className="class-audio-notice" role="status">{lesson.audioFallbackNote}</p>}
                <QuestionRenderer
                    trialTargetChoice={isTrialMode && session.currentIndex === 0 ? "predniSONE" : null}
                    question={currentQuestion}
                    selectedAnswer={selectedAnswer}
                    onSelect={(answer) => { if (termBriefingActive) return; if (stageIntroActive) return; if (!modeGuideActive) setSelectedAnswer(answer); }}
                    onSubmit={handleCheckAnswer}
                    isSubmitted={isSubmitted}
                    isPracticeMode={isPracticeMode}
                />
                </div>
            </main>

            {!currentEvaluation && (
                <footer inert={termBriefingActive} className="lesson-runner-footer">
                    <div className="lesson-runner-footer-inner">
                        <button
                            type="button"
                            disabled={!hasCheckableAnswer || modeGuideActive || stageIntroActive || termBriefingActive}
                            onClick={handleCheckAnswer}
                            data-guide-target="lesson-check-btn"
                            className="duo-button duo-button-primary lesson-check-btn"
                        >
                            CHECK
                        </button>
                    </div>
                </footer>
            )}

            {showTrialGuide && <ContextualGuide key="trial-q1-spotlight" guideId="trial_q1_spotlight" steps={TRIAL_Q1_SPOTLIGHT_STEPS} badgePrefix="Safe Trial" persistOnFinish={false} allowSkip onComplete={handleTrialGuideComplete} />}
            {showTrialHint && (
                <TrialTipDock
                    key={`trial-hint:${session.currentIndex}`}
                    hint={currentQuestion.trialHint}
                    stepIndex={session.currentIndex}
                    initialExpanded={defaultTrialTipExpanded}
                    expanded={trialTipExpanded}
                    onToggle={(next) => setTrialTipState({ questionIndex: session.currentIndex, expanded: next })}
                    onDismiss={() => setDismissedTrialHintIndex(session.currentIndex)}
                />
            )}
            {currentEvaluation && (matchingFeedback ? <section className={`feedback-drawer lesson-matching-feedback ${currentEvaluation.isCorrect ? "feedback-correct" : "feedback-incorrect"}`} role="status" aria-live="polite">
                <div className="matching-feedback-content">
                    <h2><AppIcon name={currentEvaluation.isCorrect ? "check-seal" : "alert-seal"} size={22} />{matchingFeedback.message}</h2>
                    {!currentEvaluation.isCorrect && <ul>{matchingFeedback.missedPairs.map(pair => <li key={pair.left}>{pair.left} ↔ {pair.right}</li>)}</ul>}
                    {matchingFeedback.pearl && <p className="matching-feedback-pearl">{matchingFeedback.pearl}</p>}
                    {matchingFeedback.sourceUrl && <a className="matching-feedback-reference" href={matchingFeedback.sourceUrl} target="_blank" rel="noreferrer" title={matchingFeedback.sourceCitation}>Official Reference &amp; Citation ↗</a>}
                </div>
                <button type="button" className="duo-button duo-button-primary" onClick={handleContinue}>CONTINUE →</button>
            </section> : <FeedbackDrawer
                    evaluation={currentEvaluation}
                    question={currentQuestion}
                    onContinue={handleContinue}
                />
            )}
        </div>
    );
}

export default LessonSession;
