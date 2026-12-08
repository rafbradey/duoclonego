/**
 * @deprecated Legacy in-app 12-item counterbalanced assessment bank (Form A & Form B).
 * Formal study assessments (25-item Pre-Test, Immediate Post-Test, 1-Week Follow-Up Test,
 * and 16-item PSSUQ) have moved to external Paper / Google Docs instruments.
 * Retained intact for historical Admin analytics, CSV exports, and regression coverage.
 */
import lasaPairsData from "./lasaPairs.json" with { type: "json" };
import audioMapping from "./audioMapping.json" with { type: "json" };
import audioVoices from "./audioVoices.json" with { type: "json" };
import { allUnits } from "./levels/index.js";

const ALL_PAIRS = Array.isArray(lasaPairsData?.pairs) ? lasaPairsData.pairs : [];
const HVPT_VOICE_ROTATION = audioVoices.voices.map((voice) => voice.key);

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
                        stageId: lvl.id,
                    });
                }
            });
        });
        (unit?.lasaPairs || []).forEach((pair) => {
            const pairId = String(pair?.id || "").trim().toLowerCase().replace("-", "_");
            if (pairId && !map.has(pairId)) {
                map.set(pairId, {
                    zoneId,
                    stageId: regularLevels[0]?.id || unitLevels[0]?.id || "level_001",
                });
            }
        });
    });
    return map;
}

const PAIR_STAGE_LOOKUP = buildPairStageLookup();

export const ASSESSMENT_ITEM_COUNT = 12;
export const ASSESSMENT_TRAINED_COUNT = 8;
export const ASSESSMENT_TRANSFER_COUNT = 4;
export const ASSESSMENT_BANK_VERSION = 3;
export const ASSESSMENT_SOURCE_URL = "https://www.ismp.org/system/files/resources/2023-01/ISMP_Tallman_Letters_012523_MS5087%20(2).pdf";

export const ASSESSMENT_ITEM_CATEGORIES = {
    trained: "Trained Curriculum",
    transfer: "Held-Out Novel Transfer",
    warmup: "UI Warm-Up"
};

export const ASSESSMENT_MODALITY_LABELS = {
    visual_tml: "Official TML Spelling",
    partner_match: "Look-Alike Partner Match",
    audio_hvpt: "Sound-Alike Audio Check",
    lowercase_baseline: "Baseline Capitalization Contrast"
};

export const ASSESSMENT_MODALITIES = Object.keys(ASSESSMENT_MODALITY_LABELS);

// Official FDA/ISMP Look-Alike Sound-Alike pairs held out completely from gameplay/SRS (0% overlap with lasaPairs.json)
export const HELD_OUT_TRANSFER_PAIRS = {
    A: [
        {
            id: "transfer_001",
            preferredModality: "visual_tml",
            drugA: { tallManName: "carBAMazepine", genericName: "carbamazepine" },
            drugB: { tallManName: "OXcarbazepine", genericName: "oxcarbazepine" },
            tallManDistractorsA: ["CARbamazepine", "carbaMAzepine", "CARBAMazepine"],
            tallManDistractorsB: ["oxCARbazepine", "OXCARbazepine", "oxcarbaZEPine"],
        },
        {
            id: "transfer_002",
            preferredModality: "partner_match",
            drugA: { tallManName: "quiNIDine", genericName: "quinidine" },
            drugB: { tallManName: "quiNINE", genericName: "quinine" },
            tallManDistractorsB: ["QUInine", "QUINIne", "quiniNE"],
        },
        {
            id: "transfer_003",
            preferredModality: "visual_tml",
            drugA: { tallManName: "valACYclovir", genericName: "valacyclovir" },
            drugB: { tallManName: "valGANciclovir", genericName: "valganciclovir" },
            tallManDistractorsA: ["VALacyclovir", "valacyCLOVir", "VALacyCLOVir"],
            tallManDistractorsB: ["VALganciclovir", "valganCIClovir", "VALganCIClovir"],
        },
        {
            id: "transfer_004",
            preferredModality: "lowercase_baseline",
            drugA: { tallManName: "penicillAMINE", genericName: "penicillamine" },
            drugB: { tallManName: "penicillin", genericName: "penicillin" },
            tallManDistractorsA: ["peniCILLamine", "PENICillamine", "penicillAMINE"],
            tallManDistractorsB: ["PENicillin", "peniCILLin", "PENICillin"],
        }
    ],
    B: [
        {
            id: "transfer_005",
            preferredModality: "visual_tml",
            drugA: { tallManName: "rifAMPin", genericName: "rifampin" },
            drugB: { tallManName: "rifAXIMin", genericName: "rifaximin" },
            tallManDistractorsA: ["RIfampin", "rifamPIN", "RIFAMPin"],
            tallManDistractorsB: ["RIfaximin", "RIFAXimin", "riFAXimin"],
        },
        {
            id: "transfer_006",
            preferredModality: "partner_match",
            drugA: { tallManName: "miFEPRIStone", genericName: "mifepristone" },
            drugB: { tallManName: "miSOPROStol", genericName: "misoprostol" },
            tallManDistractorsB: ["MIsoprostol", "misoPROStol", "MISOPROstol"],
        },
        {
            id: "transfer_007",
            preferredModality: "visual_tml",
            drugA: { tallManName: "metyraPONE", genericName: "metyrapone" },
            drugB: { tallManName: "metyroSINE", genericName: "metyrosine" },
            tallManDistractorsA: ["METYRapone", "metyRAPone", "METYRAPONE"],
            tallManDistractorsB: ["METYRosine", "metyROSine", "METYROSINE"],
        },
        {
            id: "transfer_008",
            preferredModality: "lowercase_baseline",
            drugA: { tallManName: "ISOtretinoin", genericName: "isotretinoin" },
            drugB: { tallManName: "tretinoin", genericName: "tretinoin" },
            tallManDistractorsA: ["ISOtretinoin", "isotretiNOIN", "ISOTRETinoin"],
            tallManDistractorsB: ["TRETinoin", "tretiNOIN", "TREtinoin"],
        }
    ]
};

export const WARMUP_PAIR = {
    id: "warmup_001",
    drugA: { tallManName: "SUMAtriptan", genericName: "sumatriptan" },
    drugB: { tallManName: "ZOLMitriptan", genericName: "zolmitriptan" },
    tallManDistractorsA: ["sumaTRIPtan", "SUmatriptan", "sumatripTAN"]
};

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

function enrichPairMetrics(pair, itemCategory = "trained") {
    const isTransfer = itemCategory === "transfer";
    const meta = isTransfer
        ? { zoneId: null, stageId: "held_out_transfer" }
        : (PAIR_STAGE_LOOKUP.get(pair.id) || { zoneId: 1, stageId: "level_001" });
    const nameA = pair.drugA?.tallManName || "";
    const nameB = pair.drugB?.tallManName || "";
    return {
        ...pair,
        itemCategory: isTransfer ? "transfer" : "trained",
        isTransfer,
        zoneId: meta.zoneId,
        stageId: meta.stageId,
        levenshteinDistance: computeLevenshteinDistance(nameA, nameB),


        orthographicSimilarityPct: computeOrthographicSimilarityPct(nameA, nameB)
    };
}

function partitionParallelPairs() {
    // Four disjoint pairs per Zone 1–2: all trained targets are covered by the default 12-Stage intervention.
    const idsA = ["009", "003", "001", "011", "017", "024", "015", "020"];
    const idsB = ["002", "004", "005", "006", "018", "025", "016", "021"];
    const select = (ids) => ids.map((id) => enrichPairMetrics(ALL_PAIRS.find((p) => p.id === `lasa_${id}`)));
    const a = select(idsA);
    const b = select(idsB);
    const transferA = HELD_OUT_TRANSFER_PAIRS.A.map((p) => enrichPairMetrics(p, "transfer"));
    const transferB = HELD_OUT_TRANSFER_PAIRS.B.map((p) => enrichPairMetrics(p, "transfer"));
    return {
        A: { trained: a, transfer: transferA },
        B: { trained: b, transfer: transferB }
    };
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

function buildVisualTmlItem({ formId, pair }) {
    // Never pick an all-lowercase drug (e.g., morphine/penicillin/tretinoin) for visual_tml; reserve for lowercase_baseline.
    const aIsLower = pair.drugA.tallManName === pair.drugA.tallManName.toLowerCase();
    const bIsLower = pair.drugB.tallManName === pair.drugB.tallManName.toLowerCase();
    const useB = aIsLower && !bIsLower;
    const targetDrug = useB ? pair.drugB : pair.drugA;
    const rawDistractors = useB ? pair.tallManDistractorsB : pair.tallManDistractorsA;
    const choices = uniqueStrings([
        targetDrug.tallManName,
        ...(rawDistractors || []).filter((v) => v.toLowerCase() === targetDrug.tallManName.toLowerCase()),
        targetDrug.tallManName.toLowerCase(), targetDrug.tallManName.toUpperCase(),
        targetDrug.tallManName[0].toUpperCase() + targetDrug.tallManName.slice(1).toLowerCase()
    ]).slice(0, 4);
    const baseName = targetDrug.genericName || targetDrug.tallManName.toLowerCase();
    const itemCategory = pair.isTransfer ? "transfer" : "trained";

    return {
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        item_category: itemCategory,
        is_transfer: Boolean(pair.isTransfer),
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


        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildPartnerMatchItem({ formId, pair }) {
    const promptDrug = pair.drugA;
    const partnerDrug = pair.drugB;
    const distractors = {
        lasa_001: ["traMADol", "traZODone", "clomiPHENE"],
        lasa_011: ["hydrALAZINE", "hydrOXYzine", "niCARdipine"],
        lasa_017: ["DOCEtaxel", "PACLitaxel", "CARBOplatin"],
        lasa_005: ["clomiPHENE", "clomiPRAMINE", "chlorproMAZINE"],
        lasa_006: ["clomiPHENE", "clomiPRAMINE", "niCARdipine"],
        lasa_018: ["azaCITIDine", "azaTHIOprine", "DAUNOrubicin"],
        transfer_002: ["quinAPRIL", "QUEtiapine", "clomiPRAMINE"],
        transfer_006: ["metFORMIN", "metroNIDAZOLE", "mitoXANTRONE"]
    };
    const choices = [partnerDrug.tallManName, ...distractors[pair.id]];
    const itemCategory = pair.isTransfer ? "transfer" : "trained";

    return {
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        item_category: itemCategory,
        is_transfer: Boolean(pair.isTransfer),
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


        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildAudioHvptItem({ formId, audioIdx, pair }) {
    const targetDrug = pair.drugA;
    const partnerDrug = pair.drugB;
    const audioTargetId = getDrugAudioKey(targetDrug);
    const voiceId = HVPT_VOICE_ROTATION[audioIdx % HVPT_VOICE_ROTATION.length];
    const itemCategory = pair.isTransfer ? "transfer" : "trained";
    const audioDistractors = {
        lasa_024: ["ALPRAZolam", "LORazepam"],
        lasa_015: ["DOCEtaxel", "PACLitaxel"],
        lasa_020: ["niMODipine", "amLODIPine"],
        lasa_025: ["acetaZOLAMIDE", "acetoHEXAMIDE"],
        lasa_016: ["DAUNOrubicin", "DOXOrubicin"],
        lasa_021: ["hydrALAZINE", "hydrOXYzine"]
    };
    const choices = [targetDrug.tallManName, partnerDrug.tallManName, ...audioDistractors[pair.id]];

    return {
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        item_category: itemCategory,
        is_transfer: Boolean(pair.isTransfer),
        modality: "audio_hvpt",
        target_drug: targetDrug.tallManName,
        partner_drug: partnerDrug.tallManName,
        distractor_drugs: choices.filter((c) => c !== targetDrug.tallManName),
        correct_answer: targetDrug.tallManName,
        choices,
        prompt: "Listen to the medication name, then select the name you hear.",
        subtitle: "Play the recording and distinguish the target spelling from sound-alike distractors.",
        audioTargetId,
        voiceId,
        levenshtein_distance: pair.levenshteinDistance,


        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildLowercaseBaselineItem({ formId, pair }) {
    const itemCategory = pair.isTransfer ? "transfer" : "trained";
    const target = pair.drugB.tallManName;
    const choices = uniqueStrings([target, ...(pair.tallManDistractorsB || [])]).slice(0, 4);
    return {
        form_id: formId,
        pair_id: pair.id,
        zone_id: pair.zoneId,
        stage_id: pair.stageId,
        item_category: itemCategory,
        is_transfer: Boolean(pair.isTransfer),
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


        orthographic_similarity_pct: pair.orthographicSimilarityPct
    };
}

function buildItemForModality({ formId, pair, modality, audioCursorRef }) {
    if (modality === "lowercase_baseline") {
        return buildLowercaseBaselineItem({ formId, pair });
    }
    if (modality === "audio_hvpt") {
        const item = buildAudioHvptItem({ formId, audioIdx: audioCursorRef.current, pair });
        audioCursorRef.current += 1;
        return item;
    }
    if (modality === "partner_match") {
        return buildPartnerMatchItem({ formId, pair });
    }
    return buildVisualTmlItem({ formId, pair });
}

function buildFormItems(formId, partition) {
    const trained = [...partition.trained];
    // The two visual trained items include the morphine baseline where available.
    trained.sort((a, b) => Number(b.id === "lasa_009") - Number(a.id === "lasa_009"));
    const audioCursorRef = { current: 0 };
    const build = (pair, modality) => buildItemForModality({
        formId, pair, modality, audioCursorRef
    });
    const visual = [
        ...trained.slice(0, 2).map((p) => build(p, p.id === "lasa_009" ? "lowercase_baseline" : "visual_tml")),
        ...partition.transfer.filter((p) => p.preferredModality !== "partner_match").map((p) => build(p, p.preferredModality))
    ];
    const partners = [
        ...trained.slice(2, 5).map((p) => build(p, "partner_match")),
        ...partition.transfer.filter((p) => p.preferredModality === "partner_match").map((p) => build(p, "partner_match"))
    ];
    const audio = trained.slice(5).map((p) => build(p, "audio_hvpt"));
    return [...visual, ...partners, ...audio].map((item, i) => ({
        ...item,
        item_id: `v3_form${formId}_q${String(i + 1).padStart(2, "0")}_${item.pair_id}`,
        subscale: item.item_category,
        difficulty_tier: i < 4 ? "easy" : i < 9 ? "medium" : "hard",
        bank_version: ASSESSMENT_BANK_VERSION,
        source_url: ASSESSMENT_SOURCE_URL
    }));
}

export function getAssessmentWarmupItem() {
    const target = WARMUP_PAIR.drugA.tallManName;
    const choices = uniqueStrings([target, ...WARMUP_PAIR.tallManDistractorsA]).slice(0, 4);
    return {
        item_id: "warmup_001",
        form_id: "WARMUP",
        pair_id: WARMUP_PAIR.id,
        zone_id: null,
        stage_id: "warmup",
        item_category: "warmup",
        is_transfer: false,
        is_warmup: true,
        isWarmup: true,
        subscale: "warmup",
        modality: "visual_tml",
        target_drug: target,
        partner_drug: WARMUP_PAIR.drugB.tallManName,
        distractor_drugs: choices.filter((c) => c !== target),
        correct_answer: target,
        choices,
        prompt: `Practice: match this spelling exactly — ${target}`,
        subtitle: "3-Minute Calibration Check · No prior drug knowledge needed — simply match what you see and hear. This sample is not scored.",
        audioTargetId: null,
        voiceId: null,
        levenshtein_distance: computeLevenshteinDistance(target, WARMUP_PAIR.drugB.tallManName),


        orthographic_similarity_pct: computeOrthographicSimilarityPct(target, WARMUP_PAIR.drugB.tallManName)
    };
}

function buildFormsRegistry() {
    const partitions = partitionParallelPairs();
    return {
        A: buildFormItems("A", partitions.A),
        B: buildFormItems("B", partitions.B)
    };
}

export const ASSESSMENT_FORMS = buildFormsRegistry();

export function getAssessmentFormItems(formId = "A") {
    const clean = String(formId || "A").trim().toUpperCase();
    if (!ASSESSMENT_FORMS[clean]) throw new Error(`Unknown assessment form: ${clean}`);
    return ASSESSMENT_FORMS[clean];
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
    const trainedCount = items.filter((item) => item.item_category === "trained").length;
    const transferCount = items.filter((item) => item.item_category === "transfer").length;
    return {
        formId,
        itemCount: items.length,
        trainedCount,
        transferCount,
        meanSimilarityPct,
        meanLevenshtein,
        zoneCounts,
        modalityCounts
    };
}

export function validateAssessmentForms() {
    const errors = [];
    const forbiddenClinicalRegex = /\b(hypertension|diabetes|seizure|anaphylaxis|chemotherapy|indication|dosage|dose|contraindication|pharmacology|treats|prescribed for|used for)\b/i;

    const curriculumDrugs = new Set(
        ALL_PAIRS.flatMap((pair) => [
            pair.drugA?.genericName || pair.drugA?.tallManName,
            pair.drugB?.genericName || pair.drugB?.tallManName
        ]).map((name) => String(name || "").trim().toLowerCase())
    );

    const allTransferPairs = [...HELD_OUT_TRANSFER_PAIRS.A, ...HELD_OUT_TRANSFER_PAIRS.B];
    allTransferPairs.forEach((pair) => {
        const drugAName = String(pair.drugA?.genericName || pair.drugA?.tallManName || "").toLowerCase();
        const drugBName = String(pair.drugB?.genericName || pair.drugB?.tallManName || "").toLowerCase();
        if (curriculumDrugs.has(drugAName) || curriculumDrugs.has(drugBName)) {
            errors.push(`Transfer pair ${pair.id} overlaps with gameplay curriculum drug bank.`);
        }
    });

    const warmup = getAssessmentWarmupItem();
    if (!warmup?.is_warmup || warmup.choices?.length !== 4 || !warmup.choices.includes(warmup.correct_answer)) {
        errors.push("Warm-up item is missing valid choices or correct answer.");
    }
    if (curriculumDrugs.has(WARMUP_PAIR.drugA.genericName.toLowerCase()) || curriculumDrugs.has(WARMUP_PAIR.drugB.genericName.toLowerCase())) {
        errors.push("Warm-up pair overlaps with gameplay curriculum drugs.");
    }

    const formAPairIds = new Set(getAssessmentFormItems("A").map((item) => item.pair_id));
    const formBPairIds = new Set(getAssessmentFormItems("B").map((item) => item.pair_id));
    const abOverlap = [...formAPairIds].filter((id) => formBPairIds.has(id));
    if (abOverlap.length > 0) {
        errors.push(`Form A and Form B overlap on pairs: ${abOverlap.join(", ")}`);
    }

    ["A", "B"].forEach((fid) => {
        const items = getAssessmentFormItems(fid);
        if (items.length !== ASSESSMENT_ITEM_COUNT) {
            errors.push(`Form ${fid} has ${items.length} items (expected ${ASSESSMENT_ITEM_COUNT}).`);
        }
        const trainedCount = items.filter((item) => item.item_category === "trained").length;
        const transferCount = items.filter((item) => item.item_category === "transfer").length;
        if (trainedCount !== ASSESSMENT_TRAINED_COUNT || transferCount !== ASSESSMENT_TRANSFER_COUNT) {
            errors.push(`Form ${fid} split is ${trainedCount}/${transferCount} (expected ${ASSESSMENT_TRAINED_COUNT}/${ASSESSMENT_TRANSFER_COUNT}).`);
        }
        items.forEach((item) => {
            if (!Array.isArray(item.choices) || item.choices.length !== 4 || !item.choices.includes(item.correct_answer)) {
                errors.push(`Form ${fid} item ${item.item_id} has invalid choices or missing correct answer.`);
            }
            if (forbiddenClinicalRegex.test(`${item.prompt} ${item.subtitle}`)) {
                errors.push(`Form ${fid} item ${item.item_id} contains forbidden clinical wording.`);
            }
            if (!item.choices.every((choice) => typeof choice === "string" && choice.trim()) || new Set(item.choices).size !== 4) errors.push(`${item.item_id}: empty or duplicate choice`);
            if (["audio_hvpt", "partner_match"].includes(item.modality) && new Set(item.choices.map((v) => v.toLowerCase())).size !== 4) errors.push(`${item.item_id}: names must be distinct ignoring capitalization`);
            if (["visual_tml", "lowercase_baseline"].includes(item.modality) && item.choices.some((v) => v.toLowerCase() !== item.correct_answer.toLowerCase())) errors.push(`${item.item_id}: spelling options must refer to the same medication`);
            if (item.modality === "audio_hvpt") {
                const matchedKey = AUDIO_KEY_LOOKUP[String(item.audioTargetId || "").trim().toLowerCase()];
                if (!matchedKey) {
                    errors.push(`Form ${fid} audio item ${item.item_id} missing static MP3 key for ${item.audioTargetId}.`);
                }
            }
        });
    });

    ["A", "B"].forEach((fid) => {
        const items = getAssessmentFormItems(fid);
        const count = (mods) => items.filter((i) => mods.includes(i.modality)).length;
        if (count(["visual_tml", "lowercase_baseline"]) !== 5 || count(["partner_match"]) !== 4 || count(["audio_hvpt"]) !== 3) errors.push(`Form ${fid}: modality blueprint mismatch`);
        if (items.map((i) => i.difficulty_tier).join() !== [...Array(4).fill("easy"), ...Array(5).fill("medium"), ...Array(3).fill("hard")].join()) errors.push(`Form ${fid}: difficulty order mismatch`);
        if (items.some((i) => i.subscale !== i.item_category || new Set(i.choices).size !== 4)) errors.push(`Form ${fid}: invalid metadata/choices`);
    });
    return {
        ok: errors.length === 0,
        errors,
        summaries: {
            A: getFormPsychometricSummary("A"),
            B: getFormPsychometricSummary("B")
        },
        abOverlapCount: abOverlap.length
    };
}
