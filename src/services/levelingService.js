import { PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../data/customizations.js";

const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
export function xpForLevel(level) {
    const safeLevel = Math.max(1, Math.floor(finite(level, 1) || 1));
    const step = safeLevel - 1;
    return 100 * step + 25 * step * step;
}
export function getLevelTitle(level) {
    if (level >= 15) return "LASA Safety Master";
    if (level >= 10) return "Platinum Chief Pharmacist";
    if (level >= 6) return "Clinical Verifier";
    if (level >= 3) return "Junior Dispenser";
    return "Pharmacy Intern";
}
export function getLevelProgress(totalXp) {
    totalXp = Math.max(0, Math.floor(finite(totalXp, 0)));
    // Invert 25s² + 100s; no loop or hard ceiling even for a large imported XP balance.
    let level = Math.floor(Math.sqrt(totalXp / 25 + 4) - 2) + 1;
    if (xpForLevel(level + 1) <= totalXp) level++;
    if (xpForLevel(level) > totalXp) level--;
    const levelStartXp = xpForLevel(level), nextLevelXp = xpForLevel(level + 1);
    const xpIntoLevel = totalXp - levelStartXp, xpRequiredForNext = nextLevelXp - levelStartXp;
    return { level, title: getLevelTitle(level), totalXp, levelStartXp, nextLevelXp, xpIntoLevel, xpRequiredForNext,
        progressPct: Math.max(0, Math.min(100, Math.round(100 * xpIntoLevel / xpRequiredForNext))) };
}
export function getMilestoneUnlocksForLevel(level) {
    return [...PILLY_COSTUMES_CATALOG, ...PROFILE_BORDERS_CATALOG].filter((item) => item.milestoneOnly && level >= item.minLevel);
}
export function detectLevelUp(previousXp, nextXp) {
    const prev = getLevelProgress(previousXp), next = getLevelProgress(nextXp);
    return { leveledUp: next.level > prev.level, previousLevel: prev.level, newLevel: next.level, newTitle: next.title,
        unlockedMilestones: getMilestoneUnlocksForLevel(next.level).filter((item) => item.minLevel > prev.level) };
}
