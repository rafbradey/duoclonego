import { getNpcPortraitAsset } from "../config/npcAssets.js";
import lasaData from "./lasaData.json" with { type: "json" };

export const NPC_GUIDE_STAGE_CAST = {
    left: { speakerName: "Pilly", speakerRole: "Pharmacy Mentor" },
    right: { speakerName: "Alex", speakerRole: "Storage Lead", npcId: "npc_storage_assistant" }
};
export const NPC_GUIDE_WELCOME_LINES = [
    { speakerName: "Alex", speakerRole: "Storage Lead", text: "Welcome to your first pharmacy shift! I’m Alex—let’s make sure look-alike labels never slip past us." },
    { speakerName: "Pilly", expression: "guide", text: "Tall Man lettering highlights the exact letters that differ—like predniSONE vs prednisoLONE." },
    { speakerName: "Alex", speakerRole: "Storage Lead", text: "You start with 5 Hearts. Clear stages with zero errors for Platinum, or restore Hearts free in Practice." },
    { speakerName: "Pilly", expression: "happy", text: "Ready for a quick 3-question Trial Shift? No Hearts lost and zero risk—let’s try one together!" }
];

export const TRIAL_Q1_SPOTLIGHT_STEPS = [
    {
        "id": "trial_q1_observe",
        "targetSelector": "[data-trial-target=\"question-prompt\"]",
        "requireTargetClick": false,
        "lines": [
            {
                "speakerName": "Alex",
                "speakerRole": "Pharmacy Mentor",
                "portraitAlt": "Alex · Pharmacy Mentor",
                "text": "Look at prednisone—it looks almost identical to prednisolone! Tall Man lettering capitalizes SONE vs LONE so your eye catches the ending fast."
            }
        ]
    },
    {
        "id": "trial_q1_select",
        "targetSelector": "[data-trial-target=\"guided-choice\"]",
        "requireTargetClick": true,
        "actionPrompt": "Click 1 predniSONE inside the spotlight to select it!",
        "lines": [
            {
                "speakerName": "Alex",
                "speakerRole": "Pharmacy Mentor",
                "portraitAlt": "Alex · Pharmacy Mentor",
                "text": "Now try it yourself! Click predniSONE right here—the capitalized SONE makes it stand out immediately."
            }
        ]
    },
    {
        "id": "trial_q1_check",
        "targetSelector": "[data-guide-target=\"lesson-check-btn\"]",
        "requireTargetClick": true,
        "actionPrompt": "Click CHECK in the bottom-right corner to verify your answer!",
        "lines": [
            {
                "speakerName": "Alex",
                "speakerRole": "Pharmacy Mentor",
                "portraitAlt": "Alex · Pharmacy Mentor",
                "text": "Awesome pick! Now click CHECK below to verify your answer and view the clinical safety takeaway."
            }
        ]
    }
].map((step) => ({ ...step, lines: step.lines.map((line) => ({ ...line, portraitSrc: getNpcPortraitAsset("npc_storage_assistant") })) }));

const TRIAL_HINTS = [
    {
        "speakerName": "Alex",
        "speakerRole": "Pharmacy Mentor",
        "portraitAlt": "Alex · Pharmacy Mentor",
        "text": "Your turn! Both names start with 'hydr-'—pick hydrALAZINE’s look-alike partner, then press CHECK."
    },
    {
        "speakerName": "Alex",
        "speakerRole": "Pharmacy Mentor",
        "portraitAlt": "Alex · Pharmacy Mentor",
        "text": "Last warm-up! Type the capitalized middle letters (PROP) that separate buPROPion from busPIRone, then press CHECK."
    }
].map((line) => ({ ...line, portraitSrc: getNpcPortraitAsset("npc_storage_assistant") }));

export function buildTrialStageLesson() {
    const questions = [
        { id: "trial_q1_tallman_mcq", type: "multiple_choice", subtype: "tall_man_mcq", isTallManChoice: true, prompt: "Which is the correct Tall Man lettering for prednisone?", choices: ["predniSONE", "PREDnisone", "prednISONE", "prednisONE"], correctAnswer: "predniSONE", relatedDrug: "predniSONE", lasaId: "lasa_003" },
        { id: "trial_q2_lasa_pair", type: "multiple_choice", prompt: "Which medication is commonly confused with hydrALAZINE?", choices: ["hydrOXYzine", "buPROPion", "predniSONE", "clonazePAM"], correctAnswer: "hydrOXYzine", relatedDrug: "hydrALAZINE", lasaId: "lasa_002" },
        { id: "trial_q3_tallman_fill", type: "tall_man", subtype: "tall_man_fill_in", scaffold: true, isFinalTask: false, prompt: "Type the distinguishing Tall Man letters:", standardName: "bupropion", tallManName: "buPROPion", prefix: "bu", expectedSegment: "PROP", suffix: "ion", correctAnswer: "PROP", relatedDrug: "buPROPion", lasaId: "lasa_001" }
    ].map((question, index) => {
        const entry = lasaData.entries.find((pair) => pair.id === question.lasaId);
        return { ...question, ...(index > 0 ? { trialHint: TRIAL_HINTS[index - 1] } : {}), riskSummary: entry.riskSummary, feedbackFact: entry.riskSummary, source: entry.source, sourceCitation: entry.sourceCitation, sourceUrl: entry.sourceUrl, explanation: entry.riskSummary };
    });
    return { id: "trial", isTrial: true, isPractice: false, isSessionPrepared: true, title: "Safe Trial Shift", xp_reward: 0, questions, totalQuestions: 3 };
}
