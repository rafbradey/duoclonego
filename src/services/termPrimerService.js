import { getEffectiveLasaPairRecords, DEFAULT_CLINICAL_SAFETY_TIP, decomposeTallManSegments } from "./cmsService.js";

const cleanIds = values => [...new Set(values.filter(id => typeof id === "string" && id.trim()).map(id => id.trim()))];

export function getKnownLasaPairIds(user) {
    const records = user?.srs_records && typeof user.srs_records === "object" ? user.srs_records : {};
    return new Set(cleanIds([...(Array.isArray(user?.seen_lasa_pairs) ? user.seen_lasa_pairs : []),
        ...Object.keys(records), ...Object.values(records).map(record => record?.lasaId)]));
}

export function extractLessonPairIds(lesson) {
    const ids = cleanIds((Array.isArray(lesson?.questions) ? lesson.questions : []).flatMap(q => [q?.lasaId, q?.pairId,
        ...(q?.type === "matching" && Array.isArray(q.pairs) ? q.pairs.map(pair => pair?.lasaId) : [])]));
    return ids.length ? ids : cleanIds(Array.isArray(lesson?.lasaPairIds) ? lesson.lasaPairIds : []);
}

export function getNewTermsForLesson(lesson, user, { includeKnown = false } = {}) {
    if (!lesson || lesson.isPractice || lesson.isTrial || lesson.isClassZone) return [];
    const known = getKnownLasaPairIds(user);
    const records = new Map(getEffectiveLasaPairRecords({ includeArchived: true }).map(pair => [pair.id, pair]));
    return extractLessonPairIds(lesson).filter(id => includeKnown || !known.has(id)).map(id => records.get(id)).filter(Boolean);
}

export function buildTermBriefingCard(pairRecord) {
    const drug = side => {
        const value = pairRecord[`drug${side}`];
        return { tallManName: value.tallManName, genericName: value.genericName,
            classOrIndication: value.classOrIndication || "", segments: decomposeTallManSegments(value.tallManName),
            canonicalAudioId: `${pairRecord.id}_${side.toLowerCase()}` };
    };
    return { id: pairRecord.id, drugA: drug("A"), drugB: drug("B"),
        confusionLabel: pairRecord.verifiedSoundAlike ? "Look-Alike & Sound-Alike" : "Look-Alike Pair",
        highAlert: Boolean(pairRecord.highAlert), clinicalAnchor: (pairRecord.riskSummary || "").trim() || DEFAULT_CLINICAL_SAFETY_TIP };
}

export const MAX_PAIRS_PER_CYCLE = 2;

/**
 * Organizes a prepared stage into at-most-two-pair previews and retrieval cycles,
 * followed by an end-of-stage interleaved check. The two-pair budget is a product
 * constraint, not a clinically validated threshold; see RESEARCH_BACKING.md.
 *
 * Guarantees:
 * - Every sampled question is retained once; unused pool items may supplement the final check.
 * - Every micro-preview cycle shows at most `maxPairsPerCycle` (default 2) pairs.
 * - When `cards` is empty (e.g. Pair Preview toggled OFF), `cycles` is empty.
 *
 * @param {Object} lesson - Prepared lesson object containing `questions`
 * @param {Array<Object>} [cards=[]] - Built TermBriefingCard list for previewable pairs
 * @param {Object} [options]
 * @param {number} [options.maxPairsPerCycle=2]
 * @returns {{ orderedQuestions: Array<Object>, cycles: Array<Object> }}
 */
export function buildMicroChunkPlan(lesson, cards = [], { maxPairsPerCycle = MAX_PAIRS_PER_CYCLE, rawPoolQuestions = null } = {}) {
    const questions = Array.isArray(lesson?.questions) ? lesson.questions : [];
    const safeCards = Array.isArray(cards) ? cards.filter((c) => c && c.id) : [];
    if (questions.length === 0) {
        return { orderedQuestions: [], cycles: [] };
    }

    const cardById = new Map(safeCards.map((c) => [c.id, c]));
    const chunkSize = Math.max(1, Math.min(MAX_PAIRS_PER_CYCLE, Math.trunc(Number(maxPairsPerCycle) || MAX_PAIRS_PER_CYCLE)));

    const singleItems = [];
    const capstoneItems = [];
    for (const q of questions) {
        const pairId = typeof q?.lasaId === "string" && q.lasaId.trim()
            ? q.lasaId.trim()
            : typeof q?.pairId === "string" && q.pairId.trim()
            ? q.pairId.trim()
            : "";
        if (q?.type === "matching" || !pairId) {
            capstoneItems.push(q);
        } else {
            singleItems.push({ q, pairId });
        }
    }

    const pairOrder = [];
    const questionsByPair = new Map();
    for (const item of singleItems) {
        if (!questionsByPair.has(item.pairId)) {
            pairOrder.push(item.pairId);
            questionsByPair.set(item.pairId, []);
        }
        questionsByPair.get(item.pairId).push(item.q);
    }

    const orderedQuestions = [];
    const rawCycles = [];
    const extraInterleaved = [];
    const scheduledCardIds = new Set();
    const usedQuestionIds = new Set();

    for (let i = 0; i < pairOrder.length; i += chunkSize) {
        const chunkPairIds = pairOrder.slice(i, i + chunkSize);
        const triggerIndex = orderedQuestions.length;
        const cycleCards = chunkPairIds.map((id) => cardById.get(id)).filter(Boolean);
        cycleCards.forEach((c) => scheduledCardIds.add(c.id));

        const cycleNumber = Math.floor(i / chunkSize) + 1;
        for (const pairId of chunkPairIds) {
            const list = questionsByPair.get(pairId) || [];
            if (list.length > 0) {
                orderedQuestions.push({
                    ...list[0],
                    _stagePhase: "cycle_practice",
                    _cycleNumber: cycleNumber
                });
                if (list[0]?.id) usedQuestionIds.add(list[0].id);
                for (let k = 1; k < list.length; k += 1) {
                    extraInterleaved.push(list[k]);
                    if (list[k]?.id) usedQuestionIds.add(list[k].id);
                }
            }
        }

        if (cycleCards.length > 0) {
            rawCycles.push({
                cycleIndex: rawCycles.length,
                cycleNumber,
                triggerIndex,
                pairIds: chunkPairIds,
                cards: cycleCards
            });
        }
    }

    const interleavedPool = [...extraInterleaved, ...capstoneItems];
    capstoneItems.forEach((q) => { if (q?.id) usedQuestionIds.add(q.id); });

    // Ensure multi-pair regular stages always finish with a 2-item Interleaved Mixed Check
    // drawing across earlier micro-chunks from the stage's own question pool.
    if (interleavedPool.length < 2 && pairOrder.length >= 2 && Array.isArray(rawPoolQuestions) && rawPoolQuestions.length > 0) {
        const needed = 2 - interleavedPool.length;
        const introducedSet = new Set(pairOrder);
        const pickedPairs = new Set();
        // Prefer drawing from distinct chunks (first chunk + later chunk)
        const candidates = rawPoolQuestions.filter((q) => {
            if (!q || q.type === "matching") return false;
            const pid = typeof q.lasaId === "string" ? q.lasaId.trim() : "";
            return pid && introducedSet.has(pid) && (!q.id || !usedQuestionIds.has(q.id));
        });
        // Pick from distinct chunks first
        const chunkIndexOf = (pid) => Math.floor(pairOrder.indexOf(pid) / chunkSize);
        const usedChunks = new Set();
        for (const q of candidates) {
            if (interleavedPool.length >= 2) break;
            const pid = q.lasaId.trim();
            const cIdx = chunkIndexOf(pid);
            if (!usedChunks.has(cIdx) && !pickedPairs.has(pid)) {
                interleavedPool.push({ ...q, _interleavedBonus: true });
                usedChunks.add(cIdx);
                pickedPairs.add(pid);
                if (q.id) usedQuestionIds.add(q.id);
            }
        }
        // Fill any remaining slot with another distinct introduced pair
        for (const q of candidates) {
            if (interleavedPool.length >= 2 || needed <= 0) break;
            const pid = q.lasaId.trim();
            if (!pickedPairs.has(pid) && (!q.id || !usedQuestionIds.has(q.id))) {
                interleavedPool.push({ ...q, _interleavedBonus: true });
                pickedPairs.add(pid);
                if (q.id) usedQuestionIds.add(q.id);
            }
        }
    }

    if (interleavedPool.length > 0) {
        const interleavedStart = orderedQuestions.length;
        const remainingCapstoneCards = safeCards.filter((c) => !scheduledCardIds.has(c.id));
        for (let i = 0; i < remainingCapstoneCards.length; i += chunkSize) {
            const previewSubset = remainingCapstoneCards.slice(i, i + chunkSize);
            rawCycles.push({
                cycleIndex: rawCycles.length,
                cycleNumber: rawCycles.length + 1,
                triggerIndex: interleavedStart,
                pairIds: previewSubset.map((c) => c.id),
                cards: previewSubset,
                isCapstonePrep: true
            });
        }
        for (const q of interleavedPool) {
            orderedQuestions.push({
                ...q,
                _stagePhase: "interleaved_check",
                _cycleNumber: null
            });
        }
    }

    if (orderedQuestions.length < questions.length) {
        const fallbackCycles = [];
        for (let i = 0; i < safeCards.length; i += chunkSize) {
            const fallbackCards = safeCards.slice(i, i + chunkSize);
            fallbackCycles.push({
                cycleIndex: fallbackCycles.length,
                cycleNumber: fallbackCycles.length + 1,
                totalCycles: Math.ceil(safeCards.length / chunkSize),
                triggerIndex: 0,
                pairIds: fallbackCards.map((c) => c.id),
                cards: fallbackCards
            });
        }
        return {
            orderedQuestions: questions,
            cycles: fallbackCycles
        };
    }

    const totalCycles = rawCycles.length;
    const cycles = rawCycles.map((cycle, idx) => ({
        ...cycle,
        cycleIndex: idx,
        cycleNumber: idx + 1,
        totalCycles
    }));

    return { orderedQuestions, cycles };
}

/**
 * Builds an unassisted, fully interleaved question queue for a Zone's Unit Mastery
 * stage covering all unique LASA pairs with candidate questions across that Zone.
 *
 * @param {Object} rawMasteryLevel - Full Unit Mastery definition with candidate pool
 * @param {Object} unit - Parent Unit definition with `normalLevels`
 * @returns {Array<Object>}
 */
export function buildZoneMasteryInterleavedQuestions(rawMasteryLevel, unit) {
    const pool = Array.isArray(rawMasteryLevel?.questions) ? rawMasteryLevel.questions : [];
    if (pool.length === 0) return [];

    const zonePairIds = new Set();
    const regularLevels = Array.isArray(unit?.normalLevels) ? unit.normalLevels : [];
    for (const lvl of regularLevels) {
        for (const q of lvl.questions || []) {
            if (q?.lasaId) zonePairIds.add(String(q.lasaId).trim());
            if (q?.type === "matching" && Array.isArray(q.pairs)) {
                for (const p of q.pairs) {
                    if (p?.lasaId) zonePairIds.add(String(p.lasaId).trim());
                }
            }
        }
    }

    // Group non-matching mastery questions by lasaId so every zone pair is represented
    const byPair = new Map();
    for (const q of pool) {
        const pid = typeof q?.lasaId === "string" ? q.lasaId.trim() : "";
        if (!pid || q.type === "matching") continue;
        if (!byPair.has(pid)) byPair.set(pid, []);
        byPair.get(pid).push(q);
    }

    const targetIds = zonePairIds.size > 0 ? Array.from(zonePairIds) : Array.from(byPair.keys());
    const selected = [];
    for (const pid of targetIds) {
        const candidates = byPair.get(pid);
        if (!candidates || candidates.length === 0) continue;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        const copy = { ...pick, _stagePhase: "mastery_interleaved", _cycleNumber: null };
        if (Array.isArray(copy.choices) && copy.choices.length > 1) {
            copy.choices = [...copy.choices];
            for (let i = copy.choices.length - 1; i > 0; i -= 1) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy.choices[i], copy.choices[j]] = [copy.choices[j], copy.choices[i]];
            }
        }
        selected.push(copy);
    }

    // Fisher-Yates interleave across the entire zone
    for (let i = selected.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [selected[i], selected[j]] = [selected[j], selected[i]];
    }

    return selected;
}
