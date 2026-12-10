export const CHALLENGE_DRIVERS = [
    { id: "look_alike", label: "Spelling & Look-Alike Practice", practiceMode: "mistakes" },
    { id: "sound_alike", label: "Sound-Alike Practice", practiceMode: "audio" },
    { id: "tall_man", label: "Tall Man Lettering", practiceMode: "mistakes" },
    { id: "dispensing_defense", label: "Label Check Practice", practiceMode: "mistakes" },
    { id: "matching", label: "Pair Matching", practiceMode: "mistakes" }
];
const count = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
const percentage = (value) => Number.isFinite(Number(value)) ? Math.min(100, Math.max(0, Number(value))) : 0;

export function classifyQuestionDriver(question) {
    if (question?.type === "dispensing_defense") return "dispensing_defense";
    if (question?.type === "sound_alike") return "sound_alike";
    if (question?.type === "tall_man" || question?.subtype === "tall_man_mcq" || question?.isTallManChoice) return "tall_man";
    if (question?.type === "matching") return "matching";
    return "look_alike";
}

export function normalizePerformanceStats(raw) {
    const byDriver = Object.fromEntries(CHALLENGE_DRIVERS.map(({ id }) => {
        const answered = count(raw?.byDriver?.[id]?.answered);
        const correct = Math.min(answered, count(raw?.byDriver?.[id]?.correct));
        return [id, { answered, correct, errors: answered - correct }];
    }));
    const totalAnswered = count(raw?.totalAnswered);
    const pinnedBadges = Array.isArray(raw?.pinned_badges)
        ? [...new Set(raw.pinned_badges.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim()))].slice(0, 3)
        : [];
    return {
        totalAnswered, totalCorrect: Math.min(totalAnswered, count(raw?.totalCorrect)), byDriver,
        pinned_badges: pinnedBadges,
        pinned_badges_customized: Boolean(raw?.pinned_badges_customized),
        recentAttempts: (Array.isArray(raw?.recentAttempts) ? raw.recentAttempts : []).filter((attempt) => attempt && typeof attempt === "object").slice(-20).map((attempt) => ({
            levelId: String(attempt.levelId || attempt.level_id || "unknown"), title: String(attempt.title || "Learning session"),
            accuracy: percentage(attempt.accuracy), score: count(attempt.score), totalQuestions: count(attempt.totalQuestions),
            isPractice: Boolean(attempt.isPractice), completedAt: typeof attempt.completedAt === "string" ? attempt.completedAt : ""
        }))
    };
}

export function getPerformanceOverview(raw) {
    const stats = normalizePerformanceStats(raw);
    const drivers = CHALLENGE_DRIVERS.map((driver) => {
        const values = stats.byDriver[driver.id];
        return { ...driver, ...values, accuracy: values.answered ? Math.round(values.correct / values.answered * 100) : null,
            errorRate: values.answered ? values.errors / values.answered : 0 };
    });
    // Stable ties prefer the driver with more observed errors, then catalog order.
    const primaryVulnerability = drivers.filter((driver) => driver.errors > 0)
        .sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors)[0] || null;
    return { ...stats, drivers, primaryVulnerability,
        accuracy: stats.totalAnswered ? Math.round(stats.totalCorrect / stats.totalAnswered * 100) : null };
}
