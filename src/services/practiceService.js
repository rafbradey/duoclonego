import { allLevels, getQuestionOrigin, lasaOriginMap } from "../data/levels/index.js";
import { getCurrentUser, recordSrsOutcome, getDueSrsPairs } from "./userService.js";
import { getLasaCurriculumZones, getLasaStageFilters } from "./drugService.js";
import { getLasaPairById, generateSoundAlikeQuestion } from "./questionGenerator.js";

/**
 * Shuffles an array using the modern Fisher-Yates algorithm.
 * @param {Array} array - Array to shuffle
 * @returns {Array} New shuffled array copy
 */
function shuffleArray(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function normPairId(id) {
    return String(id || "").trim().toLowerCase().replace("-", "_");
}

function resolveScopedPairIds(zone = "all", stage = "all") {
    const zoneKey = String(zone ?? "all").trim().toLowerCase();
    const stageKey = String(stage ?? "all").trim().toLowerCase();
    if ((!zoneKey || zoneKey === "all") && (!stageKey || stageKey === "all")) {
        return null;
    }

    let allowed = null;
    if (zoneKey && zoneKey !== "all") {
        const zones = getLasaCurriculumZones();
        const match = zones.find(
            (z) =>
                String(z.zoneNumber) === zoneKey ||
                String(z.unitId).toLowerCase() === zoneKey ||
                String(z.zoneKey).toLowerCase() === zoneKey
        );
        allowed = new Set((match?.pairIds || []).map(normPairId));
    }

    if (stageKey && stageKey !== "all") {
        const stageDefs = getLasaStageFilters(zone);
        const matchStage = stageDefs.find(
            (s) =>
                String(s.stageNumber) === stageKey ||
                s.label.toLowerCase() === stageKey ||
                String(s.levelId || "").toLowerCase() === stageKey
        );
        const stageSet = new Set((matchStage?.pairIds || []).map(normPairId));
        allowed = allowed
            ? new Set([...allowed].filter((id) => stageSet.has(id)))
            : stageSet;
    }

    return allowed;
}

function questionMatchesScope(q, allowedPairIds) {
    if (!allowedPairIds) return true;
    if (q?.lasaId && allowedPairIds.has(normPairId(q.lasaId))) return true;
    if (Array.isArray(q?.pairs) && q.pairs.some((p) => p?.lasaId && allowedPairIds.has(normPairId(p.lasaId)))) {
        return true;
    }
    return false;
}

function formatBucketKey(q) {
    if (q?.type === "tall_man" || q?.isTallManChoice || q?.subtype === "tall_man_mcq") return "tall_man";
    if (q?.type === "dispensing_defense") return "dispensing_defense";
    if (q?.type === "sound_alike") return "sound_alike";
    return "visual";
}

/**
 * Generates a practice review session tailored to the user's progress and optional Zone/Stage scope.
 *
 * Supported modes:
 * - "smart": Interleaved Smart Weakness Repair targeting lowest-accuracy & due LASA pairs first
 * - "due": Spaced Repetition review prioritizing pairs due for retrieval
 * - "mistakes": Targeted remediation for flagged mistakes
 * - "audio": Sound-Alike acoustic discrimination & simulated oral telephone orders
 * - "quick": Broad randomized retrieval across unlocked or scoped curriculum
 *
 * @param {Object} options
 * @param {"smart"|"quick"|"mistakes"|"due"|"audio"} [options.mode="quick"] - Practice mode
 * @param {number} [options.count=6] - Number of questions for the session
 * @param {string|number} [options.zone="all"] - Optional Zone filter
 * @param {string|number} [options.stage="all"] - Optional Stage filter
 * @returns {Promise<Object>} Synthetic lesson object ready for LessonSession
 */
export async function generatePracticeSession({ mode = "quick", count = 6, zone = "all", stage = "all" } = {}) {
    const user = await getCurrentUser();
    const completedSet = new Set(user?.completed_lessons || []);
    const mistakesQueue = Array.isArray(user?.mistakes_queue) ? user.mistakes_queue : [];
    const allowedPairIds = resolveScopedPairIds(zone, stage);

    let poolQuestions = [];
    const eligibleLevels = allowedPairIds
        ? allLevels
        : allLevels.filter((lvl) => {
            const isCompleted = completedSet.has(lvl.id) ||
                completedSet.has(String(lvl.id).replace(/^level_/, "lesson_")) ||
                completedSet.has(String(lvl.id).replace(/^lesson_/, "level_"));
            return isCompleted || lvl.unlocked;
        });

    const sourceLevels = eligibleLevels.length > 0 ? eligibleLevels : allLevels.slice(0, 1);

    const availableLasaIds = new Set();
    sourceLevels.forEach((lvl) => {
        if (Array.isArray(lvl.questions)) {
            lvl.questions.forEach((q) => {
                if (!questionMatchesScope(q, allowedPairIds)) return;
                poolQuestions.push(q);
                if (q.lasaId) availableLasaIds.add(q.lasaId);
            });
        }
    });

    if (allowedPairIds && poolQuestions.length === 0) {
        allLevels.forEach((lvl) => {
            (lvl.questions || []).forEach((q) => {
                if (q) {
                    poolQuestions.push(q);
                    if (q.lasaId) availableLasaIds.add(q.lasaId);
                }
            });
        });
    }

    const audioCandidates = [];
    availableLasaIds.forEach((lasaId) => {
        const pair = getLasaPairById(lasaId);
        if (pair) {
            const audioMcq = generateSoundAlikeQuestion(pair, {
                drugSide: "A",
                subtype: "acoustic_mcq",
                idSuffix: `prc_${lasaId}_a`
            });
            const readBack = generateSoundAlikeQuestion(pair, {
                drugSide: "B",
                subtype: "read_back",
                idSuffix: `prc_${lasaId}_b`
            });
            if (audioMcq) audioCandidates.push(audioMcq);
            if (readBack) audioCandidates.push(readBack);
        }
    });

    const uniqueMap = new Map();
    poolQuestions.forEach((q) => {
        if (q && q.id && !uniqueMap.has(q.id)) {
            uniqueMap.set(q.id, q);
        }
    });
    const allCandidates = Array.from(uniqueMap.values());
    let selectedQuestions = [];

    if (mode === "smart") {
        const duePairs = getDueSrsPairs(user);
        const dueLasaIds = new Set(duePairs.map((p) => normPairId(p.lasaId)));
        const srsMap = user?.srs_records || {};
        const mistakeSet = new Set(mistakesQueue);

        const pairScores = new Map();
        const addScore = (pid, pts) => {
            if (!pid) return;
            const key = normPairId(pid);
            pairScores.set(key, (pairScores.get(key) || 0) + pts);
        };

        allCandidates.forEach((q) => {
            if (!q.lasaId) return;
            const key = normPairId(q.lasaId);
            if (!pairScores.has(key)) pairScores.set(key, 0);
            if (mistakeSet.has(q.id)) addScore(key, 100);
        });

        for (const key of pairScores.keys()) {
            if (dueLasaIds.has(key)) addScore(key, 50);
            const rec = srsMap[key] || srsMap[key.replace("_", "-")];
            if (!rec) addScore(key, 18);
            else if (Number(rec.stage) === 0) addScore(key, 35);
            else if (Number(rec.stage) === 1) addScore(key, 12);
            if (Number(rec?.lapses || 0) > 0 || Number(rec?.errors || 0) > 0) addScore(key, 25);
        }

        const rankedPairs = [...pairScores.entries()]
            .sort((a, b) => (b[1] + Math.random() * 4) - (a[1] + Math.random() * 4))
            .map(([key]) => key);

        const nonMatchingCandidates = allCandidates.filter((q) => q.type !== "matching");
        const chosenIds = new Set();
        const lastFormats = [];

        for (const pairKey of rankedPairs) {
            if (selectedQuestions.length >= count) break;
            const pairPool = nonMatchingCandidates.filter(
                (q) => q.lasaId && normPairId(q.lasaId) === pairKey && !chosenIds.has(q.id)
            );
            if (pairPool.length === 0) continue;
            // Prefer interleaving formats across consecutive items
            const avoidedFormat = lastFormats.at(-1);
            const varied = pairPool.filter((q) => formatBucketKey(q) !== avoidedFormat);
            const pool = varied.length > 0 ? varied : pairPool;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            selectedQuestions.push(pick);
            chosenIds.add(pick.id);
            lastFormats.push(formatBucketKey(pick));
        }

        if (selectedQuestions.length < count) {
            const remaining = shuffleArray(nonMatchingCandidates.filter((q) => !chosenIds.has(q.id)));
            selectedQuestions.push(...remaining.slice(0, count - selectedQuestions.length));
        }
    } else if (mode === "audio") {
        const shuffledAudio = shuffleArray(audioCandidates);
        selectedQuestions = shuffledAudio.slice(0, count);

        if (selectedQuestions.length < count) {
            const remaining = allCandidates.filter((q) => !selectedQuestions.some((s) => s.id === q.id));
            const backfill = shuffleArray(remaining).slice(0, count - selectedQuestions.length);
            selectedQuestions.push(...backfill);
        }
    } else if (mode === "due") {
        const duePairs = getDueSrsPairs(user);
        const dueLasaIds = new Set(duePairs.map((p) => p.lasaId));

        const dueCandidates = allCandidates.filter((q) => q.lasaId && dueLasaIds.has(q.lasaId));
        const shuffledDue = shuffleArray(dueCandidates);

        selectedQuestions = shuffledDue.slice(0, count);

        if (selectedQuestions.length < count) {
            const remaining = allCandidates.filter((q) => !selectedQuestions.some((s) => s.id === q.id));
            const backfill = shuffleArray(remaining).slice(0, count - selectedQuestions.length);
            selectedQuestions.push(...backfill);
        }
    } else if (mode === "mistakes") {
        const mistakeCandidates = allCandidates.filter((q) => mistakesQueue.includes(q.id));
        const shuffledMistakes = shuffleArray(mistakeCandidates);

        selectedQuestions = shuffledMistakes.slice(0, count);

        if (selectedQuestions.length < count) {
            const remaining = allCandidates.filter((q) => !selectedQuestions.some((s) => s.id === q.id));
            const backfill = shuffleArray(remaining).slice(0, count - selectedQuestions.length);
            selectedQuestions.push(...backfill);
        }
    } else {
        const combinedPool = [...allCandidates, ...audioCandidates.slice(0, 4)];
        const shuffled = shuffleArray(combinedPool);
        selectedQuestions = shuffled.slice(0, Math.min(count, shuffled.length));
    }

    selectedQuestions = selectedQuestions.map((q) => {
        const origin = getQuestionOrigin(q) || (q.lasaId ? lasaOriginMap.get(q.lasaId) : null);
        if (origin) {
            return {
                ...q,
                ...origin,
                isPractice: true
            };
        }
        return {
            ...q,
            isPractice: true
        };
    });

    let title = "Quick Practice";
    let description = "Quick retrieval practice drawn from your completed LASA curriculum.";

    if (mode === "smart") {
        title = "Smart Weakness Repair";
        description = "Interleaved spaced retrieval targeting your lowest-accuracy and due LASA pairs first.";
    } else if (mode === "audio") {
        title = "Sound-Alike Audio Practice";
        description = "Sharpen oral telephone order comprehension and sound-alike discrimination by ear without visual cues.";
    } else if (mode === "due") {
        title = "Daily Spaced Review";
        description = "Target Look-Alike / Sound-Alike pairs scheduled for optimal long-term memory retention.";
    } else if (mode === "mistakes") {
        title = "Targeted Mistakes Review";
        description = "Target and correct confusable pairs missed in previous sessions to clear them from your queue.";
    }

    return {
        id: "practice",
        practiceMode: mode,
        title,
        description,
        isPractice: true,
        xpReward: 10,
        questions: selectedQuestions
    };
}

/**
 * Evaluates answer outcomes during practice to maintain the user's mistakes queue and SRS intervals.
 * @param {string} questionId - ID of the question
 * @param {boolean} isCorrect - Whether the question was answered correctly
 * @param {string} [lasaId] - Optional LASA pair ID
 */
export async function recordPracticeOutcome(questionId, isCorrect, lasaId = null) {
    if (!questionId && !lasaId) return;
    await recordSrsOutcome({
        questionId,
        lasaId,
        isCorrect
    });
}

/**
 * Unified answer outcome recorder callable from both normal curriculum lessons and practice sessions.
 * @param {Object} params
 * @param {string} params.questionId
 * @param {string} [params.lasaId]
 * @param {boolean} params.isCorrect
 * @param {boolean} [params.isPractice=false]
 */
export async function recordQuestionOutcome({ questionId, lasaId, isCorrect } = {}) {
    if (!questionId && !lasaId) return;
    await recordSrsOutcome({
        questionId,
        lasaId,
        isCorrect
    });
}
