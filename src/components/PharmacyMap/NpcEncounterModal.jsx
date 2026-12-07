import { playNavTapSound } from "../../utils/uiSfx.js";
import AppIcon from "../icons/AppIcon.jsx";
import ClinicalPropCard from "../ClinicalPropCard/ClinicalPropCard.jsx";
import { getPropKeyForQuestionType } from "../../config/propAssets.js";
import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import VNDialogueBox, { buildDialogueTranscript } from "../VNDialogue/VNDialogueBox.jsx";
import AudioPronounceButton from "../AudioPronounceButton/AudioPronounceButton.jsx";
import QuestionRenderer from "../QuestionCard/QuestionRenderer.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import { evaluateAnswer } from "../../services/lessonEngine.js";
import { getNpcCaseById, isNpcAvailable, selectRandomNpcQuestion, buildNpcVnScene } from "../../services/npcService.js";
import { getNpcPortraitAsset } from "../../config/npcAssets.js";
import { completeNpcEncounter, classifyQuestionDriver, recordAnswerAnalytics } from "../../services/userService.js";
import { playCorrectSound, playIncorrectSound, stopSpeech } from "../../services/audioService.js";
import { queueMapDiamondReward } from "../../utils/diamondFly.js";
import "./NpcEncounterModal.css";

export default function NpcEncounterModal(props) {
    return <NpcEncounterModalInner key={props.npcPin?.id} {...props} />;
}

function NpcEncounterModalInner({ npcPin, zoneName, zoneAccent = "var(--color-primary)", unit, isUnitUnlocked, user, onClose, onCompleted }) {
    const mountedRef = useRef(false);
    const submittedRef = useRef(false);
    const rewardPendingRef = useRef(false);
    const queuedRewardTokenRef = useRef(null);
    const definition = getNpcCaseById(npcPin.id);
    const availability = isNpcAvailable(npcPin, unit, user, isUnitUnlocked);
    const available = Boolean(definition && availability.available);
    const [activeQuestion, setActiveQuestion] = useState(() => selectRandomNpcQuestion(npcPin.id));
    const [stage, setStage] = useState("intro");
    const [decisionSubStep, setDecisionSubStep] = useState("inspect");
    const [showSituationRef, setShowSituationRef] = useState(false);
    const [sceneTranscript, setSceneTranscript] = useState([]);
    const [selectedAnswer, setSelectedAnswer] = useState("");
    const [evaluation, setEvaluation] = useState(null);
    const [reward, setReward] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const completed = (user?.completed_npcs || []).includes(npcPin.id);

    useEffect(() => {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        mountedRef.current = true;
        document.body.style.overflow = "hidden";
        return () => {
            mountedRef.current = false;
            stopSpeech();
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
            if (!result.alreadyCompleted && Number(result.diamondsAwarded) > 0) {
                const queued = queueMapDiamondReward({
                    completedNodeId: npcPin.id,
                    diamondsEarned: Number(result.diamondsAwarded),
                    userId: result.user?.id || user?.id || null
                });
                queuedRewardTokenRef.current = queued?.token || null;
            }
            if (mountedRef.current) setReward(result);
        } catch (error) {
            if (mountedRef.current) setSaveError(error.message || "Could not save your encounter. Please retry.");
        } finally {
            rewardPendingRef.current = false;
            if (mountedRef.current) setSaving(false);
        }
    };
    const handleSubmit = () => {
        if (stage !== "decision" || decisionSubStep !== "decide" || !available || !activeQuestion || !String(selectedAnswer).trim() || submittedRef.current) return;
        submittedRef.current = true;
        stopSpeech();
        const result = evaluateAnswer(activeQuestion, selectedAnswer);
        recordAnswerAnalytics({ driver: classifyQuestionDriver(activeQuestion), isCorrect: result.isCorrect });
        const scene = buildNpcVnScene({ definition, question: activeQuestion, npcPortraitSrc: getNpcPortraitAsset(npcPin.id), accentColor: zoneAccent });
        setSceneTranscript((previous) => [...buildDialogueTranscript(previous, scene.decisionLine, scene.decisionLine.length - 1, { stageLabel: "Decision" }), {
            kind: "choice", speakerName: "You", speakerRole: "Learner", stageLabel: "Decision", text: selectedAnswer, isCorrect: result.isCorrect
        }]);
        setShowSituationRef(false);
        setEvaluation(result);
        setStage("debrief");
        if (result.isCorrect) {
            playCorrectSound();
            saveCompletion();
        } else {
            playIncorrectSound();
        }
    };
    const tryAnotherCase = () => {
        setDecisionSubStep("inspect");
        setShowSituationRef(false);
        setActiveQuestion(selectRandomNpcQuestion(npcPin.id, { excludeQuestionId: activeQuestion.id }));
        setSelectedAnswer("");
        setSceneTranscript([]);
        setEvaluation(null);
        setReward(null);
        setSaveError("");
        submittedRef.current = false;
        setStage("intro");
    };

    const closeScene = () => {
        if (evaluation?.isCorrect && reward) {
            onCompleted?.(availability.nextLevelId, {
                token: queuedRewardTokenRef.current || undefined,
                completedNodeId: npcPin.id,
                diamondsEarned: reward.alreadyCompleted ? 0 : (Number(reward.diamondsAwarded) || 0)
            });
        }
        onClose();
    };
    if (!available || !activeQuestion) return <VNDialogueBox sceneMode badgeText={`Encounter locked · ${npcPin.challengeMode}`} lines={[{ text: `Encounter locked. ${availability.reason || "This encounter is unavailable."}`, expression: "guide" }]} onClose={onClose} onComplete={onClose} footerSlot={<button type="button" className="duo-button duo-button-primary" onClick={onClose}>Close</button>} />;
    const scene = buildNpcVnScene({ definition, question: activeQuestion, npcPortraitSrc: getNpcPortraitAsset(npcPin.id), accentColor: zoneAccent });
    const advanceToDecision = (reachedIndex) => {
        const endIndex = Number.isFinite(reachedIndex) ? Math.min(scene.introLines.length - 1, Math.max(0, reachedIndex)) : scene.introLines.length - 1;
        setDecisionSubStep("inspect");
        setShowSituationRef(false);
        setSceneTranscript((previous) => buildDialogueTranscript(previous, scene.introLines, endIndex, { stageLabel: "Briefing" }));
        setStage("decision");
    };
    const phaseIndex = ["intro", "decision", "debrief"].indexOf(stage);
    const statusBar = <div className="npc-scene-status-bar">
        <span className="npc-checkpoint-chip">{npcPin.checkpointLabel || npcPin.challengeMode} · {npcPin.sceneTitle}</span>
        <span className="npc-phase-dots" role="img" aria-label="Encounter progress: Briefing / Decision / Debrief">{["Briefing", "Decision", "Debrief"].map((label, index) => <span key={label} title={label} aria-current={phaseIndex === index ? "step" : undefined} className={`npc-phase-dot${index === phaseIndex ? " is-active" : index < phaseIndex ? " is-complete" : ""}`} />)}</span>
    </div>;
    const submitLabels = { multiple_choice: "Confirm Label", tall_man: "Confirm Tall Man Label", dispensing_defense: "Verify Prescription", sound_alike: "Confirm Spoken Name" };
    const choices = stage === "decision" && decisionSubStep === "decide" ? (activeQuestion.choices || []).map((value) => ({ value, label: value, renderLabel: <TallManText name={value} />, selected: selectedAnswer === value })) : [];
    const propDetails = { multiple_choice: ["Stockroom Intake Sheet", "Stockroom intake verification"], tall_man: ["Shelf & IV Handoff Tag", "Medication handoff tag"], dispensing_defense: ["Simulated Prescription Order", "Simulated Prescription Order"], sound_alike: ["Patient Read-Back Guide", "Patient counseling read-back guide"] };
    const [propTitle, propLabel] = propDetails[activeQuestion.type] || propDetails.multiple_choice;
    const doc = activeQuestion.evidenceDoc;
    const artifact = <ClinicalPropCard compact propKey={getPropKeyForQuestionType(activeQuestion.type)} headerTitle={doc?.documentType || propTitle} badgeText={doc?.statusStamp || "PENDING VERIFICATION"} ariaLabel={doc?.documentType || propLabel}>
        {doc ? <>
            <div className="npc-evidence-meta"><span>{doc.docId}</span><span>Verified Training Artifact</span></div>
            <dl className="npc-evidence-grid">{doc.fields.map((field) => <div key={field.label} className={`npc-evidence-field${field.isFocal ? " is-focal" : ""}${field.isAudio ? " is-audio" : ""}`}>
                <dt>{field.label}</dt>
                <dd>{field.isAudio ? <><AudioPronounceButton drug={activeQuestion} canonicalId={activeQuestion.audioDrugId} /><span>Play &amp; replay spoken order before choosing</span></> : field.isTallMan ? <TallManText name={field.value} /> : field.value}</dd>
            </div>)}</dl>
            <div className="npc-evidence-note"><strong>{doc.note.label}</strong><p>{doc.note.value}</p></div>
        </> : <>
            {activeQuestion.orderContext && <dl className="npc-order-context" aria-label="Medication handoff context">{Object.entries(activeQuestion.orderContext).map(([key, value]) => <div key={key}><dt>{key === "quantity" ? "Qty" : key}</dt><dd>{value}</dd></div>)}</dl>}
            {activeQuestion.rxOrder && <section className="npc-rx-order" aria-label="Simulated Prescription Order"><dl>{Object.entries(activeQuestion.rxOrder).map(([key, value]) => <div key={key} className={`npc-rx-field npc-rx-${key}`}><dt>{key === "quantity" ? "Qty" : key === "alertNote" ? "Alert" : key.replace(/([A-Z])/g, " $1")}</dt><dd>{value}</dd></div>)}</dl></section>}
            {activeQuestion.type === "sound_alike" && <section className="npc-spoken-order"><p>Spoken medication read-back · Play and replay before choosing.</p><AudioPronounceButton drug={activeQuestion} canonicalId={activeQuestion.audioDrugId} /></section>}
        </>}
    </ClinicalPropCard>;
    const challengeLabel = { multiple_choice: "Label Verification", tall_man: "Tall Man Practice", dispensing_defense: "Order Verification", sound_alike: "Medication Read-Back" }[activeQuestion.type] || "Label Verification";
    const situationReferencePanel = <div className="npc-situation-ref-panel" role="region" aria-label="Request and situation reference">
        {artifact}
    </div>;
    const briefingCard = ({ lineIndex, totalLines }) => showSituationRef
        ? <>{statusBar}{situationReferencePanel}</>
        : <section className="npc-briefing-card" aria-label="Checkpoint briefing and stakes">
        {statusBar}
        <p className="npc-briefing-tag">{zoneName} • {npcPin.checkpointLabel || "Checkpoint"}</p>
        <h2>{npcPin.sceneTitle || npcPin.challengeMode}</h2>
        <p className="npc-briefing-scenario">{activeQuestion.scenario || definition.introDialogue}</p>
        <div className="npc-briefing-stakes"><span className="npc-challenge-badge">{challengeLabel}</span>
            {completed ? <span className="npc-reward-chip is-replay">Practice Replay · Claimed</span> : <><span className="npc-reward-chip is-gems"><AppIcon name="diamond" size={13} /> +{definition.diamondsReward}</span><span className="npc-reward-chip is-xp"><AppIcon name="xp" size={13} /> +{definition.xpReward} XP</span></>}
        </div>
        <div className="npc-briefing-beats" role="status" aria-live="polite" aria-label={`Beat ${lineIndex + 1} of ${totalLines}`}>
            <span className="npc-beat-dots" aria-hidden="true">{Array.from({ length: totalLines }, (_, index) => <span key={index} className={`npc-beat-dot${index === lineIndex ? " is-current" : index < lineIndex ? " is-read" : ""}`} />)}</span>
            <span>Beat {lineIndex + 1} of {totalLines}</span>
        </div>
    </section>;
    let topSlot = briefingCard;
    let footerSlot = null;
    let decisionBodySlot = null;
    let lines = scene.introLines;
    if (stage === "decision") {
        lines = scene.decisionLine;
        topSlot = decisionSubStep === "inspect" ? <>{statusBar}{artifact}</> : <div className="npc-decision-topbar">{statusBar}</div>;
        decisionBodySlot = decisionSubStep !== "decide" ? null : activeQuestion.type === "tall_man" ? <QuestionRenderer compact question={activeQuestion} selectedAnswer={selectedAnswer} onSelect={setSelectedAnswer} onSubmit={handleSubmit} isSubmitted={false} /> : activeQuestion.type === "sound_alike" ? <AudioPronounceButton drug={activeQuestion} canonicalId={activeQuestion.audioDrugId} size={16} /> : null;
        footerSlot = decisionSubStep === "inspect" ? <button type="button" className="duo-button duo-button-primary vn-embedded-cta" onClick={() => { playNavTapSound(); setDecisionSubStep("decide"); }}>Done Reading — Answer Question →</button> : <button type="button" className="duo-button duo-button-primary" disabled={!String(selectedAnswer).trim()} onClick={handleSubmit}>{submitLabels[activeQuestion.type]}</button>;
    } else if (stage === "debrief" && evaluation) {
        lines = scene.buildDebriefLines(evaluation, reward);
        topSlot = showSituationRef
            ? <>{statusBar}{situationReferencePanel}</>
            : <>{statusBar}<section className="npc-debrief-card" role="status">
            <div className="npc-debrief-header"><span className={`npc-status-pill ${evaluation.isCorrect ? "is-correct" : "is-review"}`}>{evaluation.isCorrect ? <AppIcon name="check-seal" size={15} /> : <AppIcon name="alert-seal" size={15} />}{evaluation.isCorrect ? "Medication Verified" : "Double-Check Needed"}</span>
                <a className="npc-source-chip" href={activeQuestion.sourceUrl} target="_blank" rel="noreferrer"><ExternalLink size={12} /><span>FDA / ISMP</span></a></div>
            <div className="npc-debrief-chips"><span className="npc-drug-pill"><span>Verified</span><TallManText name={evaluation.correctAnswer} /></span>
                {evaluation.isCorrect && reward && (reward.alreadyCompleted ? <span className="npc-reward-chip is-replay">Practice Replay · Claimed</span> : <><span className="npc-reward-chip is-gems"><AppIcon name="diamond" size={13} /> +{reward.diamondsAwarded}</span><span className="npc-reward-chip is-xp"><AppIcon name="xp" size={13} /> +{reward.xpAwarded} XP</span></>)}
                {!evaluation.isCorrect && <span className="npc-no-hearts-chip">No hearts lost</span>}</div>
            {!evaluation.isCorrect && evaluation.feedbackNote && <p className="npc-clinical-note" role="note"><strong>Tall Man Capitalization:</strong> {evaluation.feedbackNote}</p>}
            <div className="npc-clinical-note"><strong>Safety takeaway</strong><p>{evaluation.explanation}</p></div>
            {saving && <p className="npc-save-status" role="status">Saving encounter reward…</p>}
            {saveError && <div className="npc-save-error" role="alert"><p>{saveError}</p><button type="button" className="duo-button duo-button-primary" onClick={saveCompletion}>Retry Saving Reward</button></div>}
        </section></>;
        footerSlot = evaluation.isCorrect
            ? <button type="button" className="duo-button duo-button-primary" disabled={!reward || saving} onClick={closeScene}>{availability.nextLevelId ? `Continue to ${availability.nextLevelLabel}` : "Return to Pharmacy Map"}</button>
            : <><button type="button" className="duo-button duo-button-primary" onClick={tryAnotherCase}>Try Another Case</button><button type="button" className="npc-return-map" onClick={onClose}>Return to Map</button></>;
    }
    const stageLabels = { intro: "Briefing", decision: "Decision", debrief: "Debrief" };
    const isSituationOpen = stage === "decision" ? decisionSubStep === "inspect" : showSituationRef;
    const toggleSituation = () => {
        playNavTapSound();
        if (stage === "decision") setDecisionSubStep((prev) => prev === "inspect" ? "decide" : "inspect");
        else setShowSituationRef((prev) => !prev);
    };
    const situationToggleButton = <button type="button" className={`vn-header-pill vn-inspect-button ${isSituationOpen ? "is-active" : ""}`} onClick={toggleSituation} aria-pressed={isSituationOpen} aria-label={stage === "decision" ? (decisionSubStep === "inspect" ? "Return to answer choices" : "View request and situation") : (showSituationRef ? "Hide request and situation" : "View request and situation")}><AppIcon name="overview" size={13} /><span>{stage === "decision" ? (decisionSubStep === "inspect" ? "Back to Choices" : "View Request / Situation") : (showSituationRef ? "Hide Situation" : "View Request / Situation")}</span></button>;
    return <VNDialogueBox key={`${npcPin.id}:${activeQuestion.id}:${stage}`} sceneMode allowBack allowMinimize logTitle={`${npcPin.checkpointLabel || npcPin.challengeMode} · ${npcPin.sceneTitle || npcPin.name}`} stageLabel={stageLabels[stage] || ""} sceneClassName={`npc-encounter-overlay npc-encounter-${stage}${stage === "decision" ? ` is-${decisionSubStep}` : ""}`} stageCast={{ left: { speakerName: "Pilly", speakerRole: "Zone Guide", accentColor: "var(--color-primary)" }, right: { speakerName: npcPin.name.split(" (")[0], speakerRole: npcPin.role, npcId: npcPin.id, portraitAlt: npcPin.name, accentColor: zoneAccent } }} lines={lines} transcript={sceneTranscript} badgeText={`${zoneName} · ${npcPin.checkpointLabel || npcPin.challengeMode} · ${npcPin.sceneTitle || ""}`} topSlot={topSlot} choices={choices} onSelectChoice={setSelectedAnswer}
        embedDecisionInBox={stage === "decision"} decisionBodySlot={decisionBodySlot} bareTopSlot={stage === "decision" && decisionSubStep === "decide"}
        headerActionSlot={situationToggleButton}
        hideContinueButton={stage === "decision"} allowSkip={stage === "intro"} actionPrompt="Choose your answer above."
        footerSlot={footerSlot} onClose={closeScene} onSkip={advanceToDecision} onComplete={(reachedIndex) => { if (stage === "intro") advanceToDecision(reachedIndex); else if (stage === "debrief" && reward) closeScene(); }} />;
}
