import lasaPairsData from "../data/lasaPairs.json" with { type: "json" };
import { ASSESSMENT_BANK_VERSION, getAssessmentFormItems } from "../data/assessmentForms.js";

/**
 * Local-Only Synthetic Cohort Seeder (`localStorage` ONLY — zero Supabase writes).
 * Generates a realistic 20-learner pilot dataset across COHORT-A and COHORT-B
 * with balanced Form A / Form B counterbalancing and illustrative score distributions,
 * distinct Trained (8) vs. Held-Out Novel Transfer (4) learning curves,
 * high-similarity LASA pair error spikes, and complete 12-item descriptive logs and CSV exports.
 */

export const LOCAL_SAMPLE_STORAGE_KEY = "lasa_local_sample_cohort_v3";
export const LOCAL_SAMPLE_INCLUDE_KEY = "lasa_local_sample_include_v3";

const SAMPLE_ROSTER = [
    ["Alonso", "Reyes", "2004-02-18", "COHORT-A", "A"],
    ["Bea", "Mendoza", "2003-11-04", "COHORT-A", "B"],
    ["Carlos", "Villanueva", "2004-06-22", "COHORT-A", "A"],
    ["Danica", "Soriano", "2005-01-12", "COHORT-A", "B"],
    ["Enzo", "Bautista", "2004-09-30", "COHORT-A", "A"],
    ["Faith", "Navarro", "2003-08-15", "COHORT-A", "B"],
    ["Gabriel", "Castillo", "2004-03-27", "COHORT-A", "A"],
    ["Hannah", "Tolentino", "2005-04-09", "COHORT-A", "B"],
    ["Ivan", "Pascual", "2004-12-03", "COHORT-A", "A"],
    ["Jasmine", "Ocampo", "2003-10-19", "COHORT-A", "B"],
    ["Kevin", "Mercado", "2004-05-11", "COHORT-B", "A"],
    ["Lianne", "Salazar", "2005-02-28", "COHORT-B", "B"],
    ["Marco", "Del Rosario", "2004-07-06", "COHORT-B", "A"],
    ["Nadine", "Aguilar", "2003-12-14", "COHORT-B", "B"],
    ["Oscar", "Lim", "2004-01-25", "COHORT-B", "A"],
    ["Patricia", "Gomez", "2005-03-17", "COHORT-B", "B"],
    ["Rafael", "Tan", "2004-08-08", "COHORT-B", "A"],
    ["Sofia", "Dizon", "2003-09-21", "COHORT-B", "B"],
    ["Tristan", "Valdez", "2004-04-16", "COHORT-B", "A"],
    ["Valerie", "Chua", "2005-05-02", "COHORT-B", "B"]
];

const HIGH_CONFUSION_PAIRS = new Set([
    "lasa_002", // hydrALAZINE / hydrOXYzine
    "lasa_003", // predniSONE / prednisoLONE
    "lasa_009", // HYDROmorphone / morphine
    "lasa_018", // vinBLAStine / vinCRIStine
    "lasa_031", // cycloSERINE / cycloSPORINE
    "lasa_029", // chlorproMAZINE / chlorproPAMIDE
    "lasa_017", // DAUNOrubicin / DOXOrubicin
    "lasa_038"  // TOLAZamide / TOLBUTamide
]);

const ALL_24_STAGES = Array.from({ length: 24 }, (_, idx) => `level_${String(idx + 1).padStart(3, "0")}`);
const CANONICAL_PAIRS = Array.isArray(lasaPairsData?.pairs) ? lasaPairsData.pairs : [];

function createRng(seedValue) {
    let state = (Number(seedValue) >>> 0) || 20261207;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

function gaussian(rng) {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function medianOf(nums) {
    const sorted = [...nums].sort((a, b) => a - b);
    if (!sorted.length) return 0;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
        ? Math.round(sorted[mid])
        : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function buildWaveAttempt({
    userId,
    classCode,
    assignedForm,
    wave,
    formId,
    baseSkill,
    baseRtMs,
    completedAtMs,
    rng
}) {
    const formItems = getAssessmentFormItems(formId);
    const responses = formItems.map((item) => {
        // Difficulty adjustment: high-similarity pairs & held-out novel transfer items show distinct generalization gradients
        const isTransfer = item.item_category === "transfer" || Boolean(item.is_transfer);
        const isHardPair = HIGH_CONFUSION_PAIRS.has(item.pair_id) || (item.orthographic_similarity_pct || 0) >= 72;
        const modalityPenalty = item.modality === "audio_hvpt"
            ? (wave === "pre" ? -0.06 : -0.03)
            : item.modality === "lowercase_baseline"
                ? (wave === "pre" ? -0.05 : -0.01)
                : 0;
        const pairPenalty = isHardPair ? (wave === "pre" ? -0.15 : wave === "post" ? -0.05 : -0.07) : 0.03;
        const transferAdj = isTransfer
            ? (wave === "pre" ? -0.03 : wave === "post" ? -0.11 : -0.10)
            : (wave === "post" ? 0.03 : 0);
        const pCorrect = clamp(baseSkill + modalityPenalty + pairPenalty + transferAdj, 0.14, 0.98);
        const isCorrect = rng() < pCorrect;

        const distractors = Array.isArray(item.distractor_drugs) && item.distractor_drugs.length > 0
            ? item.distractor_drugs
            : [item.partner_drug || "Distractor"];
        // When wrong, bias strongly toward the primary look-alike/sound-alike partner distractor
        const wrongChoice = rng() < 0.72 ? distractors[0] : distractors[Math.floor(rng() * distractors.length)];
        const selectedAnswer = isCorrect ? item.correct_answer : wrongChoice;

        const rtNoise = gaussian(rng) * (wave === "pre" ? 1500 : 1000);
        const hardRtAdd = isHardPair ? (wave === "pre" ? 1200 : 600) : 0;
        const transferRtAdd = isTransfer ? (wave === "pre" ? 900 : 1200) : 0;
        const audioRtAdd = item.modality === "audio_hvpt" ? 2200 : 0;
        const responseTimeMs = Math.round(clamp(baseRtMs + rtNoise + hardRtAdd + transferRtAdd + audioRtAdd, 2500, 26000));

        const audioReplays = item.modality === "audio_hvpt"
            ? (isCorrect ? (rng() < 0.3 ? 2 : 1) : (rng() < 0.55 ? 3 : 2))
            : 0;
        const tabBlurCount = rng() < 0.04 ? 1 : 0;
        const focusLostMs = tabBlurCount > 0 ? Math.min(responseTimeMs, Math.round(900 + rng() * 1800)) : 0;

        return {
            item_id: item.item_id,
            subscale: item.subscale,
            difficulty_tier: item.difficulty_tier,
            pair_id: item.pair_id,
            item_category: item.item_category || (isTransfer ? "transfer" : "trained"),
            is_transfer: isTransfer,
            zone_id: item.zone_id,
            stage_id: item.stage_id,
            modality: item.modality,
            target_drug: item.target_drug,
            distractor_drugs: distractors,
            selected_answer: selectedAnswer,
            correct_answer: item.correct_answer,
            is_correct: isCorrect,
            response_time_ms: responseTimeMs,
            audio_replays_count: Math.max(0, audioReplays - 1),
            tab_blur_count: tabBlurCount,
            focus_lost_ms: focusLostMs,
            orthographic_similarity_pct: item.orthographic_similarity_pct
        };
    });

    const score = responses.filter((r) => r.is_correct).length;
    const maxScore = responses.length;
    const percentage = Number(((score / Math.max(1, maxScore)) * 100).toFixed(2));
    const trainedList = responses.filter((r) => r.item_category === "trained");
    const transferList = responses.filter((r) => r.item_category === "transfer");
    const trainedPct = trainedList.length
        ? Number(((trainedList.filter((r) => r.is_correct).length / trainedList.length) * 100).toFixed(2))
        : null;
    const transferPct = transferList.length
        ? Number(((transferList.filter((r) => r.is_correct).length / transferList.length) * 100).toFixed(2))
        : null;
    const rts = responses.map((r) => r.response_time_ms);
    const meanRtMs = Math.round(rts.reduce((s, v) => s + v, 0) / Math.max(1, rts.length));
    const medianRtMs = medianOf(rts);
    const focusLossCount = responses.reduce((s, r) => s + r.tab_blur_count, 0);
    const focusLostMs = responses.reduce((s, r) => s + r.focus_lost_ms, 0);
    const totalDurationMs = rts.reduce((s, v) => s + v, 0);

    return {
        id: `sample_att_${userId}_${wave}`,
        user_id: userId,
        wave,
        protocol_version: ASSESSMENT_BANK_VERSION,
        form_id: formId,
        assigned_form: assignedForm,
        class_code: classCode,
        score,
        max_score: maxScore,
        percentage,
        trained_pct: trainedPct,
        transfer_pct: transferPct,
        mean_rt_ms: meanRtMs,
        median_rt_ms: medianRtMs,
        focus_loss_count: focusLossCount,
        focus_lost_ms: focusLostMs,
        started_at: new Date(completedAtMs - totalDurationMs).toISOString(),
        completed_at: new Date(completedAtMs).toISOString(),
        item_responses: responses,
        isLocalSample: true
    };
}

export function generateLocalSampleCohort(seed = Date.now()) {
    const rng = createRng(seed);
    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const profiles = [];
    const attempts = [];

    SAMPLE_ROSTER.forEach(([firstName, lastName, birthday, classCode, assignedForm], idx) => {
        const userId = `sample_learner_${String(idx + 1).padStart(2, "0")}`;
        const username = `${firstName.toLowerCase()}_${lastName.toLowerCase().replace(/\s+/g, "")}`;
        const email = `${username}@lasa-sample.local`;
        const preForm = assignedForm;
        const postForm = assignedForm === "A" ? "B" : "A";
        const retentionForm = preForm;

        // 4 learners (indices 8, 9, 18, 19) remain in-progress awaiting Post-Test for realistic funnel
        const hasPost = ![8, 9, 18, 19].includes(idx);
        // Exactly 10 learners complete delayed retention
        const hasRetention = hasPost && ![8, 9, 18, 19].includes(idx) && idx < 12;

        // Realistic latent learner baseline ability (Pre ~48% ± 11%, Post ~84% ± 8%, Retention ~79% ± 9%)
        const latentZ = clamp(gaussian(rng), -2.0, 2.0);
        const preSkill = clamp(0.49 + latentZ * 0.11, 0.24, 0.72);
        const postSkill = clamp(0.85 + latentZ * 0.065 + gaussian(rng) * 0.03, 0.66, 0.96);
        const retentionSkill = clamp(postSkill - 0.055 + gaussian(rng) * 0.035, 0.58, 0.94);

        const preRt = Math.round(clamp(13000 - latentZ * 1400 + gaussian(rng) * 1500, 8000, 19000));
        const postRt = Math.round(clamp(10000 - latentZ * 900 + gaussian(rng) * 1000, 6500, 15000));
        const retentionRt = Math.round(clamp(11200 - latentZ * 1000 + gaussian(rng) * 1100, 7200, 16000));

        const preAtMs = nowMs - (11 - (idx % 3)) * dayMs;
        const postAtMs = preAtMs + 2 * dayMs;
        const retAtMs = postAtMs + 2 * dayMs;

        const preAttempt = buildWaveAttempt({
            userId,
            classCode,
            assignedForm,
            wave: "pre",
            formId: preForm,
            baseSkill: preSkill,
            baseRtMs: preRt,
            completedAtMs: preAtMs,
            rng
        });
        attempts.push(preAttempt);

        if (hasPost) {
            attempts.push(buildWaveAttempt({
                userId,
                classCode,
                assignedForm,
                wave: "post",
                formId: postForm,
                baseSkill: postSkill,
                baseRtMs: postRt,
                completedAtMs: postAtMs,
                rng
            }));
        }

        if (hasRetention) {
            attempts.push(buildWaveAttempt({
                userId,
                classCode,
                assignedForm,
                wave: "retention",
                formId: retentionForm,
                baseSkill: retentionSkill,
                baseRtMs: retentionRt,
                completedAtMs: retAtMs,
                rng
            }));
        }

        // Build realistic SRS history and curriculum engagement telemetry
        const stagesCleared = hasPost ? 12 : 3 + Math.floor(rng() * 9);
        const practiceDrills = hasPost ? 5 + Math.floor(rng() * 8) : 1 + Math.floor(rng() * 4);
        const totalXp = stagesCleared * 38 + practiceDrills * 25 + Math.floor(rng() * 120);
        const streak = hasRetention ? 6 + Math.floor(rng() * 6) : hasPost ? 3 + Math.floor(rng() * 4) : 1 + Math.floor(rng() * 3);

        const srsRecords = {};
        const pairsEncountered = Math.min(CANONICAL_PAIRS.length, Math.round((stagesCleared / 24) * 50));
        let totalAnswered = 0;
        let totalCorrect = 0;
        for (let pIdx = 0; pIdx < pairsEncountered; pIdx += 1) {
            const pair = CANONICAL_PAIRS[pIdx];
            const isHard = HIGH_CONFUSION_PAIRS.has(pair.id);
            const mistakes = isHard
                ? (rng() < 0.65 ? 2 + Math.floor(rng() * 3) : 1)
                : (rng() < 0.28 ? 1 : 0);
            const successes = 2 + Math.floor(rng() * 4);
            totalAnswered += mistakes + successes;
            totalCorrect += successes;
            srsRecords[pair.id] = {
                lasaId: pair.id,
                stage: hasPost ? (mistakes <= 1 ? 3 : 2) : (mistakes === 0 ? 2 : 1),
                consecutiveCorrect: hasPost ? 3 : 1,
                lastReviewed: hasPost ? postAtMs : preAtMs + dayMs,
                nextReviewDue: (hasPost ? postAtMs : preAtMs + dayMs) + 7 * dayMs,
                mistakeCount: mistakes,
                successCount: successes
            };
        }

        const lastActiveMs = hasRetention ? retAtMs : hasPost ? postAtMs : preAtMs + dayMs;
        profiles.push({
            id: userId,
            email,
            username,
            first_name: firstName,
            last_name: lastName,
            birthday,
            display_name: `${firstName} ${lastName}`,
            role: "student",
            is_active: true,
            class_code: classCode,
            assigned_form: assignedForm,
            pre_form: preForm,
            post_form: postForm,
            xp: totalXp,
            streak,
            completed_lessons: ALL_24_STAGES.slice(0, stagesCleared),
            practice_sessions_completed: practiceDrills,
            srs_records: srsRecords,
            performance_stats: {
                totalAnswered,
                totalCorrect,
                byDriver: {}
            },
            last_active_date: new Date(lastActiveMs).toISOString().slice(0, 10),
            created_at: new Date(preAtMs - dayMs).toISOString(),
            updated_at: new Date(lastActiveMs).toISOString(),
            isLocalSample: true
        });
    });

    return {
        version: ASSESSMENT_BANK_VERSION,
        seed: Number(seed),
        generatedAt: new Date(nowMs).toISOString(),
        profiles,
        attempts
    };
}

function canUseStorage() {
    return typeof window !== "undefined" && Boolean(window.localStorage);
}

function removeSampleKeys({ includeCurrent = true } = {}) {
    if (!canUseStorage()) return;
    const keys = Object.keys(window.localStorage).filter((key) => key.startsWith("lasa_local_sample_"));
    // Storage mocks may not expose own keys; the known legacy/current names are explicit.
    for (const key of new Set([...keys, "lasa_local_sample_cohort_v1", "lasa_local_sample_include_v1", "lasa_local_sample_cohort_v2", "lasa_local_sample_include_v2", LOCAL_SAMPLE_STORAGE_KEY, LOCAL_SAMPLE_INCLUDE_KEY])) {
        if (includeCurrent || ![LOCAL_SAMPLE_STORAGE_KEY, LOCAL_SAMPLE_INCLUDE_KEY].includes(key)) window.localStorage.removeItem(key);
    }
}

export function loadLocalSampleCohort() {
    if (!canUseStorage()) return null;
    removeSampleKeys({ includeCurrent: false });
    const raw = window.localStorage.getItem(LOCAL_SAMPLE_STORAGE_KEY);
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        if (parsed?.version !== ASSESSMENT_BANK_VERSION || parsed.profiles?.length !== 20 || parsed.attempts?.length !== 46 || parsed.attempts.some((a) => a.protocol_version !== ASSESSMENT_BANK_VERSION || a.item_responses?.length !== 12 || a.item_responses.some((r) => !r.difficulty_tier))) throw new Error("Stale sample schema");
        return parsed;
    } catch {
        removeSampleKeys();
        return null;
    }
}

export function getIncludeLocalSamplePreference() {
    if (!canUseStorage()) return null;
    try {
        const raw = window.localStorage.getItem(LOCAL_SAMPLE_INCLUDE_KEY);
        if (raw === "true") return true;
        if (raw === "false") return false;
        return null;
    } catch {
        return null;
    }
}

export function setIncludeLocalSamplePreference(enabled) {
    if (!canUseStorage()) return;
    try {
        window.localStorage.setItem(LOCAL_SAMPLE_INCLUDE_KEY, enabled ? "true" : "false");
    } catch {
        // Ignore storage write errors
    }
}

export function seedLocalSampleCohort({ seed = Date.now() } = {}) {
    if (!canUseStorage()) throw new Error("Local storage is unavailable; sample data was not loaded.");
    removeSampleKeys();
    const dataset = generateLocalSampleCohort(seed);
    if (canUseStorage()) {
        try {
            window.localStorage.setItem(LOCAL_SAMPLE_STORAGE_KEY, JSON.stringify(dataset));
            window.localStorage.setItem(LOCAL_SAMPLE_INCLUDE_KEY, "true");
        } catch {
            removeSampleKeys();
            throw new Error("Could not save the local sample. Check browser storage space.");
        }
        window.dispatchEvent(new CustomEvent("duoclongo:assessments-updated", { detail: { localSample: true } }));
    }
    return dataset;
}

export function purgeLocalSampleCohort() {
    if (canUseStorage()) {
        try {
            removeSampleKeys();
        } catch {
            return { ok: false, error: "Could not purge local sample storage." };
        }
        window.dispatchEvent(new CustomEvent("duoclongo:assessments-updated", { detail: { localSamplePurged: true } }));
    }
    return { ok: true };
}
