import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import {
    X,
    AlertCircle,
    ShieldCheck,
    ArrowRight,
    User,
    Stethoscope,
    HeartPulse
} from "lucide-react";
import Mascot from "../../components/Mascot/Mascot.jsx";
import AudioPronounceButton from "../../components/AudioPronounceButton/AudioPronounceButton.jsx";
import { getStoryboardById, completeStoryboard } from "../../services/storyboardService.js";
import { playCorrectSound, playIncorrectSound } from "../../services/audioService.js";
import "./StoryboardPlayer.css";

function SpeakerAvatar({ avatar, speaker }) {
    if (avatar === "doctor") {
        return (
            <div className="speaker-avatar-circle doctor" title={speaker} aria-hidden="true">
                <Stethoscope size={24} />
            </div>
        );
    }
    if (avatar === "pharmacist") {
        return (
            <div className="speaker-avatar-circle pharmacist" title={speaker} aria-hidden="true">
                <HeartPulse size={24} />
            </div>
        );
    }
    if (avatar === "nurse") {
        return (
            <div className="speaker-avatar-circle nurse" title={speaker} aria-hidden="true">
                <User size={24} />
            </div>
        );
    }
    if (avatar === "mascot") {
        return (
            <div className="speaker-avatar-circle" title="LASA-Quest Mascot" aria-hidden="true">
                <Mascot mascotType="fill" size={32} animationType="none" />
            </div>
        );
    }
    return (
        <div className="speaker-avatar-circle system" title={speaker} aria-hidden="true">
            <ShieldCheck size={24} />
        </div>
    );
}

function StoryboardPlayer() {
    const { storyId } = useParams();
    const navigate = useNavigate();

    const [story, setStory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [currentPanelIndex, setCurrentPanelIndex] = useState(0);
    const [selectedOptionId, setSelectedOptionId] = useState(null);
    const [checkpointFeedback, setCheckpointFeedback] = useState(null);
    const [isCheckpointPassed, setIsCheckpointPassed] = useState(false);
    const [isCompleted, setIsCompleted] = useState(false);
    const [completionResult, setCompletionResult] = useState(null);

    useEffect(() => {
        let isMounted = true;
        async function loadStory() {
            setLoading(true);
            setError(null);
            try {
                const data = await getStoryboardById(storyId);
                if (!data) {
                    if (isMounted) setError("Storyboard not found.");
                } else if (isMounted) {
                    setStory(data);
                }
            } catch (err) {
                console.error("Error loading storyboard:", err);
                if (isMounted) setError("Failed to load storyboard.");
            } finally {
                if (isMounted) setLoading(false);
            }
        }
        loadStory();
        return () => { isMounted = false; };
    }, [storyId]);

    const panels = story?.panels || [];
    const currentPanel = panels[currentPanelIndex];
    const isLastPanel = currentPanelIndex === panels.length - 1;
    const progressPercent = panels.length > 0 ? ((currentPanelIndex + 1) / panels.length) * 100 : 0;

    const handleSelectOption = (option) => {
        if (isCheckpointPassed) return;
        setSelectedOptionId(option.id);

        if (option.isCorrect) {
            playCorrectSound();
            setCheckpointFeedback({
                isCorrect: true,
                message: option.feedback
            });
            setIsCheckpointPassed(true);
        } else {
            playIncorrectSound();
            setCheckpointFeedback({
                isCorrect: false,
                message: option.feedback
            });
        }
    };

    const handleContinue = async () => {
        // If current panel is a checkpoint and learner has not passed it, button is disabled
        if (currentPanel?.type === "checkpoint" && !isCheckpointPassed) {
            return;
        }

        if (isLastPanel) {
            try {
                const res = await completeStoryboard(story.id);
                setCompletionResult(res);
                setIsCompleted(true);
                playCorrectSound();
            } catch (err) {
                console.error("Failed to complete storyboard:", err);
                setIsCompleted(true);
            }
        } else {
            setCurrentPanelIndex((prev) => prev + 1);
            setSelectedOptionId(null);
            setCheckpointFeedback(null);
            setIsCheckpointPassed(false);
        }
    };

    if (loading) {
        return (
            <div className="storyboard-player-container">
                <div className="player-viewport">
                    <p className="body-text-muted">Loading storyboard scene...</p>
                </div>
            </div>
        );
    }

    if (error || !story) {
        return (
            <div className="storyboard-player-container">
                <div className="player-viewport">
                    <p style={{ color: "var(--color-error)", marginBottom: "1.5rem" }}>{error || "Storyboard not found."}</p>
                    <button type="button" onClick={() => navigate("/storyboard")} className="player-continue-btn">
                        Return to Storyboards
                    </button>
                </div>
            </div>
        );
    }

    // Celebration Completion Screen
    if (isCompleted) {
        return (
            <div className="storyboard-player-container">
                <header className="player-header">
                    <button
                        type="button"
                        onClick={() => navigate("/storyboard")}
                        className="player-close-btn"
                        aria-label="Close Storyboard"
                    >
                        <X size={24} />
                    </button>
                    <div className="player-progress-bar-wrapper">
                        <div className="player-progress-fill" style={{ width: "100%" }} />
                    </div>
                </header>

                <main className="story-completion-container">
                    <div className="completion-mascot-box">
                        <Mascot mascotType="fill" size={160} animationType="bounce" />
                    </div>

                    <h1 className="completion-title">Storyboard Mastered!</h1>
                    <p className="completion-desc">
                        You successfully resolved <strong>"{story.title}"</strong> and reinforced critical Look-Alike / Sound-Alike error prevention protocols.
                    </p>

                    <div className="completion-bounties-grid">
                        <div className="bounty-card">
                            <span className="bounty-amount xp">
                                +{completionResult?.xpEarned ?? story.xpReward}
                            </span>
                            <span className="bounty-label">XP Earned</span>
                        </div>
                        <div className="bounty-card">
                            <span className="bounty-amount diamonds">
                                +{completionResult?.diamondsEarned ?? story.diamondReward}
                            </span>
                            <span className="bounty-label">Diamonds</span>
                        </div>
                    </div>

                    <div className="completion-actions">
                        <Link to="/storyboard" className="completion-btn-primary">
                            Back to Storyboards <ArrowRight size={18} />
                        </Link>
                        <Link to="/practice" className="completion-btn-secondary">
                            Practice in Hub
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="storyboard-player-container">
            {/* Top Navigation Bar with Progress */}
            <header className="player-header">
                <button
                    type="button"
                    onClick={() => navigate("/storyboard")}
                    className="player-close-btn"
                    title="Exit Storyboard"
                    aria-label="Exit Storyboard"
                >
                    <X size={24} />
                </button>

                <div className="player-progress-bar-wrapper" role="progressbar" aria-valuenow={Math.round(progressPercent)} aria-valuemin="0" aria-valuemax="100">
                    <div className="player-progress-fill" style={{ width: `${progressPercent}%` }} />
                </div>

                <span className="player-story-meta">
                    {currentPanelIndex + 1} / {panels.length}
                </span>
            </header>

            {/* Viewport for Active Panel */}
            <main className="player-viewport">
                {currentPanel?.type === "checkpoint" ? (
                    <div className="panel-card checkpoint-container">
                        <div className="checkpoint-badge">
                            <AlertCircle size={16} /> Clinical Decision Point
                        </div>
                        <h2 className="checkpoint-prompt">{currentPanel.checkpoint.prompt}</h2>

                        <div className="checkpoint-options" role="radiogroup">
                            {currentPanel.checkpoint.options.map((option) => {
                                const isSelected = selectedOptionId === option.id;
                                let statusClass = "";
                                if (isSelected) {
                                    statusClass = option.isCorrect ? "correct" : "incorrect";
                                }

                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        className={`option-btn ${statusClass} ${isSelected ? "selected" : ""}`}
                                        onClick={() => handleSelectOption(option)}
                                        disabled={isCheckpointPassed}
                                    >
                                        {option.text}
                                    </button>
                                );
                            })}
                        </div>

                        {checkpointFeedback && (
                            <div className={`feedback-alert ${checkpointFeedback.isCorrect ? "correct" : "incorrect"}`}>
                                {checkpointFeedback.message}
                            </div>
                        )}
                    </div>
                ) : currentPanel?.type === "takeaway" ? (
                    <div className="panel-card takeaway-card">
                        <div className="takeaway-header">
                            <ShieldCheck size={26} />
                            <span>ISMP Medication Safety Directive</span>
                        </div>
                        <p className="takeaway-body">{currentPanel.text}</p>
                    </div>
                ) : (
                    <div className="panel-card">
                        <div className="speaker-row">
                            <SpeakerAvatar avatar={currentPanel.avatar} speaker={currentPanel.speaker} />
                            <div className="speaker-info">
                                <span className="speaker-name">{currentPanel.speaker}</span>
                                <span className="speaker-role">Clinical Encounter</span>
                            </div>
                        </div>

                        <p className="panel-text">{currentPanel.text}</p>

                        {currentPanel.audioDrugId && (
                            <div className="panel-audio-row">
                                <AudioPronounceButton
                                    medicationId={currentPanel.audioDrugId}
                                    drugName={currentPanel.highlightWord}
                                />
                                <span className="audio-hint-text">
                                    Listen to spoken order for <strong>{currentPanel.highlightWord}</strong>
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Bottom Floating Action Bar */}
            <footer className="player-bottom-bar">
                <div className="player-action-inner">
                    <button
                        type="button"
                        onClick={handleContinue}
                        disabled={currentPanel?.type === "checkpoint" && !isCheckpointPassed}
                        className="player-continue-btn"
                    >
                        {isLastPanel ? "Finish Storyboard" : "Continue"}
                    </button>
                </div>
            </footer>
        </div>
    );
}

export default StoryboardPlayer;
