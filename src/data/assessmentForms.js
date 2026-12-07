import lasaPairsData from "./lasaPairs.json" with { type: "json" };
import audioMapping from "./audioMapping.json" with { type: "json" };
import { allUnits } from "./levels/index.js";

const ALL_PAIRS = Array.isArray(lasaPairsData?.pairs) ? lasaPairsData.pairs : [];
const HVPT_VOICE_ROTATION = ["bella", "eric", "matilda", "brian"];

const AUDIO_KEY_LOOKUP = Object.keys(audioMapping || {}).reduce((acc, key) => {
    acc[key.toLowerCase()] = key;
    return acc;
}, {});

function buildPairStageLookup() {
    const map = new Map();
    (allUnits || []).forEach((unit, zoneIdx) => {
        const zoneId = zoneIdx + 1;
        const unitLevels = Array.isArray(unit?.levels) ? unit.levels : [];
        const regularLevels = unitLevels.filter((lvl) => lvl.type !== "unit_mastery" && !lvl.isMasteryLevel);
        regularLevels.forEach((lvl) => {
            (lvl.lasaPairIds || []).forEach((rawId) => {
                const pairId = String(rawId || "").trim().toLowerCase().replace("-", "_");
                if (pairId && !map.has(pairId)) {
                    map.set(pairId, {
                        zoneId,
                        unitId: unit.id,
                        stageId: lvl.id,
                        stageNumber: Number(lvl.levelNumber) || zoneId
                    });
                }
            });
        });
        (unit?.lasaPairs || []).forEach((pair) => {
            const pairId = String(pair?.id || "").trim().toLowerCase().replace("-", "_");
            if (pairId && !map.has(pairId)) {
                map.set(pairId, {
                    zoneId,
                    unitId: unit.id,
                    stageId: regularLevels[0]?.id || unitLevels[0]?.id || "level_001",
                    stageNumber: Number(regularLevels[0]?.levelNumber) || 1
                });
            }
        });
    });
    return map;
}

const PAIR_STAGE_LOOKUP = buildPairStageLookup();

export const ASSESSMENT_MODALITY_LABELS = {
    visual_tml: "Official TML Spelling",
    partner_match: "Look-Alike Partner Match",
    audio_hvpt: "Sound-Alike Audio Check",
    lowercase_baseline: "Baseline Capitalization Contrast"
};

export const ASSESSMENT_MODALITIES = Object.keys(ASSESSMENT_MODALITY_LABELS);

export function computeLevenshteinDistance(rawA = "", rawB = "") {
    const a = String(rawA).toLowerCase();
    const b = String(rawB).toLowerCase();
    const rows = a.length + 1;
    const cols = b.length + 1;
    const dp = Array.from({ length: rows }, (_, i) =>
        Array.from({ length: cols }, (__, j) => (i === 0 ? j : j === 0 ? i : 0))
    );
    for (let i = 1; i < rows; i += 1) {
        for (let j = 1; j < cols; j += 1) {
            dp[i][j] = a[i - 1] === b[j - 1]
                ? dp[i - 1][j - 1]
                : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
    }
    return dp[a.length][b.length];
}

export function computeSharedPrefixLength(rawA = "", rawB = "") {
    const a = String(rawA).toLowerCase();
    const b = String(rawB).toLowerCase();
    let idx = 0;
    while (idx < a.length && idx < b.length && a[idx] === b[idx]) {
        idx += 1;
    }
    return idx;
}

export function computeSharedSuffixLength(rawA = "", rawB = "") {
    const a = String(rawA).toLowerCase();
    const b = String(rawB).toLowerCase();
    let idx = 0;
    while (idx < a.length && idx < b.length && a[a.length - 1 - idx] === b[b.length - 1 - idx]) {
        idx += 1;
    }
    return idx;
}

export function computeOrthographicSimilarityPct(rawA = "", rawB = "") {
    const a = String(rawA || "");
    const b = String(rawB || "");
    const maxLen = Math.max(a.length, b.length, 1);
    const distance = computeLevenshteinDistance(a, b);
    return Number(((1 - distance / maxLen) * 100).toFixed(1));
}

function getDrugAudioKey(drug) {
    if (!drug) return null;
    const candidates = [drug.tallManName, drug.genericName, drug.displayName, drug.brandName].filter(Boolean);
    for (const candidate of candidates) {
        const matched = AUDIO_KEY_LOOKUP[String(candidate).trim().toLowerCase()];
        if (matched) return matched;
    }
    return null;
}

function enrichPairMetrics(pair) {
    const meta = PAIR_STAGE_LOOKUP.get(pair.id) || { zoneId: 1, unitId: "unit_1", stageId: "level_001", stageNumber: 1 };
    const nameA = pair.drugA?.tallManName || "";
    const nameB = pair.drugB?.tallManName || "";
    return {
        ...pair,
        zoneId: meta.zoneId,
        unitId: meta.unitId,
        stageId: meta.stageId,
        stageNumber: meta.stageNumber,
        levenshteinDistance: computeLevenshteinDistance(nameA, nameB),
        sharedPrefixLen: computeSharedPrefixLength(nameA, nameB),
        sharedSuffixLen: computeSharedSuffixLength(nameA, nameB),
        orthographicSimilarityPct: computeOrthographicSimilarityPct(nameA, nameB)
    };
}

function partitionParallelPairs() {
    const enriched = ALL_PAIRS.map(enrichPairMetrics);
    const formAPairs = [];
    const formBPairs = [];

    [1, 2, 3, 4].forEach((zoneId) => {
        const zonePairs = enriched
            .filter((pair) => pair.zoneId === zoneId)
            .sort((a, b) => b.orthographicSimilarityPct - a.orthographicSimilarityPct || a.id.localeCompare(b.id));

        zonePairs.forEach((pair, index) => {
            // Offset zone 3 (13 pairs) so Form A has [7,6,6,6]=25 and Form B has [6,6,7,6]=25.
            const putInA = zoneId === 3 ? index % 2 === 1 : index % 2 === 0;
            if (putInA) formAPairs.push(pair);
            else formBPairs.push(pair);
        });
    });

    // Form C (Delayed Retention): 13 from Form A + 12 from Form B sampled across similarity strata [7,6,6,6]=25
    const formCPairs = [];
    [1, 2, 3, 4].forEach((zoneId) => {
        const targetCount = zoneId === 1 ? 7 : 6;
        const zoneSorted = enriched
            .filter((pair) => pair.zoneId === zoneId)
            .sort((a, b) => b.orthographicSimilarityPct - a.orthographicSimilarityPct || a.id.localeCompare(b.id));
        const picked = [];
        for (let i = 0; i < zoneSorted.length && picked.length < targetCount; i += 2) {
            picked.push(zoneSorted[i]);
        }
        // Fallback if fewer than targetCount (always exact: floor(13/2)+1=7 for Z1, 6 for Z2..Z4)
        for (let i = 1; i < zoneSorted.length && picked.length < targetCount; i += 2) {
            picked.push(zoneSorted[i]);
        }
        formCPairs.push(...picked);
    });

    return { A: formAPairs, B: formBPairs, C: formCPairs };
}

function uniqueStrings(list) {
    const seen = new Set();
    const result = [];
    for (const entry of list) {
        const value = String(entry || "").trim();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        result.push(value);
    }
    return result;
}

function buildVisualTmlItem({ formId, orderIndex, pair, flipTarget = false }) {
    // Never pick an all-lowercase drug (e.g., morphine) for visual_tml; reserve it for lowercase_baseline.
    const aIsLower = pair.drugA.tallManName === pair.drugA.tallManName.toLowerCase();
    const bIsLower = pair.drugB.tallManName === pair.drugB.tallManName.toLowerCase();
    const useB = bIsLower ? false : aIsLower ? true : (flipTarget ? orderIndex % 2 === 0 : orderIndex % 2 === 1);
    const targetDrug = useB ? pair.drugB : pair.drugA;
    const rawDistractors = useB ? pair.tallManDistractorsB : pair.tallManDistractorsA;
    const fallbackPool = ALL_PAIRS
        .filter((p) => p.id !== pair.id)
        .flatMap((p) => [p.drugA?.tallManName, p.drugB?.tallManName]);
    const choices = uniqueStrings([targetDrug.tallManName, ...(rawDistractors || []), ...fallbackPool]).slice(0, 4);
    const baseName = targetDrug.genericName || targetDrug.tallManName.toLowerCase();

    return {
        item_id: `form${formId}_q${String(orderIndex).padStart(2, "0")}_${pair.id}`,
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        modality: "visual_tml",
        target_drug: targetDrug.tallManName,
        partner_drug: (useB ? pair.drugA : pair.drugB).tallManName,
        distractor_drugs: choices.filter((c) => c !== targetDrug.tallManName),
        correct_answer: targetDrug.tallManName,
        choices,
        prompt: `Which option shows the official FDA/ISMP Tall Man lettering for "${baseName}"?`,
        subtitle: "Select the exact capitalization pattern highlighting distinguishing letters.",
        audioTargetId: null,
        voiceId: null,
        levenshtein_distance: pair.levenshteinDistance,
        shared_prefix_len: pair.sharedPrefixLen,
        shared_suffix_len: pair.sharedSuffixLen,
        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildPartnerMatchItem({ formId, orderIndex, pair, flipTarget = false }) {
    const useB = flipTarget ? orderIndex % 2 === 0 : orderIndex % 2 === 1;
    const promptDrug = useB ? pair.drugB : pair.drugA;
    const partnerDrug = useB ? pair.drugA : pair.drugB;
    const extraPool = ALL_PAIRS
        .filter((p) => p.id !== pair.id)
        .flatMap((p) => [p.drugA?.tallManName, p.drugB?.tallManName])
        .filter((name) => name !== promptDrug.tallManName && name !== partnerDrug.tallManName);

    const choices = uniqueStrings([
        partnerDrug.tallManName,
        ...(pair.distractors || []).filter((d) => d !== promptDrug.tallManName),
        ...extraPool
    ]).slice(0, 4);

    return {
        item_id: `form${formId}_q${String(orderIndex).padStart(2, "0")}_${pair.id}`,
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        modality: "partner_match",
        target_drug: partnerDrug.tallManName,
        partner_drug: promptDrug.tallManName,
        distractor_drugs: choices.filter((c) => c !== partnerDrug.tallManName),
        correct_answer: partnerDrug.tallManName,
        choices,
        prompt: `On FDA/ISMP LASA lists, which medication is the primary look-alike or sound-alike partner for ${promptDrug.tallManName}?`,
        subtitle: "Identify the high-risk confusable partner drug name.",
        audioTargetId: null,
        voiceId: null,
        levenshtein_distance: pair.levenshteinDistance,
        shared_prefix_len: pair.sharedPrefixLen,
        shared_suffix_len: pair.sharedSuffixLen,
        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildAudioHvptItem({ formId, orderIndex, audioIdx, pair, flipTarget = false }) {
    const useB = flipTarget ? orderIndex % 2 === 0 : orderIndex % 2 === 1;
    const targetDrug = useB ? pair.drugB : pair.drugA;
    const partnerDrug = useB ? pair.drugA : pair.drugB;
    const targetDistractors = useB ? pair.tallManDistractorsB : pair.tallManDistractorsA;
    const audioTargetId = getDrugAudioKey(targetDrug) || targetDrug.tallManName;
    const voiceId = HVPT_VOICE_ROTATION[audioIdx % HVPT_VOICE_ROTATION.length];

    const choices = uniqueStrings([
        targetDrug.tallManName,
        partnerDrug.tallManName,
        ...(targetDistractors || []).slice(0, 2),
        ...(pair.distractors || [])
    ]).slice(0, 4);

    return {
        item_id: `form${formId}_q${String(orderIndex).padStart(2, "0")}_${pair.id}`,
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        modality: "audio_hvpt",
        target_drug: targetDrug.tallManName,
        partner_drug: partnerDrug.tallManName,
        distractor_drugs: choices.filter((c) => c !== targetDrug.tallManName),
        correct_answer: targetDrug.tallManName,
        choices,
        prompt: "Listen to the spoken medication name, then choose its exact official spelling.",
        subtitle: "Play the recording and distinguish the target spelling from sound-alike distractors.",
        audioTargetId,
        voiceId,
        levenshtein_distance: pair.levenshteinDistance,
        shared_prefix_len: pair.sharedPrefixLen,
        shared_suffix_len: pair.sharedSuffixLen,
        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildLowercaseBaselineItem({ formId, orderIndex, pair }) {
    const bIsAllLowercase = pair.drugB?.tallManName === pair.drugB?.tallManName?.toLowerCase();
    if (bIsAllLowercase) {
        const target = pair.drugB.tallManName;
        const choices = uniqueStrings([target, ...(pair.tallManDistractorsB || [])]).slice(0, 4);
        return {
            item_id: `form${formId}_q${String(orderIndex).padStart(2, "0")}_${pair.id}`,
            form_id: formId,
            pair_id: pair.id,
            zone_id: pair.zoneId,
            stage_id: pair.stageId,
            modality: "lowercase_baseline",
            target_drug: target,
            partner_drug: pair.drugA.tallManName,
            distractor_drugs: choices.filter((c) => c !== target),
            correct_answer: target,
            choices,
            prompt: `Paired with ${pair.drugA.tallManName} on ISMP lists, which official spelling remains all-lowercase without Tall Man capitals?`,
            subtitle: "Distinguish official all-lowercase baseline drugs from false Tall Man capitalizations.",
            audioTargetId: null,
            voiceId: null,
            levenshtein_distance: pair.levenshteinDistance,
            shared_prefix_len: pair.sharedPrefixLen,
            shared_suffix_len: pair.sharedSuffixLen,
            orthographic_similarity_pct: pair.orthographicSimilarityPct
        };
    }

    const correctPairLabel = `${pair.drugA.tallManName}  ↔  ${pair.drugB.tallManName}`;
    const lowerPairLabel = `${pair.drugA.tallManName.toLowerCase()}  ↔  ${pair.drugB.tallManName.toLowerCase()}`;
    const trapOneLabel = `${pair.tallManDistractorsA?.[0] || pair.drugA.genericName}  ↔  ${pair.tallManDistractorsB?.[0] || pair.drugB.genericName}`;
    const trapTwoLabel = `${pair.tallManDistractorsA?.[1] || pair.drugA.tallManName.toUpperCase()}  ↔  ${pair.tallManDistractorsB?.[1] || pair.drugB.tallManName.toUpperCase()}`;
    const choices = uniqueStrings([correctPairLabel, lowerPairLabel, trapOneLabel, trapTwoLabel]).slice(0, 4);

    return {
        item_id: `form${formId}_q${String(orderIndex).padStart(2, "0")}_${pair.id}`,
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        modality: "lowercase_baseline",
        target_drug: pair.drugA.tallManName,
        partner_drug: pair.drugB.tallManName,
        distractor_drugs: choices.filter((c) => c !== correctPairLabel),
        correct_answer: correctPairLabel,
        choices,
        prompt: `Which label pair replaces plain all-lowercase (${pair.drugA.tallManName.toLowerCase()} / ${pair.drugB.tallManName.toLowerCase()}) with official FDA/ISMP Tall Man capitalization?`,
        subtitle: "Contrast unformatted lowercase text against accurate distinguishing uppercase cues.",
        audioTargetId: null,
        voiceId: null,
        levenshtein_distance: pair.levenshteinDistance,
        shared_prefix_len: pair.sharedPrefixLen,
        shared_suffix_len: pair.sharedSuffixLen,
        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildFormItems(formId, rawPairs) {
    const flipTarget = formId === "C";
    const chosenMap = new Map();

    // 1. Allocate 4 lowercase_baseline items first (prioritize morphine / brand baselines, spread across zones)
    const lowerCandidates = [...rawPairs].sort((a, b) => {
        const aScore = (a.drugB?.tallManName === a.drugB?.tallManName?.toLowerCase() ? 100 : 0)
            + (a.drugA?.isBrand ? 25 : 0);
        const bScore = (b.drugB?.tallManName === b.drugB?.tallManName?.toLowerCase() ? 100 : 0)
            + (b.drugA?.isBrand ? 25 : 0);
        return bScore - aScore || a.zoneId - b.zoneId || a.id.localeCompare(b.id);
    });
    const lowerSelected = [];
    const seenLowerZones = new Set();
    for (const pair of lowerCandidates) {
        if (lowerSelected.length >= 4) break;
        if (!seenLowerZones.has(pair.zoneId)) {
            seenLowerZones.add(pair.zoneId);
            lowerSelected.push(pair);
            chosenMap.set(pair.id, "lowercase_baseline");
        }
    }
    for (const pair of lowerCandidates) {
        if (lowerSelected.length >= 4) break;
        if (!chosenMap.has(pair.id)) {
            lowerSelected.push(pair);
            chosenMap.set(pair.id, "lowercase_baseline");
        }
    }

    // 2. Allocate 5 audio_hvpt items from verifiedSoundAlike pairs across all zones
    const audioCandidates = rawPairs.filter((pair) => !chosenMap.has(pair.id) && pair.verifiedSoundAlike);
    const audioSelected = [];
    const seenAudioZones = new Set();
    for (const pair of audioCandidates) {
        if (audioSelected.length >= 5) break;
        if (!seenAudioZones.has(pair.zoneId)) {
            seenAudioZones.add(pair.zoneId);
            audioSelected.push(pair);
            chosenMap.set(pair.id, "audio_hvpt");
        }
    }
    for (const pair of audioCandidates) {
        if (audioSelected.length >= 5) break;
        if (!chosenMap.has(pair.id)) {
            audioSelected.push(pair);
            chosenMap.set(pair.id, "audio_hvpt");
        }
    }

    // 3. Allocate 7 partner_match items interleaved by zone across remaining pairs
    const remaining = rawPairs.filter((pair) => !chosenMap.has(pair.id));
    remaining.forEach((pair, idx) => {
        chosenMap.set(pair.id, idx < 7 ? "partner_match" : "visual_tml");
    });

    // 4. Preserve Zone progression 1..4 in delivery order while lightly interleaving modalities
    const orderedPairs = [...rawPairs].sort((a, b) => a.zoneId - b.zoneId || a.orthographicSimilarityPct - b.orthographicSimilarityPct);
    let audioCursor = 0;
    return orderedPairs.map((pair, index) => {
        const orderIndex = index + 1;
        const modality = chosenMap.get(pair.id) || "visual_tml";
        if (modality === "lowercase_baseline") {
            return buildLowercaseBaselineItem({ formId, orderIndex, pair });
        }
        if (modality === "audio_hvpt") {
            const item = buildAudioHvptItem({ formId, orderIndex, audioIdx: audioCursor, pair, flipTarget });
            audioCursor += 1;
            return item;
        }
        if (modality === "partner_match") {
            return buildPartnerMatchItem({ formId, orderIndex, pair, flipTarget });
        }
        return buildVisualTmlItem({ formId, orderIndex, pair, flipTarget });
    });
}

function buildFormsRegistry() {
    const partitions = partitionParallelPairs();
    return {
        A: buildFormItems("A", partitions.A),
        B: buildFormItems("B", partitions.B),
        C: buildFormItems("C", partitions.C)
    };
}

export const ASSESSMENT_FORMS = buildFormsRegistry();

export function getAssessmentFormItems(formId = "A") {
    const clean = String(formId || "A").trim().toUpperCase();
    return ASSESSMENT_FORMS[clean] || ASSESSMENT_FORMS.A;
}

function hashSeed(input) {
    let hash = 2166136261;
    const text = String(input || "seed");
    for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

export function getShuffledItemChoices(item, userSeed = "anon") {
    const base = Array.isArray(item?.choices) ? [...item.choices] : [];
    let state = hashSeed(`${userSeed}:${item?.form_id || "A"}:${item?.item_id || ""}`) || 1;
    for (let i = base.length - 1; i > 0; i -= 1) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const j = state % (i + 1);
        [base[i], base[j]] = [base[j], base[i]];
    }
    return base;
}

export function getFormPsychometricSummary(formId = "A") {
    const items = getAssessmentFormItems(formId);
    const total = items.length || 1;
    const meanSimilarityPct = Number(
        (items.reduce((sum, item) => sum + (Number(item.orthographic_similarity_pct) || 0), 0) / total).toFixed(2)
    );
    const meanLevenshtein = Number(
        (items.reduce((sum, item) => sum + (Number(item.levenshtein_distance) || 0), 0) / total).toFixed(2)
    );
    const zoneCounts = [1, 2, 3, 4].reduce((acc, zoneId) => {
        acc[zoneId] = items.filter((item) => item.zone_id === zoneId).length;
        return acc;
    }, {});
    const modalityCounts = ASSESSMENT_MODALITIES.reduce((acc, mod) => {
        acc[mod] = items.filter((item) => item.modality === mod).length;
        return acc;
    }, {});
    return {
        formId,
        itemCount: items.length,
        meanSimilarityPct,
        meanLevenshtein,
        zoneCounts,
        modalityCounts
    };
}
