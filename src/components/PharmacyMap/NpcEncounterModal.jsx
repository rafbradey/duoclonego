import { useEffect, useRef, useState } from "react";
import { CheckCircle2, UserRound, X } from "lucide-react";
import QuestionRenderer from "../QuestionCard/QuestionRenderer.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import { evaluateAnswer } from "../../services/lessonEngine.js";
import { getNpcCaseById, isNpcAvailable, selectRandomNpcQuestion } from "../../services/npcService.js";
import { getNpcPortraitAsset } from "../../config/npcAssets.js";
import { completeNpcEncounter, classifyQuestionDriver, recordAnswerAnalytics } from "../../services/userService.js";
import { playCorrectSound, playIncorrectSound, stopSpeech } from "../../services/audioService.js";
import "./NpcEncounterModal.css";

export default function NpcEncounterModal({ npcPin, zoneName, unit, isUnitUnlocked, user, onClose }) {
    const dialogRef = useRef(null);
    const mountedRef = useRef(false);
    const submittedRef = useRef(false);
    const rewardPendingRef = useRef(false);
    const definition = getNpcCaseById(npcPin.id);
    const availability = isNpcAvailable(npcPin, unit, user, isUnitUnlocked);
    const available = Boolean(definition && availability.available);
    const [activeQuestion, setActiveQuestion] = useState(() => selectRandomNpcQuestion(npcPin.id));
    const [stage, setStage] = useState("introduction");
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [evaluation, setEvaluation] = useState(null);
    const [reward, setReward] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const completed = (user?.completed_npcs || []).includes(npcPin.id);

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        mountedRef.current = true;
        dialog.showModal();
        document.body.style.overflow = "hidden";
        return () => {
            mountedRef.current = false;
            stopSpeech();
            dialog.close();
            document.body.style.overflow = previousOverflow;
            if (previousFocus?.isConnected) previousFocus.focus();
        };
    }, []);

    const saveCompletion = async () => {
        if (rewardPendingRef.current || reward) return;
        rewardPendingRef.current = true;
        setSaving(true);
        setSaveError("");
        try {
            const result = await completeNpcEncounter({ npcId: npcPin.id, npcName: npcPin.name,
                diamondsReward: definition.diamondsReward, xpReward: definition.xpReward });
            if (mountedRef.current) setReward(result);
        } catch (error) {
            if (mountedRef.current) setSaveError(error.message || "Could not save your encounter. Please retry.");
        } finally {
            rewardPendingRef.current = false;
            if (mountedRef.current) setSaving(false);
        }
    };
    const handleSubmit = () => {
        if (!available || !activeQuestion || !String(selectedAnswer).trim() || submittedRef.current) return;
        submittedRef.current = true;
        stopSpeech();
        const result = evaluateAnswer(activeQuestion, selectedAnswer);
        recordAnswerAnalytics({ driver: classifyQuestionDriver(activeQuestion), isCorrect: result.isCorrect });
        setEvaluation(result);
        setStage("feedback");
        if (result.isCorrect) {
            playCorrectSound();
            saveCompletion();
        } else {
            playIncorrectSound();
        }
    };
    const tryAnotherCase = () => {
        setActiveQuestion(selectRandomNpcQuestion(npcPin.id, { excludeQuestionId: activeQuestion.id }));
        setSelectedAnswer("");
        setEvaluation(null);
        setReward(null);
        setSaveError("");
        submittedRef.current = false;
        setStage("introduction");
    };

    return (
        <dialog ref={dialogRef} className="npc-encounter-dialog" aria-labelledby="npc-encounter-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
            <div className="npc-encounter-content">
                <button type="button" className="npc-encounter-close" onClick={onClose} aria-label="Close NPC encounter"><X size={22} /></button>
                <header className="npc-encounter-header">
                    <div className="npc-encounter-avatar">
                        {getNpcPortraitAsset(npcPin.id) ? (
                            <img src={getNpcPortraitAsset(npcPin.id)} alt={npcPin.name} className="npc-encounter-portrait-img" />
                        ) : (
                            <UserRound size={32} />
                        )}
                    </div>
                    <div><p className="npc-encounter-role">{npcPin.role} · {zoneName}</p><h2 id="npc-encounter-title">{npcPin.name}</h2><span className="npc-encounter-mode">{npcPin.challengeMode}</span></div>
                </header>
                <ol className="npc-encounter-steps" aria-label="Encounter steps">
                    {["Introduction", "Case", "Challenge", "Feedback", "Reward"].map((label, index) => <li key={label} aria-current={(stage === "introduction" && index === 0) || (stage === "challenge" && index === 2) || (stage === "feedback" && index === (reward ? 4 : 3)) ? "step" : undefined}><span>{index + 1}</span>{label}</li>)}
                </ol>
                {!available ? <section className="npc-encounter-locked">
                    <p>{definition?.introDialogue || npcPin.teaser}</p>
                    <h3>Encounter locked</h3>
                    <p>Clear Stage 1 in {zoneName} to assist {npcPin.name}.</p>
                    <p>{availability.reason}</p>
                    <button type="button" className="duo-button duo-button-primary" onClick={onClose}>Close</button>
                </section> : <>
                    {stage === "introduction" && <>
                        <p className="npc-intro-dialogue">“{definition.introDialogue}”</p>
                        <section className="npc-case-card" aria-label="Case presentation"><h3>Case presentation</h3><p>{activeQuestion.scenario}</p></section>
                    </>}
                    {activeQuestion?.orderContext && stage !== "feedback" && <dl className="npc-order-context" aria-label="Medication handoff context">
                        {Object.entries(activeQuestion.orderContext).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
                    </dl>}
                    {stage === "introduction" && <>
                        <p className="npc-encounter-reward-hint">{completed ? "Practice replay · One-time reward already claimed" : `First assist: +${definition.diamondsReward} diamonds · +${definition.xpReward} XP`}</p>
                        <button type="button" className="duo-button duo-button-primary" onClick={() => setStage("challenge")}>Start Case Challenge</button>
                    </>}
                    {stage === "challenge" && <>
                        {activeQuestion.type !== "multiple_choice" && <p className="npc-case-context">{activeQuestion.scenario}</p>}
                        <QuestionRenderer question={activeQuestion} selectedAnswer={selectedAnswer} onSelect={setSelectedAnswer} onSubmit={handleSubmit} isSubmitted={false} />
                        <button type="button" className="duo-button duo-button-primary" disabled={!String(selectedAnswer).trim()} onClick={handleSubmit}>Submit Answer</button>
                    </>}
                    {stage === "feedback" && evaluation && <>
                        <section className={`npc-feedback ${evaluation.isCorrect ? "correct" : "incorrect"}`} role="status" aria-live="polite">
                            <h3>{evaluation.isCorrect ? "Correct — medication verified" : "Let’s check the medication name"}</h3>
                            <p>Verified answer: <TallManText name={evaluation.correctAnswer} /></p>
                            <p>{evaluation.explanation}</p>
                            <a href={activeQuestion.sourceUrl} target="_blank" rel="noreferrer">FDA / ISMP source</a>
                        </section>
                        {activeQuestion.type === "dispensing_defense" && <QuestionRenderer question={activeQuestion} selectedAnswer={selectedAnswer} onSelect={setSelectedAnswer} isSubmitted />}
                        {!evaluation.isCorrect ? <>
                            <p className="npc-no-hearts-note">No hearts lost. Review the distinction, then try a different case.</p>
                            <button type="button" className="duo-button duo-button-primary" onClick={tryAnotherCase}>Try Another Case</button>
                        </> : <>
                            {saving && <p role="status">Saving encounter reward…</p>}
                            {saveError && <div role="alert"><p>{saveError}</p><button type="button" className="duo-button duo-button-primary" onClick={saveCompletion}>Retry Saving Reward</button></div>}
                            {reward && <section className="npc-reward-summary" role="status"><h3><CheckCircle2 size={20} /> {reward.alreadyCompleted ? "Practice Replay" : "NPC Assisted!"}</h3><p>+{reward.diamondsAwarded} 💎 · +{reward.xpAwarded} XP</p><p>{reward.message}</p></section>}
                            <button type="button" className="duo-button duo-button-primary" onClick={onClose}>Return to Pharmacy Map</button>
                        </>}
                    </>}
                </>}
            </div>
        </dialog>
    );
}
