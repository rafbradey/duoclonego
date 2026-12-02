import { NPC_CASES } from "../data/npcCases.js";

export function getNpcCaseById(npcId) {
    return Object.hasOwn(NPC_CASES, npcId) ? NPC_CASES[npcId] : null;
}

export function isNpcAvailable(npcPin, unit, user, isUnitUnlocked) {
    if (!npcPin || !unit) return { available: false, reason: "Encounter unavailable." };
    if (!isUnitUnlocked) return { available: false, reason: "Earn 24/24 Platinum stars in the preceding zone to enter this zone." };
    const required = Math.max(0, Number(npcPin.unlockAfterLevelIndex) || 0);
    const levels = unit.normalLevels || unit.levels || [];
    const completed = Array.isArray(user?.completed_lessons) ? user.completed_lessons : [];
    const ready = levels.length >= required && levels.slice(0, required).every((level) =>
        completed.includes(level.id) || completed.includes(level.id.replace(/^level_/, "lesson_")));
    return { available: ready, reason: ready ? null : `Clear ${required === 1 ? "Stage 1" : `Stages 1–${required}`} in this zone to assist this NPC.` };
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
