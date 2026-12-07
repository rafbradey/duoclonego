import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { ArrowRight, CheckCircle2, Clock, Lock, LogOut, ShieldCheck, Volume2 } from "lucide-react";
import { ASSESSMENT_MODALITIES, ASSESSMENT_MODALITY_LABELS, getAssessmentFormItems, getShuffledItemChoices } from "../../data/assessmentForms.js";
import { playMedicationAudio, stopMedicationAudio } from "../../services/audioService.js";
import { stopLegendaryBgm } from "../../services/bgmService.js";
import { getCurrentUser } from "../../services/userService.js";
import {
    WAVE_LABELS,
    clearAssessmentDraft,
    getAssessmentSettings,
    getAssessmentWaveStates,
    getUserAssessmentAttempts,
    loadAssessmentDraft,
    saveAssessmentDraft,
    submitAssessmentAttempt
} from "../../services/assessmentService.js";
import "./Assessment.css";

function formatDurationMs(ms) {
    const val = Math.max(0, Number(ms) || 0);
    if (val < 1000) return `${Math.round(val)} ms`;
    return `${(val / 1000).toFixed(2)} s`;
}

function formatCountdown(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function Assessment() {
    const { type } = useParams();
    const wave = ["pre", "post", "retention"].includes(type) ? type : null;
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [settings, setSettings] = useState(null);
    const [waveState, setWaveState] = useState(null);
    const [completedAttempt, setCompletedAttempt] = useState(null);
    const [items, setItems] = useState([]);
    const [formId, setFormId] = useState("A");
    const [assignedForm, setAssignedForm] = useState("A");

    const [startedAtIso, setStartedAtIso] = useState(() => new Date().toISOString());
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [responses, setResponses] = useState([]);
    const [audioPlayCount, setAudioPlayCount] = useState(0);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
    const [remainingTimedSec, setRemainingTimedSec] = useState(null);

    const itemStartPerfRef = useRef(0);
    const blurStartedPerfRef = useRef(null);
    const itemBlurCountRef = useRef(0);
    const itemFocusLostMsRef = useRef(0);
    const isSubmittingRef = useRef(false);
    const allowUnloadRef = useRef(false);

    useEffect(() => {
        stopLegendaryBgm();
        return () => {
            stopMedicationAudio();
        };
    }, []);

    useEffect(() => {
        if (!wave) return undefined;
        let mounted = true;
        async function bootstrap() {
            setLoading(true);
            try {
                const [userData, cfg] = await Promise.all([getCurrentUser(), getAssessmentSettings()]);
                if (!mounted) return;
                const attempts = userData?.id ? await getUserAssessmentAttempts(userData.id) : [];
                if (!mounted) return;
                const states = getAssessmentWaveStates(userData, attempts, cfg);
                const stateForWave = states[wave];

                setUser(userData);
                setSettings(cfg);
                setWaveState(stateForWave);
                setAssignedForm(states.counterbalance.assignedForm);

                if (stateForWave?.attempt) {
                    setCompletedAttempt(stateForWave.attempt);
                    setFormId(stateForWave.attempt.form_id);
                    setLoading(false);
                    return;
                }

                if (stateForWave?.status !== "ready") {
                    setLoading(false);
                    return;
                }

                const resolvedFormId = stateForWave.formId;
                const rawItems = getAssessmentFormItems(resolvedFormId);
                const draft = loadAssessmentDraft(userData?.id, wave);
                const validDraft = draft && draft.formId === resolvedFormId && Array.isArray(draft.responses) && draft.responses.length < rawItems.length
                    ? draft
                    : null;

                setFormId(resolvedFormId);
                setItems(rawItems);
                setStartedAtIso(validDraft?.startedAtIso || new Date().toISOString());
                setResponses(validDraft?.responses || []);
                setCurrentIndex(validDraft ? validDraft.responses.length : 0);
                setSelectedAnswer(null);
                setAudioPlayCount(0);
                itemStartPerfRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
                itemBlurCountRef.current = 0;
                itemFocusLostMsRef.current = 0;

                if (cfg.timedModeEnabled) {
                    setRemainingTimedSec(cfg.timedModeMinutes * 60);
                }
                setLoading(false);
            } catch (err) {
                console.error("Failed to initialize assessment:", err);
                if (mounted) {
                    setSubmitError(err?.message || "Could not load assessment.");
                    setLoading(false);
                }
            }
        }
        bootstrap();
        return () => {
            mounted = false;
        };
    }, [wave]);

    const currentItem = items[currentIndex] || null;
    const shuffledChoices = useMemo(() => {
        if (!currentItem) return [];
        return getShuffledItemChoices(currentItem, user?.id || "anon");
    }, [currentItem, user?.id]);

    // Track per-item focus / tab-blur telemetry accurately
    useEffect(() => {
        if (loading || completedAttempt || !currentItem) return undefined;
        itemStartPerfRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
        itemBlurCountRef.current = 0;
        itemFocusLostMsRef.current = 0;
        blurStartedPerfRef.current = null;

        const onBlur = () => {
            if (blurStartedPerfRef.current === null) {
                itemBlurCountRef.current += 1;
                blurStartedPerfRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
            }
        };
        const onFocus = () => {
            if (blurStartedPerfRef.current !== null) {
                const now = typeof performance !== "undefined" ? performance.now() : Date.now();
                itemFocusLostMsRef.current += Math.max(0, Math.round(now - blurStartedPerfRef.current));
                blurStartedPerfRef.current = null;
            }
        };
        const onVisibilityChange = () => {
            if (document.hidden) onBlur();
            else onFocus();
        };

        window.addEventListener("blur", onBlur);
        window.addEventListener("focus", onFocus);
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => {
            window.removeEventListener("blur", onBlur);
            window.removeEventListener("focus", onFocus);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [loading, completedAttempt, currentIndex, currentItem]);

    // Protect against accidental tab closure mid-test
    useEffect(() => {
        if (loading || completedAttempt || !items.length || allowUnloadRef.current) return undefined;
        const onBeforeUnload = (event) => {
            if (allowUnloadRef.current || isSubmittingRef.current) return;
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [loading, completedAttempt, items.length]);

    const finalizeSubmission = useCallback(async (finalResponses) => {
        if (isSubmittingRef.current || !user || !wave) return;
        isSubmittingRef.current = true;
        setSubmitting(true);
        setSubmitError("");
        stopMedicationAudio();

        try {
            const result = await submitAssessmentAttempt({
                user,
                wave,
                formId,
                assignedForm,
                startedAt: startedAtIso,
                itemResponses: finalResponses,
                settings
            });
            allowUnloadRef.current = true;
            setCompletedAttempt(result.attempt);
            if (result.warning) setSubmitError(result.warning);
        } catch (err) {
            isSubmittingRef.current = false;
            setSubmitError(err?.message || "Could not submit your assessment. Your draft is saved.");
        } finally {
            setSubmitting(false);
        }
    }, [user, wave, formId, assignedForm, startedAtIso, settings]);

    // Optional timed mode countdown (only active when Admin enables timed mode)
    useEffect(() => {
        if (!settings?.timedModeEnabled || loading || completedAttempt || remainingTimedSec === null) return undefined;
        if (remainingTimedSec <= 0) {
            const timeoutResponses = [...responses];
            for (let idx = timeoutResponses.length; idx < items.length; idx += 1) {
                const missed = items[idx];
                const chosen = idx === currentIndex ? selectedAnswer : null;
                timeoutResponses.push({
                    item_id: missed.item_id,
                    pair_id: missed.pair_id,
                    zone_id: missed.zone_id,
                    stage_id: missed.stage_id,
                    modality: missed.modality,
                    target_drug: missed.target_drug,
                    distractor_drugs: missed.distractor_drugs,
                    selected_answer: chosen || "",
                    correct_answer: missed.correct_answer,
                    is_correct: chosen === missed.correct_answer,
                    response_time_ms: idx === currentIndex
                        ? Math.max(0, Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - itemStartPerfRef.current))
                        : 0,
                    audio_replays_count: idx === currentIndex ? audioPlayCount : 0,
                    tab_blur_count: idx === currentIndex ? itemBlurCountRef.current : 0,
                    focus_lost_ms: idx === currentIndex ? itemFocusLostMsRef.current : 0,
                    orthographic_similarity_pct: missed.orthographic_similarity_pct
                });
            }
            const timerId = setTimeout(() => finalizeSubmission(timeoutResponses), 0);
            return () => clearTimeout(timerId);
        }
        const timer = setInterval(() => {
            setRemainingTimedSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
        }, 1000);
        return () => clearInterval(timer);
    }, [settings?.timedModeEnabled, loading, completedAttempt, remainingTimedSec, responses, items, currentIndex, selectedAnswer, audioPlayCount, finalizeSubmission]);

    const handlePlayAudio = () => {
        if (!currentItem?.audioTargetId) return;
        setAudioPlayCount((c) => c + 1);
        playMedicationAudio(currentItem.audioTargetId, {
            fallback: false,
            voiceId: currentItem.voiceId || null,
            voiceMode: "hvpt",
            onStart: () => setIsAudioPlaying(true),
            onEnd: () => setIsAudioPlaying(false),
            onError: () => setIsAudioPlaying(false)
        });
    };

    const handleAdvance = () => {
        if (!currentItem || selectedAnswer === null || submitting) return;
        stopMedicationAudio();
        setIsAudioPlaying(false);

        const now = typeof performance !== "undefined" ? performance.now() : Date.now();
        let extraBlurMs = 0;
        if (blurStartedPerfRef.current !== null) {
            extraBlurMs = Math.max(0, Math.round(now - blurStartedPerfRef.current));
            blurStartedPerfRef.current = null;
        }

        const itemResponse = {
            item_id: currentItem.item_id,
            pair_id: currentItem.pair_id,
            zone_id: currentItem.zone_id,
            stage_id: currentItem.stage_id,
            modality: currentItem.modality,
            target_drug: currentItem.target_drug,
            distractor_drugs: currentItem.distractor_drugs,
            selected_answer: selectedAnswer,
            correct_answer: currentItem.correct_answer,
            is_correct: selectedAnswer === currentItem.correct_answer,
            response_time_ms: Math.max(0, Math.round(now - itemStartPerfRef.current)),
            audio_replays_count: currentItem.modality === "audio_hvpt" ? audioPlayCount : 0,
            tab_blur_count: itemBlurCountRef.current,
            focus_lost_ms: itemFocusLostMsRef.current + extraBlurMs,
            orthographic_similarity_pct: currentItem.orthographic_similarity_pct
        };

        const updatedResponses = [...responses, itemResponse];
        setResponses(updatedResponses);
        setSelectedAnswer(null);
        setAudioPlayCount(0);

        if (currentIndex + 1 >= items.length) {
            finalizeSubmission(updatedResponses);
        } else {
            saveAssessmentDraft(user?.id, wave, {
                formId,
                assignedForm,
                startedAtIso,
                responses: updatedResponses
            });
            setCurrentIndex((idx) => idx + 1);
        }
    };

    const handleConfirmSaveAndExit = () => {
        stopMedicationAudio();
        if (user?.id && wave && !completedAttempt) {
            saveAssessmentDraft(user.id, wave, {
                formId,
                assignedForm,
                startedAtIso,
                responses
            });
        }
        allowUnloadRef.current = true;
        navigate("/learn");
    };

    const handleRestartDraftOrExit = () => {
        if (responses.length === 0 && !selectedAnswer) {
            if (user?.id && wave) clearAssessmentDraft(user.id, wave);
            allowUnloadRef.current = true;
            navigate("/learn");
            return;
        }
        setExitConfirmOpen(true);
    };

    if (!wave) {
        return <Navigate to="/learn" replace />;
    }

    if (loading) {
        return (
            <div className="assessment-page">
                <div className="assessment-status-card" role="status">
                    <p>Preparing {WAVE_LABELS[wave]}…</p>
                </div>
            </div>
        );
    }

    if (completedAttempt) {
        const modalitySummary = ASSESSMENT_MODALITIES.map((mod) => {
            const list = (completedAttempt.item_responses || []).filter((r) => r.modality === mod);
            const correct = list.filter((r) => r.is_correct).length;
            return {
                modality: mod,
                label: ASSESSMENT_MODALITY_LABELS[mod],
                total: list.length,
                correct,
                pct: list.length ? Math.round((correct / list.length) * 100) : null
            };
        }).filter((m) => m.total > 0);

        return (
            <div className="assessment-page">
                <main className="assessment-summary-shell" data-testid="assessment-completion-summary">
                    <div className="assessment-summary-card">
                        <div className="assessment-summary-badge">
                            <CheckCircle2 size={22} aria-hidden="true" />
                            <span>{WAVE_LABELS[completedAttempt.wave]} · Form {completedAttempt.form_id} Submitted</span>
                        </div>

                        <h1>Assessment Complete</h1>
                        <p className="assessment-summary-lead">
                            Your response accuracy and timing telemetry have been recorded cleanly with zero mid-test answer leakage.
                        </p>

                        <div className="assessment-summary-kpis">
                            <article className="assessment-kpi-box">
                                <span>Raw Score</span>
                                <strong>{completedAttempt.score} / {completedAttempt.max_score}</strong>
                            </article>
                            <article className="assessment-kpi-box">
                                <span>Accuracy</span>
                                <strong>{Number(completedAttempt.percentage).toFixed(1)}%</strong>
                            </article>
                            <article className="assessment-kpi-box">
                                <span>Mean Response Speed</span>
                                <strong>{formatDurationMs(completedAttempt.mean_rt_ms)}</strong>
                            </article>
                            <article className="assessment-kpi-box">
                                <span>Median Response Speed</span>
                                <strong>{formatDurationMs(completedAttempt.median_rt_ms)}</strong>
                            </article>
                        </div>

                        {modalitySummary.length > 0 && (
                            <section className="assessment-modality-breakdown" aria-label="Skill category breakdown">
                                <h2>Performance by Discrimination Format</h2>
                                <div className="assessment-modality-list">
                                    {modalitySummary.map((row) => (
                                        <div key={row.modality} className="assessment-modality-row">
                                            <div className="assessment-modality-meta">
                                                <span>{row.label}</span>
                                                <strong>{row.correct}/{row.total} ({row.pct}%)</strong>
                                            </div>
                                            <div className="assessment-modality-track" aria-hidden="true">
                                                <span style={{ width: `${row.pct ?? 0}%` }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        <p className="assessment-confidential-note">
                            <ShieldCheck size={15} aria-hidden="true" />
                            <span>Individual item answer keys stay hidden to preserve parallel-form validity across follow-up assessments.</span>
                        </p>

                        {submitError && <p className="assessment-inline-notice" role="status">{submitError}</p>}

                        <div className="assessment-summary-actions">
                            <Link to="/learn" className="duo-button duo-button-primary" data-testid="assessment-back-learn">
                                <span>Continue to Learning Map</span>
                                <ArrowRight size={16} />
                            </Link>
                            <Link to="/profile" className="duo-button duo-button-secondary">
                                <span>View My Profile</span>
                            </Link>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    if (waveState?.status === "locked" || !items.length) {
        return (
            <div className="assessment-page">
                <div className="assessment-status-card">
                    <Lock size={28} aria-hidden="true" className="assessment-lock-icon" />
                    <h1>{WAVE_LABELS[wave]} Locked</h1>
                    <p>{waveState?.lockReason || "Complete the prerequisite curriculum milestone to unlock this assessment."}</p>
                    <div className="assessment-summary-actions">
                        <Link to="/learn" className="duo-button duo-button-primary">Return to Learning Map</Link>
                        <Link to="/profile" className="duo-button duo-button-secondary">View Profile</Link>
                    </div>
                </div>
            </div>
        );
    }

    const totalItems = items.length;
    const progressPct = Math.round(((currentIndex) / Math.max(1, totalItems)) * 100);
    const isLastQuestion = currentIndex + 1 === totalItems;

    return (
        <div className="assessment-page" data-testid="assessment-runner" data-wave={wave} data-form={formId}>
            <header className="assessment-topbar">
                <div className="assessment-topbar-meta">
                    <span className="assessment-wave-pill" data-testid="assessment-header-pill">
                        {WAVE_LABELS[wave]} · Form {formId} · Question {currentIndex + 1} of {totalItems}
                    </span>
                    {settings?.timedModeEnabled && remainingTimedSec !== null && (
                        <span className="assessment-timer-pill" role="timer" aria-label="Remaining assessment time">
                            <Clock size={14} aria-hidden="true" />
                            <span>{formatCountdown(remainingTimedSec)}</span>
                        </span>
                    )}
                </div>

                <div className="assessment-progress-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Assessment progress">
                    <span style={{ width: `${progressPct}%` }} />
                </div>

                <button
                    type="button"
                    className="assessment-exit-btn"
                    data-testid="assessment-save-exit-btn"
                    onClick={handleRestartDraftOrExit}
                >
                    <LogOut size={15} aria-hidden="true" />
                    <span>Save &amp; Exit</span>
                </button>
            </header>

            <main className="assessment-main">
                <article className="assessment-question-card" data-testid="assessment-question-card" data-modality={currentItem.modality}>
                    <div className="assessment-card-tags">
                        <span className="assessment-tag">{ASSESSMENT_MODALITY_LABELS[currentItem.modality]}</span>
                        <span className="assessment-tag is-muted">Zone {currentItem.zone_id}</span>
                        <span className="assessment-tag is-muted">Unassisted Check · No Mid-Test Hints</span>
                    </div>

                    <h1 className="assessment-prompt" data-testid="assessment-prompt-text">{currentItem.prompt}</h1>
                    {currentItem.subtitle && <p className="assessment-subtitle">{currentItem.subtitle}</p>}

                    {currentItem.modality === "audio_hvpt" && (
                        <div className="assessment-audio-box">
                            <button
                                type="button"
                                className={`assessment-audio-btn${isAudioPlaying ? " is-playing" : ""}`}
                                data-testid="assessment-audio-play-btn"
                                onClick={handlePlayAudio}
                            >
                                <Volume2 size={18} aria-hidden="true" />
                                <span>{audioPlayCount === 0 ? "Play Spoken Medication" : "Replay Audio"}</span>
                            </button>
                            <span className="assessment-audio-count" data-testid="assessment-audio-play-count">
                                Audio plays: {audioPlayCount}
                            </span>
                        </div>
                    )}

                    <div className="assessment-choices-grid" role="radiogroup" aria-label="Answer options">
                        {shuffledChoices.map((choice, idx) => {
                            const letter = String.fromCharCode(65 + idx);
                            const isSelected = selectedAnswer === choice;
                            return (
                                <button
                                    key={choice}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    data-testid={`assessment-choice-${idx}`}
                                    className={`assessment-choice-btn${isSelected ? " is-selected" : ""}`}
                                    onClick={() => setSelectedAnswer(choice)}
                                >
                                    <span className="assessment-choice-key">{letter}</span>
                                    <span className="assessment-choice-label">{choice}</span>
                                </button>
                            );
                        })}
                    </div>

                    {submitError && <p className="assessment-inline-notice" role="alert">{submitError}</p>}

                    <div className="assessment-actions-row">
                        <span className="assessment-integrity-caption">
                            No answer feedback or Hearts apply until completion.
                        </span>
                        <button
                            type="button"
                            className="duo-button duo-button-primary assessment-next-btn"
                            data-testid="assessment-next-btn"
                            disabled={selectedAnswer === null || submitting}
                            onClick={handleAdvance}
                        >
                            <span>
                                {submitting
                                    ? "Submitting..."
                                    : isLastQuestion
                                        ? "Submit Assessment"
                                        : "Next Question"}
                            </span>
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </article>
            </main>

            {exitConfirmOpen && (
                <div className="assessment-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="assessment-exit-title">
                    <div className="assessment-modal-card">
                        <h2 id="assessment-exit-title">Save Progress &amp; Exit?</h2>
                        <p>
                            You have answered {responses.length} of {totalItems} items. Saving exits cleanly so you can resume this exact form later.
                        </p>
                        <div className="assessment-modal-actions">
                            <button type="button" className="duo-button duo-button-secondary" onClick={() => setExitConfirmOpen(false)}>
                                Resume Test
                            </button>
                            <button type="button" className="duo-button duo-button-primary" onClick={handleConfirmSaveAndExit}>
                                Save &amp; Exit
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
