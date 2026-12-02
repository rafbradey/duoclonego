import { getAllQuests } from "./questService.js";

export function formatSessionDuration(startedAt, completedAt, totalQuestions = 1) {
    const missing = { elapsedSeconds: null, elapsedLabel: "—", paceLabel: "Session complete" };
    if (startedAt == null || completedAt == null || startedAt === "" || completedAt === "") return missing;
    const start = new Date(startedAt).getTime();
    const end = new Date(completedAt).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return missing;
    const elapsedSeconds = Math.max(1, Math.round((end - start) / 1000));
    const count = Number(totalQuestions);
    const divisor = Number.isFinite(count) ? Math.max(1, count) : 1;
    return { elapsedSeconds,
        elapsedLabel: elapsedSeconds < 60 ? `${elapsedSeconds}s` : `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`,
        paceLabel: `${Math.max(1, Math.round(elapsedSeconds / divisor))}s / Q` };
}

export function getTriggeredQuestProgress(prevUser, updatedUser, today) {
    if (!prevUser || !updatedUser) return [];
    const previous = new Map(getAllQuests(prevUser, today).all.map((quest) => [quest.id, quest]));
    return getAllQuests(updatedUser, today).all.flatMap((after) => {
        const before = previous.get(after.id) || { current: 0, canClaim: false };
        const delta = Math.max(0, after.current - before.current);
        const newlyClaimable = !before.canClaim && after.canClaim;
        return delta > 0 || newlyClaimable ? [{ id: after.id, title: after.title, category: after.category,
            current: after.current, target: after.target, delta, percentage: after.percentage,
            newlyClaimable, diamondsReward: after.diamondsReward }] : [];
    }).sort((a, b) => Number(b.newlyClaimable) - Number(a.newlyClaimable) || b.delta - a.delta).slice(0, 3);
}

export function getPillyCompletionMood({ isPractice = false, accuracy = 0, starsEarned = 0, isPlatinum = false } = {}) {
    if (isPractice) return accuracy >= 80
        ? { expression: "happy", animation: "dance", line: "Sharp recall! Practice keeps those high-risk pairs locked in." }
        : { expression: "thinking", animation: "float", line: "Good warm-up—review the missed pairs below to build speed." };
    if (isPlatinum || starsEarned >= 4) return { expression: "happy", animation: "dance", line: "Zero dispensing errors! Flawless 4-Star Platinum clearance." };
    if (starsEarned === 3 || accuracy >= 80) return { expression: "happy", animation: "bounce", line: "Strong shift! One clean run with 0 errors unlocks 4-Star Platinum." };
    if (starsEarned >= 1) return { expression: "neutral", animation: "bounce", line: "Solid progress—tighten those missed pairs to boost your star rank." };
    return { expression: "warning", animation: "float", line: "Watch out for those look-alike traps! Review each rationale and retry." };
}
