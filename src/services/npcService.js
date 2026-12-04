import { getZoneByUnitId } from "../data/pharmacyZones.js";
import { getEffectiveNpcCaseById } from "./cmsService.js";
import { isAdminZonePreviewEnabled } from "./adminPreviewService.js";

export function getNpcCaseById(npcId) {
    return getEffectiveNpcCaseById(npcId, { preserveSeedIdentity: true });
}

export function isNpcAvailable(npcPin, unit, user, isUnitUnlocked) {
    const levels = unit?.normalLevels || unit?.levels || [];
    const required = Math.max(1, Math.trunc(Number(npcPin?.unlockAfterLevelIndex) || 2));
    const completed = Array.isArray(user?.completed_lessons) ? user.completed_lessons : [];
    const preview = isAdminZonePreviewEnabled(user);
    const ready = Boolean(npcPin && unit && (preview || (isUnitUnlocked && levels.length >= required && levels.slice(0, required).every((level) =>
        completed.includes(level.id) || completed.includes(level.id.replace(/^level_/, "lesson_"))))));
    return { available: ready, requiredStageNumber: required, prerequisiteLevelId: levels[required - 1]?.id || null,
        nextLevelId: required === 5 ? (unit?.masteryLevel?.id || unit?.levels?.[5]?.id || null) : unit?.levels?.[required]?.id || null,
        nextLevelLabel: required === 5 ? "Unit Mastery" : `Stage ${required + 1}`,
        statusLabel: preview && ready ? "Educator Preview" : !isUnitUnlocked ? "Zone Locked" : ready ? (npcPin.gatesMastery ? "Pre-Mastery Sign-Off" : npcPin.checkpointLabel || "NPC Checkpoint") : `Unlocks after Stage ${required}`,
        reason: ready ? null : `Clear Stages 1–${required} in this zone to assist ${npcPin?.name || "this NPC"}.` };
}

export function selectRandomNpcQuestion(npcId, { excludeQuestionId = null, rng = Math.random } = {}) {
    const pool = getNpcCaseById(npcId)?.questions || [];
    if (!pool.length) return null;
    const candidates = pool.length > 1 ? pool.filter((question) => question.id !== excludeQuestionId) : pool;
    const randomIndex = (length) => Math.min(length - 1, Math.max(0, Math.floor(rng() * length) || 0));
    const selected = { ...candidates[randomIndex(candidates.length)] };
    if (Array.isArray(selected.choices)) {
        selected.choices = [...selected.choices];
        for (let i = selected.choices.length - 1; i > 0; i--) {
            const j = randomIndex(i + 1);
            [selected.choices[i], selected.choices[j]] = [selected.choices[j], selected.choices[i]];
        }
    }
    return selected;
}


export function buildNpcVnScene({ definition, question, npcPortraitSrc = null, accentColor = "var(--color-primary)" }) {
    if (!definition || !question) return { introLines: [], decisionLine: [], buildDebriefLines: () => [] };
    const npcLine = (text) => ({ text, speakerName: definition.name.split(" (")[0], speakerRole: definition.role, portraitSrc: npcPortraitSrc, portraitAlt: definition.name, accentColor });
    const pillyLine = (text, expression) => ({ text, speakerName: "Pilly", speakerRole: "Pharmacy Mentor", expression, accentColor: "var(--color-primary)" });
    return {
        introLines: [npcLine(definition.introDialogue), npcLine(question.scenario), pillyLine(definition.pillyCue, "guide")],
        decisionLine: [npcLine(question.prompt)],
        buildDebriefLines: (evaluation) => !evaluation ? [] : [
            npcLine(evaluation.isCorrect ? definition.reactions.npcCorrect : definition.reactions.npcIncorrect),
            pillyLine(evaluation.isCorrect
                ? (definition.gatesMastery ? "Sign-off complete! You’re cleared for Unit Mastery." : definition.reactions.pillyCorrect)
                : definition.reactions.pillyIncorrect, evaluation.isCorrect ? "happy" : "warning")
        ]
    };
}

/** Presentation-only handoff; the existing availability rules remain authoritative. */
export function getPendingPostLevelNpcPin(unit, completedLevelId, user) {
    if (!unit || !completedLevelId) return null;
    const canonicalId = String(completedLevelId).replace(/^lesson_/, "level_");
    const levels = unit.normalLevels || (unit.levels || []).filter((level) => !level.isMasteryLevel && level.type !== "unit_mastery");
    const index = levels.findIndex((level) => level.id === canonicalId);
    if (index < 0) return null;
    const pin = getZoneByUnitId(unit.id)?.npcPins?.find((candidate) => candidate.pathInsertAfterIndex === index);
    if (!pin || user?.completed_npcs?.includes(pin.id)) return null;
    const effectiveUser = { ...user, completed_lessons: [...(user?.completed_lessons || []), canonicalId] };
    return isNpcAvailable(pin, unit, effectiveUser, true).available ? pin : null;
}
