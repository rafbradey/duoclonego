import { buildTrialStageLesson, TRIAL_Q1_SPOTLIGHT_STEPS } from "../../data/trialStageData.js";
import PillyDialogueBox from "../../components/PillyDialogue/PillyDialogueBox.jsx";
import NpcPortraitArt from "../../components/VNDialogue/NpcPortraitArt.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { playNavTapSound, playHeartLossSound } from "../../utils/uiSfx.js";
import VNDialogueBox from "../../components/VNDialogue/VNDialogueBox.jsx";
import { buildStageIntroScene } from "../../data/stageIntros.js";
import { allUnits } from "../../data/levels/index.js";
import { getZoneByUnitId } from "../../data/pharmacyZones.js";
import ContextualGuide from "../../components/ContextualGuide/ContextualGuide.jsx";
import { CONTEXTUAL_GUIDES } from "../../data/pillyScripts.js";
import { shouldShowGuide, getChallengeModeGuideId } from "../../services/pillyService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router";
import { X, Wrench, Check } from "lucide-react";
import { getLessonById, isLevelUnlocked } from "../../services/lessonService.js";
import { getMasteryLevelByUnitId } from "../../services/unitService.js";
import { createSession, recordSessionAnswer, prepareSessionLesson, evaluateAnswer } from "../../services/lessonEngine.js";
import { getCurrentUser, deductHeart, classifyQuestionDriver, recordAnswerAnalytics } from "../../services/userService.js";
import { generatePracticeSession, recordQuestionOutcome } from "../../services/practiceService.js";
import { playCorrectSound, playIncorrectSound } from "../../services/audioService.js";
import QuestionRenderer from "../../components/QuestionCard/QuestionRenderer.jsx";
import FeedbackDrawer from "../../components/FeedbackDrawer/FeedbackDrawer.jsx";
import LessonCompletion from "../../components/LessonCompletion/LessonCompletion.jsx";
import "./LessonSession.css";

function LessonSession() {
    const { lessonId, unitId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [introDismissedKey, setIntroDismissedKey] = useState(null);
    const guideModalOpen = useGuideModalOpen();
    const [user, setUser] = useState(null);
    const receivedUserUpdate = useRef(false);
    const [lesson, setLesson] = useState(null);
    const [session, setSession] = useState(null);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [trialGuideDone, setTrialGuideDone] = useState(false);
    const [dismissedTrialHintIndex, setDismissedTrialHintIndex] = useState(-1);
    const [currentEvaluation, setCurrentEvaluation] = useState(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [hearts, setHearts] = useState(5);
    const [loading, setLoading] = useState(true);
    const answerRecordedRef = useRef(false);
    const soundSession = useRef(null);
    useEffect(() => {
        const token = {}; soundSession.current = token;
        return () => { if (soundSession.current === token) soundSession.current = null; };
    }, [lessonId, unitId]);

    const isTrialMode = lessonId === "trial" || Boolean(lesson?.isTrial);
    const isPracticeMode = lessonId === "practice" || Boolean(lesson?.isPractice);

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
        async function loadData() {
            setLoading(true);
            answerRecordedRef.current = false;
            try {
                if (unitId) {
                    const [masteryData, userData] = await Promise.all([
                        getMasteryLevelByUnitId(unitId),
                        getCurrentUser()
                    ]);
                    if (isMounted) {
                        if (masteryData && !isLevelUnlocked(masteryData, userData)) {
                            navigate("/learn", { replace: true });
                            return;
                        }
                        if (masteryData) {
                            const prepared = prepareSessionLesson(masteryData);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                        }
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        setLoading(false);
                    }
                } else if (lessonId === "trial") {
                    setTrialGuideDone(false); setDismissedTrialHintIndex(-1);
                    const userData = await getCurrentUser();
                    if (isMounted) {
                        const prepared = buildTrialStageLesson();
                        setLesson(prepared); setSession(createSession(prepared));
                        if (!receivedUserUpdate.current) { setUser(userData); setHearts(userData?.hearts ?? 5); }
                        setSelectedAnswer(null); setCurrentEvaluation(null); setIsSubmitted(false);
                        setLoading(false);
                    }
                } else if (lessonId === "practice") {
                    const practiceMode = searchParams.get("mode") || "quick";
                    const [practiceData, userData] = await Promise.all([
                        generatePracticeSession({ mode: practiceMode }),
                        getCurrentUser()
                    ]);
                    if (isMounted) {
                        if (practiceData) {
                            const prepared = prepareSessionLesson(practiceData);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                        }
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        setLoading(false);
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
                        if (lessonData) {
                            const prepared = prepareSessionLesson(lessonData);
                            setLesson(prepared);
                            setSession(createSession(prepared));
                        }
                        if (!receivedUserUpdate.current) setUser(userData);
                        if (!receivedUserUpdate.current && userData && userData.hearts !== undefined) {
                            setHearts(userData.hearts);
                        }
                        setLoading(false);
                    }
                }
            } catch (err) {
                console.error("Failed to load lesson:", err);
                if (isMounted) setLoading(false);
            }
        }
        loadData();
        return () => { isMounted = false; };
    }, [lessonId, unitId, searchParams, navigate]);

    const lessonUnit = allUnits.find((unit) => unit.id === (lesson?.unitId || unitId) || unit.levels.some((level) => level.id === lesson?.id));
    const lessonZone = getZoneByUnitId(lessonUnit?.id);
    const introScene = useMemo(() => buildStageIntroScene({ lesson, unit: lessonUnit, zone: lessonZone }), [lesson, lessonUnit, lessonZone]);
    const currentLessonKey = lesson?.id || unitId || lessonId || "";
    const stageIntroActive = Boolean(!loading && lesson && !isPracticeMode && !isTrialMode && !session?.isCompleted && introScene && introDismissedKey !== currentLessonKey);
    const currentQuestion = lesson?.questions[session?.currentIndex];
    const activeModeGuideId = !loading && lesson && session && !session.isCompleted && !currentEvaluation && currentQuestion
        ? getChallengeModeGuideId({ lesson, question: currentQuestion, user }) : null;
    const modeGuideActive = !isTrialMode && shouldShowGuide({ user, guideId: activeModeGuideId, modalOpen: guideModalOpen || stageIntroActive });

    const handleExit = () => {
        if (!session?.isCompleted && session?.currentIndex > 0) {
            const confirmExit = window.confirm(
                "Are you sure you want to quit? Your current session progress will not be saved."
            );
            if (!confirmExit) return;
        }
        if (isPracticeMode) {
            navigate("/practice");
        } else {
            navigate("/learn");
        }
    };

    const handleCheckAnswer = () => {
        if (stageIntroActive) return;
        if (modeGuideActive || !selectedAnswer || isSubmitted || answerRecordedRef.current || !lesson || !session) return;
        if (typeof selectedAnswer === "string" && !selectedAnswer.trim()) return;
        answerRecordedRef.current = true;

        const currentQuestion = lesson.questions[session.currentIndex];
        const initialEval = evaluateAnswer(currentQuestion, selectedAnswer);
        let nextQuestionsLength = lesson.questions.length;

        if (!initialEval.isCorrect) {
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
            selectedAnswer,
            { nextTotalQuestions: nextQuestionsLength }
        );

        if (!isTrialMode) recordAnswerAnalytics({ driver: classifyQuestionDriver(currentQuestion), isCorrect: evaluation.isCorrect });

        if (evaluation.isCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }

        if (!isTrialMode && (currentQuestion?.id || currentQuestion?.lasaId)) {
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

        if (!isTrialMode) recordAnswerAnalytics({ driver: classifyQuestionDriver(currentQuestion), isCorrect: evaluation.isCorrect });

        if (evaluation.isCorrect) {
            playCorrectSound();
        } else {
            playIncorrectSound();
        }

        if (!isTrialMode && (currentQuestion?.id || currentQuestion?.lasaId)) {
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
        if (!session || !isSubmitted || stageIntroActive || modeGuideActive) return;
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

    if (loading) {
        return (
            <div className="session-status-screen">
                <div className="body-text-muted">Loading lesson session...</div>
            </div>
        );
    }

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
        if (isTrialMode) return <div className="trial-complete-screen"><section className="trial-complete-card"><div className="trial-complete-cast"><img src={getPillyAsset("celebrating")} alt="Pilly celebrating" /><NpcPortraitArt npcId="npc_storage_assistant" alt="Alex, Storage Lead" /></div><AppIcon name="check-seal" size={32} /><h1>Orientation Complete!</h1><p>{session.correctCount} / {session.initialQuestionCount} Correct</p><p>No Hearts used · Stage 1 is ready whenever you are!</p><Link to="/learn#level_001" className="duo-button duo-button-primary">START STAGE 1</Link><Link to="/learn" className="duo-button duo-button-secondary">BACK TO MAP</Link></section></div>;
        return <LessonCompletion session={session} lesson={lesson} />;
    }

    const initialCount = session.initialQuestionCount || lesson.questions.length;
    const masteredCount = Array.isArray(session.masteredQuestionIds)
        ? session.masteredQuestionIds.length
        : session.correctCount;
    const progressPercent = initialCount > 0
        ? Math.min(100, Math.round((masteredCount / initialCount) * 100))
        : 0;
    const hasCheckableAnswer = typeof selectedAnswer === "string" ? selectedAnswer.trim().length > 0 : Boolean(selectedAnswer);
    const showTrialGuide = isTrialMode && !loading && session?.currentIndex === 0 && !isSubmitted && !currentEvaluation && !trialGuideDone && !guideModalOpen;
    const showTrialHint = isTrialMode && !loading && session?.currentIndex > 0 && !isSubmitted && !currentEvaluation && currentQuestion?.trialHint && dismissedTrialHintIndex !== session.currentIndex && !guideModalOpen;

    return (
        <div className="lesson-runner-root">
            {stageIntroActive && <VNDialogueBox key={`stage-intro:${currentLessonKey}`} sceneMode stageCast={introScene.stageCast} lines={introScene.lines} badgeText={introScene.badgeText} allowSkip showLogButton onComplete={() => setIntroDismissedKey(currentLessonKey)} onSkip={() => setIntroDismissedKey(currentLessonKey)} onClose={() => setIntroDismissedKey(currentLessonKey)} />}
            {modeGuideActive && <ContextualGuide key={`${user.id}:${activeModeGuideId}`} guideId={activeModeGuideId} steps={CONTEXTUAL_GUIDES[activeModeGuideId]} badgePrefix="Mode Guide" />}
            <header data-guide-target="lesson-progress-header" className="lesson-runner-header">
                <button
                    type="button"
                    onClick={handleExit}
                    className="lesson-runner-close-btn"
                    aria-label="Exit Lesson"
                >
                    <X size={26} />
                </button>

                <div className="lesson-runner-progress-track">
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
                    {isTrialMode ? <span className="lesson-runner-practice-tag"><AppIcon name="briefing" size={13} /><span>SAFE TRIAL</span></span> : isPracticeMode ? (
                        <span className="lesson-runner-practice-tag">
                            <AppIcon name="xp" size={13} />
                            <span>PRACTICE</span>
                        </span>
                    ) : lesson.isMasteryLevel ? (
                        <span className="lesson-runner-mastery-tag">
                            <AppIcon name="xp" size={13} />
                            <span>UNIT MASTERY</span>
                        </span>
                    ) : null}
                    <div
                        className="lesson-runner-hearts"
                        title={isTrialMode ? "Trial Mode: Hearts are protected" : isPracticeMode ? "Practice Mode: Hearts are protected (no hearts lost)" : "Hearts Remaining"}
                    >
                        <AppIcon name="heart" size={20} tone="danger" className="lesson-runner-heart-icon" aria-label="Hearts" />
                        <span className="lesson-runner-heart-count">{hearts}</span>
                    </div>
                </div>
            </header>

            {/* Temporary Developer Testing Override Panel (Dev Mode Only) */}
            {import.meta.env.DEV && (
                <aside className="dev-controls-panel duo-card" aria-label="Developer Testing Controls">
                    <div className="dev-controls-header">
                        <Wrench size={14} className="dev-controls-icon" />
                        <span className="dev-controls-title">Developer Controls</span>
                    </div>
                    <div className="dev-controls-actions">
                        <button
                            type="button"
                            onClick={() => handleDeveloperOverride("correct")}
                            disabled={isSubmitted || modeGuideActive || stageIntroActive}
                            className="duo-button dev-override-btn dev-btn-correct"
                            title="Force current question to evaluate as Correct"
                        >
                            <Check size={14} />
                            <span>ANSWER CORRECTLY</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDeveloperOverride("incorrect")}
                            disabled={isSubmitted || modeGuideActive || stageIntroActive}
                            className="duo-button dev-override-btn dev-btn-incorrect"
                            title="Force current question to evaluate as Incorrect"
                        >
                            <X size={14} />
                            <span>ANSWER INCORRECTLY</span>
                        </button>
                    </div>
                </aside>
            )}

            <main inert={stageIntroActive || modeGuideActive} data-guide-target="lesson-question-stage" className={`lesson-runner-content ${showTrialHint ? "has-trial-hint" : ""}`}>
                <QuestionRenderer                    trialTargetChoice={isTrialMode && session.currentIndex === 0 ? "predniSONE" : null}
                    question={currentQuestion}
                    selectedAnswer={selectedAnswer}
                    onSelect={(answer) => { if (stageIntroActive) return; if (!modeGuideActive) setSelectedAnswer(answer); }}
                    onSubmit={handleCheckAnswer}
                    isSubmitted={isSubmitted}
                    isPracticeMode={isPracticeMode}
                />
            </main>

            {!currentEvaluation && (
                <footer className="lesson-runner-footer">
                    <div className="lesson-runner-footer-inner">
                        <button
                            type="button"
                            disabled={!hasCheckableAnswer || modeGuideActive || stageIntroActive}
                            onClick={handleCheckAnswer}
                            data-guide-target="lesson-check-btn"
                            className="duo-button duo-button-primary lesson-check-btn"
                        >
                            CHECK
                        </button>
                    </div>
                </footer>
            )}

            {showTrialGuide && <ContextualGuide key="trial-q1-spotlight" guideId="trial_q1_spotlight" steps={TRIAL_Q1_SPOTLIGHT_STEPS} badgePrefix="Safe Trial" persistOnFinish={false} allowSkip onComplete={() => setTrialGuideDone(true)} />}
            {showTrialHint && <PillyDialogueBox key={`trial-hint:${session.currentIndex}`} lines={[currentQuestion.trialHint]} badgeText={`Safe Trial · Question ${session.currentIndex + 1} of ${session.initialQuestionCount}`} actionPrompt="Select or type your answer above, then click CHECK" hideContinueButton allowSkip position="bottom" style={{ bottom: "96px", zIndex: 90 }} onSkip={() => setDismissedTrialHintIndex(session.currentIndex)} />}
            {currentEvaluation && (
                <FeedbackDrawer
                    evaluation={currentEvaluation}
                    question={currentQuestion}
                    onContinue={handleContinue}
                />
            )}
        </div>
    );
}

export default LessonSession;
