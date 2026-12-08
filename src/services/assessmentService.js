/**
 * Cohort telemetry, Admin analytics aggregation, CSV/JSON exports, and
 * @deprecated legacy in-app Pre-Test / Post-Test / Retention assessment service.
 *
 * Formal study assessments (25-item Pre-Test, Immediate Post-Test, 1-Week Follow-Up Test,
 * and 16-item PSSUQ) are now administered externally via Paper / Google Docs.
 * In-app gameplay telemetry aggregation and learner activity exports remain 100% active;
 * legacy in-app assessment functions and database reads are preserved for historical inspection.
 */
import lasaPairsData from "../data/lasaPairs.json" with { type: "json" };
import { allUnits } from "../data/levels/index.js";
import {
    ASSESSMENT_ITEM_COUNT,
    ASSESSMENT_BANK_VERSION,
    ASSESSMENT_TRAINED_COUNT,
    ASSESSMENT_TRANSFER_COUNT,
    HELD_OUT_TRANSFER_PAIRS,
    ASSESSMENT_MODALITIES,
    ASSESSMENT_MODALITY_LABELS,
    getAssessmentFormItems
} from "../data/assessmentForms.js";
import { getPairZoneStageMeta } from "./drugService.js";
import { listAccounts } from "./accountService.js";
import { setUserProfileCache } from "./userService.js";
import { supabase, isSupabaseConfigured } from "./supabaseClient.js";
import { getIncludeLocalSamplePreference, loadLocalSampleCohort } from "../utils/localSampleCohort.js";

const ATTEMPTS_STORAGE_KEY = "lasa_assessment_attempts_v3";
const SETTINGS_STORAGE_KEY = "lasa_assessment_settings_v3";
const ASSIGNMENTS_STORAGE_KEY = "lasa_assessment_assignments_v3";
const DEMO_PROFILES_STORAGE_KEY = "lasa_quest_demo_profiles_v1";
const CURRENT_PROGRESS_STORAGE_KEY = "duoclongo_user_progress";

export const THESIS_SAMPLE_TARGETS = {
    completeSampleTarget: 41,
    recruitedSampleTarget: 50,
    attritionAllowancePct: 15
};

export const ASSESSMENT_RETENTION_DELAY_DAYS = 2;
export const ASSESSMENT_RETENTION_DELAY_MS = 48 * 60 * 60 * 1000;

export const DEFAULT_ASSESSMENT_SETTINGS = {
    requirePretestBeforeStage1: false,
    preTestGateMode: "recommended",
    postTestStageThreshold: 12,
    retentionDelayDays: ASSESSMENT_RETENTION_DELAY_DAYS
};

export const WAVE_LABELS = {
    pre: "Baseline Pre-Test",
    post: "Immediate Post-Test",
    retention: "48-Hour Short-Term Retention"
};

function canUseStorage() {
    return typeof window !== "undefined" && Boolean(window.localStorage);
}

function readJsonStorage(key, fallback) {
    if (!canUseStorage()) return fallback;
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function writeJsonStorage(key, value) {
    if (!canUseStorage()) return;
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false; // Keep existing data when storage is unavailable.
    }
}

// Migrate only known assessment keys; never erase real attempt history or unrelated progress.
export function migrateAssessmentStorage() {
    if (!canUseStorage()) return;
    const migrate = (oldKey, newKey, combine) => {
        const old = readJsonStorage(oldKey, null);
        if (old === null) return;
        const current = readJsonStorage(newKey, null);
        if (writeJsonStorage(newKey, combine(old, current))) window.localStorage.removeItem(oldKey);
    };
    migrate("lasa_assessment_attempts_v1", ATTEMPTS_STORAGE_KEY, (old, current) => {
        const records = [...(Array.isArray(old) ? old : []), ...(Array.isArray(current) ? current : [])];
        return [...new Map(records.filter((a) => !a.isLocalSample && !String(a.user_id).startsWith("sample_learner_")).map((a) => [a.id || `${a.user_id}:${a.wave}`, a])).values()];
    });
    migrate("lasa_assessment_assignments_v1", ASSIGNMENTS_STORAGE_KEY, (old, current) => ({ ...old, ...current }));
    migrate("lasa_assessment_settings_v1", SETTINGS_STORAGE_KEY, (old, current) => normalizeAssessmentSettings(current || old));
    migrate("lasa_assessment_local_profiles_v1", DEMO_PROFILES_STORAGE_KEY, (old, current) => ({
        ...Object.fromEntries(Object.entries(old || {}).filter(([, p]) => !p?.isLocalSample && !String(p?.id).startsWith("sample_learner_"))), ...current
    }));
}

function dispatchAssessmentEvent(name, detail = {}) {
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        window.dispatchEvent(new CustomEvent(name, { detail }));
    }
}

function isSupabaseMissingResourceError(error) {
    if (!error) return false;
    const code = String(error.code || "");
    const msg = String(error.message || "");
    return ["42P01", "PGRST205", "PGRST204", "42703", "PGRST202", "42883"].includes(code)
        || /relation .* does not exist|schema cache|could not find the table|column .* does not exist/i.test(msg);
}

export function normalizeAssessmentSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const rawMilestone = src.postTestStageThreshold ?? src.post_test_stage_threshold ?? src.postTestMilestoneStages ?? src.post_test_milestone_stages;
    const milestone = Number(rawMilestone);
    const rawGateMode = src.preTestGateMode ?? src.pre_test_gate_mode;
    const explicitBoolGate = src.requirePretestBeforeStage1 ?? src.require_pretest_before_stage1;
    const gateMode = ["required", "hard_gate"].includes(rawGateMode) || (!rawGateMode && explicitBoolGate) ? "required" : "recommended";
    const requirePretest = gateMode === "required";
    const clampedMilestone = Number.isFinite(milestone) ? Math.min(24, Math.max(0, Math.round(milestone))) : 12;

    return {
        requirePretestBeforeStage1: requirePretest,
        preTestGateMode: gateMode,
        postTestStageThreshold: clampedMilestone,
        retentionDelayDays: ASSESSMENT_RETENTION_DELAY_DAYS
    };
}

export async function getAssessmentSettings() {
    migrateAssessmentStorage();
    const localCached = normalizeAssessmentSettings(readJsonStorage(SETTINGS_STORAGE_KEY, DEFAULT_ASSESSMENT_SETTINGS));
    writeJsonStorage(SETTINGS_STORAGE_KEY, localCached);
    if (isSupabaseConfigured && supabase) {
        try {
            const { data, error } = await supabase
                .from("app_study_settings")
                .select("*")
                .eq("id", "global")
                .maybeSingle();
            if (!error && data) {
                const normalized = normalizeAssessmentSettings(data);
                writeJsonStorage(SETTINGS_STORAGE_KEY, normalized);
                return normalized;
            }

        } catch {
            // Fall back to local cache
        }
    }
    return localCached;
}

export async function updateAssessmentSettings(nextPartial) {
    const current = await getAssessmentSettings();
    const patch = { ...(nextPartial || {}) };
    if (typeof patch.requirePretestBeforeStage1 === "boolean" && !patch.preTestGateMode) {
        patch.preTestGateMode = patch.requirePretestBeforeStage1 ? "required" : "recommended";
    } else if (patch.preTestGateMode && typeof patch.requirePretestBeforeStage1 !== "boolean") {
        patch.requirePretestBeforeStage1 = patch.preTestGateMode === "required";
    }

    const merged = normalizeAssessmentSettings({ ...current, ...patch });
    writeJsonStorage(SETTINGS_STORAGE_KEY, merged);

    let cloudSynced = false;
    let cloudNotice = "";
    if (isSupabaseConfigured && supabase) {
        try {
            const studyPayload = {
                id: "global",
                post_test_stage_threshold: merged.postTestStageThreshold,
                pre_test_gate_mode: merged.preTestGateMode,
                retention_delay_days: merged.retentionDelayDays,
                updated_at: new Date().toISOString()
            };
            const { error } = await supabase
                .from("app_study_settings")
                .upsert([studyPayload], { onConflict: "id" });
            if (!error) {
                cloudSynced = true;
            } else if (isSupabaseMissingResourceError(error)) {
                cloudNotice = "Saved locally; run supabase/migrations/20261207_assessments_and_admin_analytics.sql in Supabase SQL Editor for the fixed 48-hour protocol.";
            } else {
                cloudNotice = error.message || "Could not sync study settings to Supabase.";
            }
        } catch (err) {
            cloudNotice = err.message || "Could not sync study settings to Supabase.";
        }
    }

    dispatchAssessmentEvent("duoclongo:assessment-settings-updated", { settings: merged });
    return { ok: true, settings: merged, cloudSynced, notice: cloudNotice };
}

function readAssignmentsMap() {
    migrateAssessmentStorage();
    const raw = readJsonStorage(ASSIGNMENTS_STORAGE_KEY, {});
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function resolveUserCounterbalance(user) {
    const map = readAssignmentsMap();
    const userId = user?.id ? String(user.id) : null;

    let assignedForm = user?.assigned_form === "A" || user?.assigned_form === "B"
        ? user.assigned_form
        : ["A", "B"].includes(user?.pre_form) ? user.pre_form
        : (userId && (map[userId] === "A" || map[userId] === "B") ? map[userId] : null);

    if (!assignedForm) {
        const last = Object.values(map).at(-1);
        assignedForm = last === "A" ? "B" : "A";
        if (userId) {
            map[userId] = assignedForm;
            writeJsonStorage(ASSIGNMENTS_STORAGE_KEY, map);
        }
    } else if (userId && map[userId] !== assignedForm) {
        map[userId] = assignedForm;
        writeJsonStorage(ASSIGNMENTS_STORAGE_KEY, map);
    }

    const preForm = assignedForm;
    const postForm = preForm === "A" ? "B" : "A";
    const retentionForm = preForm; // Follow-up repeats baseline; exposure is explicit in exports.

    return {
        assignedForm,
        preForm,
        postForm,
        retentionForm
    };
}

export async function ensureAssessmentCounterbalance(user) {
    if (!user?.is_cloud || !isSupabaseConfigured || !supabase) return user;
    const { data, error } = await supabase.rpc("assign_assessment_form");
    if (error) {
        // Never claim device-local allocation is equivalent to a cohort-wide transaction.
        throw new Error(isSupabaseMissingResourceError(error)
            ? "Run supabase/migrations/20261207_assessments_and_admin_analytics.sql in Supabase SQL Editor to assign your assessment form."
            : "Assessment assignment could not be verified. Please try again.");
    }
    return { ...user, assigned_form: data, pre_form: data, post_form: data === "A" ? "B" : "A" };
}

export function getHeldOutExposureWarning() {
    const reserved = [...HELD_OUT_TRANSFER_PAIRS.A, ...HELD_OUT_TRANSFER_PAIRS.B]
        .flatMap((pair) => [pair.drugA.genericName, pair.drugB.genericName]);
    const decks = ["lasa_quest_cms_overrides_v1", "lasa_quest_published_zones_v1", "lasa_quest_joined_zones_v1"]
        .map((key) => JSON.stringify(readJsonStorage(key, {})).toLowerCase()).join(" ");
    return reserved.some((name) => decks.includes(name))
        ? "A custom gameplay deck contains reserved assessment names. Ask an Admin to remove that overlap before starting this check; prior exposure must also be documented."
        : "";
}

export function getFormIdForWave(wave, counterbalance) {
    if (wave === "post") return counterbalance?.postForm || "B";
    if (wave === "retention") return counterbalance?.retentionForm || "A";
    return counterbalance?.preForm || "A";
}

export function getCompletedCoreStageCount(user) {
    const completed = Array.isArray(user?.completed_lessons) ? user.completed_lessons : [];
    const normalized = new Set(
        completed
            .map((id) => String(id || "").replace(/^lesson_/, "level_"))
            .filter((id) => /^level_0(0[1-9]|1[0-9]|2[0-4])$/.test(id))
    );
    return normalized.size;
}

export function computeAttemptSubscaleStats(itemResponses = []) {
    const clean = (Array.isArray(itemResponses) ? itemResponses : []).filter((item) => item && !item.is_warmup && !item.isWarmup && item.item_category !== "warmup");
    const isTransferItem = (item) =>
        item?.item_category === "transfer"
        || Boolean(item?.is_transfer)
        || item?.stage_id === "held_out_transfer"
        || String(item?.pair_id || "").startsWith("transfer_");

    const trained = clean.filter((item) => !isTransferItem(item));
    const transfer = clean.filter((item) => isTransferItem(item));
    const trainedCorrect = trained.filter((item) => item?.is_correct).length;
    const transferCorrect = transfer.filter((item) => item?.is_correct).length;

    return {
        trainedTotal: trained.length,
        trainedCorrect,
        trainedPct: trained.length === ASSESSMENT_TRAINED_COUNT ? trainedCorrect / ASSESSMENT_TRAINED_COUNT * 100 : null,
        transferTotal: transfer.length,
        transferCorrect,
        transferPct: transfer.length === ASSESSMENT_TRANSFER_COUNT ? transferCorrect / ASSESSMENT_TRANSFER_COUNT * 100 : null
    };
}

const finiteNumber = (value, fallback = null) => value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? fallback : Number(value);
const percentageOrNull = (value) => {
    const number = finiteNumber(value);
    return number === null ? null : Math.min(100, Math.max(0, number));
};

export function normalizeAttemptRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const rawItems = Array.isArray(raw.item_responses ?? raw.itemResponses)
        ? (raw.item_responses ?? raw.itemResponses).filter((item) => item && !item.is_warmup && !item.isWarmup && item.item_category !== "warmup").map((item) => ({
            ...item,
            response_time_ms: Math.max(0, Math.round(finiteNumber(item.response_time_ms, 0))),
            audio_replays_count: Math.max(0, Math.round(finiteNumber(item.audio_replays_count, 0))),
            tab_blur_count: Math.max(0, Math.round(finiteNumber(item.tab_blur_count, 0))),
            focus_lost_ms: Math.max(0, Math.round(finiteNumber(item.focus_lost_ms, 0)))
        }))
        : [];
    const maxScore = Math.max(1, Math.round(finiteNumber(raw.max_score ?? raw.maxScore, rawItems.length || ASSESSMENT_ITEM_COUNT)));
    const score = Math.min(maxScore, Math.max(0, Math.round(finiteNumber(raw.score, 0))));
    const pct = percentageOrNull(raw.percentage) ?? Number((score / maxScore * 100).toFixed(2));
    const sub = computeAttemptSubscaleStats(rawItems);
    const trainedPct = sub.trainedPct ?? percentageOrNull(raw.trained_pct ?? raw.trainedPct);
    const transferPct = sub.transferPct ?? percentageOrNull(raw.transfer_pct ?? raw.transferPct);

    return {
        protocol_version: finiteNumber(raw.protocol_version) || (String(rawItems[0]?.item_id).startsWith("v3_") ? 3 : String(rawItems[0]?.item_id).startsWith("v2_") ? 2 : 1),
        id: raw.id || `att_${raw.user_id || "local"}_${raw.wave || "pre"}`,
        user_id: String(raw.user_id || raw.userId || ""),
        wave: ["pre", "post", "retention"].includes(raw.wave) ? raw.wave : "pre",
        form_id: ["A", "B", "C"].includes(raw.form_id ?? raw.formId) ? (raw.form_id ?? raw.formId) : "A",
        assigned_form: ["A", "B"].includes(raw.assigned_form ?? raw.assignedForm) ? (raw.assigned_form ?? raw.assignedForm) : null,
        class_code: raw.class_code ?? raw.classCode ?? null,
        score,
        max_score: maxScore,
        percentage: pct,
        trained_pct: trainedPct,
        transfer_pct: transferPct,
        mean_rt_ms: Math.max(0, Math.round(finiteNumber(raw.mean_rt_ms ?? raw.meanRtMs, 0))),
        median_rt_ms: Math.max(0, Math.round(finiteNumber(raw.median_rt_ms ?? raw.medianRtMs, 0))),
        focus_loss_count: Math.max(0, Math.round(finiteNumber(raw.focus_loss_count ?? raw.focusLossCount, 0))),
        focus_lost_ms: Math.max(0, Math.round(finiteNumber(raw.focus_lost_ms ?? raw.focusLostMs, 0))),
        started_at: raw.started_at || raw.startedAt || new Date().toISOString(),
        completed_at: raw.completed_at || raw.completedAt || new Date().toISOString(),
        item_responses: rawItems,
        isLocalSample: Boolean(raw.isLocalSample)
    };
}

function readLocalAttemptsList() {
    migrateAssessmentStorage();
    const raw = readJsonStorage(ATTEMPTS_STORAGE_KEY, []);
    return Array.isArray(raw) ? raw.map(normalizeAttemptRecord).filter(Boolean) : [];
}

function writeLocalAttemptRecord(attempt) {
    const list = readLocalAttemptsList();
    const filtered = list.filter(
        (entry) => !(entry.user_id === attempt.user_id && entry.wave === attempt.wave && entry.protocol_version === attempt.protocol_version)
    );
    const updated = [...filtered, attempt];
    writeJsonStorage(ATTEMPTS_STORAGE_KEY, updated);
    return updated;
}

export async function getUserAssessmentAttempts(userId) {
    if (!userId) return [];
    const localOwn = readLocalAttemptsList().filter((a) => a.user_id === String(userId) && a.protocol_version === ASSESSMENT_BANK_VERSION);
    if (isSupabaseConfigured && supabase) {
        try {
            const { data, error } = await supabase
                .from("assessment_attempts")
                .select("*")
                .eq("user_id", userId)
                .order("completed_at", { ascending: true });
            if (!error && Array.isArray(data)) {
                const cloudNormalized = data.map(normalizeAttemptRecord).filter((a) => a && a.protocol_version === ASSESSMENT_BANK_VERSION);
                const mergedMap = new Map();
                localOwn.forEach((a) => mergedMap.set(a.wave, a));
                cloudNormalized.forEach((a) => mergedMap.set(a.wave, a));
                return Array.from(mergedMap.values()).filter((a) => a.protocol_version === ASSESSMENT_BANK_VERSION);
            }
        } catch {
            // Fall back cleanly to local storage
        }
    }
    return localOwn.filter((a) => a.protocol_version === ASSESSMENT_BANK_VERSION);
}

export function getAssessmentWaveStates(user, attempts = [], settings = DEFAULT_ASSESSMENT_SETTINGS) {
    const cfg = normalizeAssessmentSettings(settings);
    const cb = resolveUserCounterbalance(user);
    const byWave = {};
    (Array.isArray(attempts) ? attempts : []).forEach((att) => {
        if (att?.wave && att.protocol_version === ASSESSMENT_BANK_VERSION) byWave[att.wave] = att;
    });

    const completedStages = getCompletedCoreStageCount(user);
    const milestoneTarget = cfg.postTestStageThreshold;

    const preAttempt = byWave.pre || null;
    const pre = {
        wave: "pre",
        title: "Baseline Pre-Test",
        subtitle: cfg.requirePretestBeforeStage1
            ? "Required baseline calibration check before Stage 1"
            : "Unassisted baseline orthographic & sound-alike calibration check",
        formId: preAttempt?.form_id || cb.preForm,
        assignedForm: cb.assignedForm,
        status: preAttempt ? "completed" : "ready",
        required: cfg.requirePretestBeforeStage1,
        attempt: preAttempt,
        lockReason: null
    };

    const postAttempt = byWave.post || null;
    const postUnlocked = Boolean(postAttempt) || (Boolean(preAttempt) && completedStages >= milestoneTarget);
    const remainingStages = Math.max(0, milestoneTarget - completedStages);
    const post = {
        wave: "post",
        title: "Immediate Post-Test",
        subtitle: postUnlocked
            ? `Counterbalanced parallel Form ${cb.postForm} evaluating transfer after curriculum practice`
            : `Unlocks after clearing ${milestoneTarget} core Stages (${completedStages}/${milestoneTarget})`,
        formId: postAttempt?.form_id || cb.postForm,
        assignedForm: cb.assignedForm,
        status: postAttempt ? "completed" : postUnlocked ? "ready" : "locked",
        required: false,
        attempt: postAttempt,
        completedStages,
        milestoneTarget,
        remainingStages,
        lockReason: postUnlocked ? null : !preAttempt ? "Complete the Baseline Pre-Test first" : `Complete ${remainingStages} more ${remainingStages === 1 ? "Stage" : "Stages"} (${completedStages}/${milestoneTarget}) to unlock`
    };

    const retentionAttempt = byWave.retention || null;
    const delayMs = ASSESSMENT_RETENTION_DELAY_MS;
    const postTimeMs = postAttempt?.completed_at ? Date.parse(postAttempt.completed_at) : NaN;
    const unlockAtMs = Number.isFinite(postTimeMs) ? postTimeMs + delayMs : null;
    const nowMs = Date.now();
    const retentionUnlocked = Boolean(retentionAttempt) || (Boolean(postAttempt) && unlockAtMs !== null && nowMs >= unlockAtMs);

    let retentionLockReason = null;
    if (!retentionUnlocked) {
        if (!postAttempt) {
            retentionLockReason = `Complete the Immediate Post-Test first (+${cfg.retentionDelayDays}-day window)`;
        } else if (unlockAtMs !== null) {
            const diffMs = Math.max(0, unlockAtMs - nowMs);
            const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
            const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
            retentionLockReason = diffDays > 1
                ? `Unlocks in ${diffDays} days (${new Date(unlockAtMs).toLocaleDateString()})`
                : `Unlocks in ${Math.max(1, diffHours)} hour${diffHours === 1 ? "" : "s"}`;
        }
    }

    const retention = {
        wave: "retention",
        title: "48-Hour Short-Term Retention",
        subtitle: retentionUnlocked
            ? "48-hour (2-day) follow-up of medication-name discrimination"
            : retentionLockReason,
        formId: retentionAttempt?.form_id || cb.retentionForm,
        assignedForm: cb.assignedForm,
        status: retentionAttempt ? "completed" : retentionUnlocked ? "ready" : "locked",
        required: false,
        attempt: retentionAttempt,
        delayDays: cfg.retentionDelayDays,
        unlockAt: unlockAtMs ? new Date(unlockAtMs).toISOString() : null,
        lockReason: retentionLockReason
    };

    return {
        counterbalance: cb,
        completedStages,
        pre,
        post,
        retention
    };
}

export function shouldGateStage1ForPreTest(user, attempts = [], settings = DEFAULT_ASSESSMENT_SETTINGS) {
    if (!user || user.role === "admin") return false;
    const cfg = normalizeAssessmentSettings(settings);
    if (!cfg.requirePretestBeforeStage1) return false;
    return !(Array.isArray(attempts) && attempts.some((a) => a.wave === "pre"));
}

export function loadAssessmentDraft(userId, wave) {
    if (!userId || !wave) return null;
    const raw = readJsonStorage(`lasa_assessment_draft_${userId}_${wave}`, null);
    if (!raw || typeof raw !== "object") return null;
    if (raw.bankVersion === ASSESSMENT_BANK_VERSION) return raw;
    window.localStorage.removeItem(`lasa_assessment_draft_${userId}_${wave}`);
    return null;
}

export function saveAssessmentDraft(userId, wave, draft) {
    if (!userId || !wave || !draft) return;
    writeJsonStorage(`lasa_assessment_draft_${userId}_${wave}`, {
        ...draft,
        bankVersion: ASSESSMENT_BANK_VERSION,
        updatedAt: new Date().toISOString()
    });
}

export function clearAssessmentDraft(userId, wave) {
    if (!canUseStorage() || !userId || !wave) return;
    try {
        window.localStorage.removeItem(`lasa_assessment_draft_${userId}_${wave}`);
    } catch {
        // Ignore storage remove errors
    }
}

function computeMedian(numbers) {
    const valid = (Array.isArray(numbers) ? numbers : [])
        .map(Number)
        .filter((n) => Number.isFinite(n) && n >= 0)
        .sort((a, b) => a - b);
    if (!valid.length) return 0;
    const mid = Math.floor(valid.length / 2);
    return valid.length % 2 === 1
        ? Math.round(valid[mid])
        : Math.round((valid[mid - 1] + valid[mid]) / 2);
}

export async function submitAssessmentAttempt({
    user,
    wave,
    formId,
    assignedForm,
    startedAt,
    itemResponses = [],
    settings = DEFAULT_ASSESSMENT_SETTINGS
}) {
    if (!user?.id) throw new Error("Sign in or create a learner profile before submitting.");
    if (!["pre", "post", "retention"].includes(wave)) throw new Error("Unknown assessment wave.");

    const existingAttempts = await getUserAssessmentAttempts(user.id);
    const alreadySubmitted = existingAttempts.find((a) => a.wave === wave);
    if (alreadySubmitted) {
        return { ok: true, alreadySubmitted: true, attempt: alreadySubmitted };
    }

    const states = getAssessmentWaveStates(user, existingAttempts, settings);
    if (states[wave].status !== "ready") throw new Error(states[wave].lockReason || "Assessment is locked.");
    if (formId !== states[wave].formId) throw new Error("Assessment form changed. Please reopen this assessment.");
    const bank = getAssessmentFormItems(formId);
    const supplied = (Array.isArray(itemResponses) ? itemResponses : []).filter((r) => !r.is_warmup && !r.isWarmup);
    if (supplied.length !== bank.length || supplied.some((r, i) => r.item_id !== bank[i].item_id)) throw new Error("A complete, current 12-item response log is required.");
    if (supplied.some((r, i) => !bank[i].choices.includes(r.selected_answer) || !Number.isFinite(r.response_time_ms) || r.response_time_ms < 0)) throw new Error("Each item needs a valid answer and finite response time.");
    const cleanItems = supplied.map((r, i) => ({
        ...r, subscale: bank[i].subscale, difficulty_tier: bank[i].difficulty_tier,
        pair_id: bank[i].pair_id, item_category: bank[i].item_category, is_transfer: bank[i].is_transfer,
        modality: bank[i].modality, zone_id: bank[i].zone_id, stage_id: bank[i].stage_id,
        target_drug: bank[i].target_drug, distractor_drugs: bank[i].distractor_drugs,
        correct_answer: bank[i].correct_answer,
        is_correct: r.selected_answer === bank[i].correct_answer
    }));
    const maxScore = ASSESSMENT_ITEM_COUNT;
    const score = cleanItems.filter((item) => item?.is_correct).length;
    const percentage = Number(((score / Math.max(1, maxScore)) * 100).toFixed(2));
    const subStats = computeAttemptSubscaleStats(cleanItems);
    const rts = cleanItems.map((item) => Math.max(0, Math.round(Number(item?.response_time_ms) || 0)));
    const meanRtMs = rts.length ? Math.round(rts.reduce((sum, rt) => sum + rt, 0) / rts.length) : 0;
    const medianRtMs = computeMedian(rts);
    const focusLossCount = cleanItems.reduce((sum, item) => sum + Math.max(0, Number(item?.tab_blur_count) || 0), 0);
    const focusLostMs = cleanItems.reduce((sum, item) => sum + Math.max(0, Math.round(Number(item?.focus_lost_ms) || 0)), 0);

    const cb = resolveUserCounterbalance(user, settings);
    const effectiveAssigned = assignedForm === "A" || assignedForm === "B" ? assignedForm : cb.assignedForm;

    const record = normalizeAttemptRecord({
        id: typeof globalThis.crypto?.randomUUID === "function"
            ? globalThis.crypto.randomUUID()
            : `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        protocol_version: ASSESSMENT_BANK_VERSION,
        user_id: String(user.id),
        wave,
        form_id: formId || getFormIdForWave(wave, cb),
        assigned_form: effectiveAssigned,
        class_code: user.class_code || null,
        score,
        max_score: maxScore,
        percentage,
        trained_pct: subStats.trainedPct,
        transfer_pct: subStats.transferPct,
        mean_rt_ms: meanRtMs,
        median_rt_ms: medianRtMs,
        focus_loss_count: focusLossCount,
        focus_lost_ms: focusLostMs,
        started_at: startedAt || new Date().toISOString(),
        completed_at: new Date().toISOString(),
        item_responses: cleanItems
    });

    writeLocalAttemptRecord(record);
    clearAssessmentDraft(user.id, wave);

    // Mirror assigned form + pre/post form metadata onto profile cleanly
    const profilePatch = {
        assigned_form: effectiveAssigned,
        pre_form: wave === "pre" ? record.form_id : (user.pre_form || cb.preForm),
        post_form: wave === "post" ? record.form_id : (user.post_form || cb.postForm)
    };
    setUserProfileCache(profilePatch, { syncCloud: Boolean(user.is_cloud) });

    let cloudSaved = false;
    let cloudWarning = "";
    if (isSupabaseConfigured && supabase && user.is_cloud) {
        try {
            const payload = {
                user_id: user.id,
                protocol_version: record.protocol_version,
                wave: record.wave,
                form_id: record.form_id,
                assigned_form: record.assigned_form,
                class_code: record.class_code,
                score: record.score,
                max_score: record.max_score,
                percentage: record.percentage,
                trained_pct: record.trained_pct,
                transfer_pct: record.transfer_pct,
                mean_rt_ms: record.mean_rt_ms,
                median_rt_ms: record.median_rt_ms,
                focus_loss_count: record.focus_loss_count,
                focus_lost_ms: record.focus_lost_ms,
                started_at: record.started_at,
                completed_at: record.completed_at,
                item_responses: record.item_responses
            };
            let { data, error } = await supabase
                .from("assessment_attempts")
                .insert([payload])
                .select()
                .maybeSingle();
            if (error && isSupabaseMissingResourceError(error) && /trained_pct|transfer_pct/i.test(String(error.message || ""))) {
                const legacyPayload = { ...payload };
                delete legacyPayload.trained_pct;
                delete legacyPayload.transfer_pct;
                const retry = await supabase
                    .from("assessment_attempts")
                    .insert([legacyPayload])
                    .select()
                    .maybeSingle();
                data = retry.data;
                error = retry.error;
                if (!retry.error) {
                    cloudWarning = "Saved to cloud without subscale columns; run updated 20261207_assessments_and_admin_analytics.sql to store trained_pct/transfer_pct.";
                }
            }
            if (!error && data) {
                const cloudNormalized = normalizeAttemptRecord(data);
                writeLocalAttemptRecord(cloudNormalized);
                cloudSaved = true;
            } else if (error?.code === "23505") {
                const { data: existing } = await supabase
                    .from("assessment_attempts")
                    .select("*")
                    .eq("user_id", user.id)
                    .eq("wave", wave)
                    .eq("protocol_version", ASSESSMENT_BANK_VERSION)
                    .maybeSingle();
                if (existing) {
                    const normalizedExisting = normalizeAttemptRecord(existing);
                    writeLocalAttemptRecord(normalizedExisting);
                    dispatchAssessmentEvent("duoclongo:assessments-updated", { attempt: normalizedExisting });
                    return { ok: true, alreadySubmitted: true, attempt: normalizedExisting, cloudSaved: true };
                }
            } else if (error && isSupabaseMissingResourceError(error)) {
                cloudWarning = "Assessment saved locally; run supabase/migrations/20261207_assessments_and_admin_analytics.sql to persist to cloud.";
            } else if (error) {
                cloudWarning = error.message || "Saved locally; cloud sync pending.";
            }
        } catch (err) {
            cloudWarning = err.message || "Saved locally; cloud sync pending.";
        }
    }

    dispatchAssessmentEvent("duoclongo:assessments-updated", { attempt: record });
    return {
        ok: true,
        alreadySubmitted: false,
        attempt: record,
        cloudSaved,
        warning: cloudWarning
    };
}

export async function saveLearnerClassCode(user, rawClassCode) {
    if (!user?.id) return { ok: false, error: "User session unavailable." };
    const clean = typeof rawClassCode === "string" ? rawClassCode.trim().toUpperCase().slice(0, 24) : "";
    const value = clean || null;
    const updated = setUserProfileCache({ class_code: value }, { syncCloud: Boolean(user.is_cloud) });
    return { ok: true, classCode: value, user: updated };
}

function meanOf(values) {
    if (!values.length) return null;
    return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function sdOf(values) {
    if (values.length < 2) return null;
    const m = meanOf(values);
    const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
    return Math.sqrt(variance);
}

function computeAgeYears(birthday) {
    if (typeof birthday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return null;
    const [y, m, d] = birthday.split("-").map(Number);
    const now = new Date();
    let age = now.getFullYear() - y;
    const monthDiff = (now.getMonth() + 1) - m;
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) age -= 1;
    return age >= 0 && age <= 120 ? age : null;
}

export function computeHakeGain(prePct, postPct) {
    if (!Number.isFinite(prePct) || !Number.isFinite(postPct)) return null;
    if (prePct >= 100) return null; // Undefined: no available gain at the ceiling.
    return Number(((postPct - prePct) / (100 - prePct)).toFixed(4));
}

function summarizeWaveScores(attempts) {
    const valid = attempts.filter(Boolean);
    if (!valid.length) {
        return {
            n: 0,
            meanPct: null,
            sdPct: null,
            medianPct: null,
            minPct: null,
            maxPct: null,
            meanRaw: null,
            sdRaw: null,
            meanRtMs: null,
            medianRtMs: null
        };
    }
    const pcts = valid.map((a) => a.percentage);
    const raws = valid.map((a) => a.score);
    const rts = valid.map((a) => a.mean_rt_ms).filter((rt) => Number.isFinite(rt) && rt > 0);
    const sortedPcts = [...pcts].sort((a, b) => a - b);
    const mid = Math.floor(sortedPcts.length / 2);
    const medianPct = sortedPcts.length % 2 === 1
        ? sortedPcts[mid]
        : (sortedPcts[mid - 1] + sortedPcts[mid]) / 2;

    return {
        n: valid.length,
        meanPct: Number(meanOf(pcts).toFixed(1)),
        sdPct: pcts.length > 1 ? Number(sdOf(pcts).toFixed(1)) : null,
        medianPct: Number(medianPct.toFixed(1)),
        minPct: Number(Math.min(...pcts).toFixed(1)),
        maxPct: Number(Math.max(...pcts).toFixed(1)),
        meanRaw: Number(meanOf(raws).toFixed(2)),
        sdRaw: raws.length > 1 ? Number(sdOf(raws).toFixed(2)) : null,
        meanRtMs: rts.length ? Math.round(meanOf(rts)) : null,
        medianRtMs: rts.length ? computeMedian(rts) : null
    };
}

function gatherLocalCohortRecords(currentUser) {
    const byId = new Map();
    const absorb = (record) => {
        if (!record || typeof record !== "object" || !record.id) return;
        const id = String(record.id);
        const prev = byId.get(id) || {};
        byId.set(id, { ...prev, ...record, id });
    };

    const accounts = readJsonStorage("lasa_quest_admin_accounts_v1", []);
    if (Array.isArray(accounts)) accounts.forEach(absorb);

    const demoProfiles = readJsonStorage(DEMO_PROFILES_STORAGE_KEY, {});
    if (demoProfiles && typeof demoProfiles === "object") {
        Object.values(demoProfiles).forEach(absorb);
    }


    const currentSaved = readJsonStorage(CURRENT_PROGRESS_STORAGE_KEY, null);
    if (currentSaved?.id) absorb(currentSaved);
    if (currentUser?.id) absorb(currentUser);

    return Array.from(byId.values());
}

export async function fetchAdminCohortAnalytics({ currentUser = null, filters = {}, includeLocalSample = null } = {}) {
    let profiles = [];
    let attempts = [];
    let sourceMode = "demo";
    let warning = "";

    if (isSupabaseConfigured && supabase) {
        sourceMode = "live";
        try {
            const [profilesRes, attemptsRes] = await Promise.all([
                supabase.from("profiles").select("*").order("created_at", { ascending: false }),
                supabase.from("assessment_attempts").select("*").order("completed_at", { ascending: true })
            ]);

            if (!profilesRes.error && Array.isArray(profilesRes.data)) {
                profiles = profilesRes.data;
            } else if (profilesRes.error) {
                warning = profilesRes.error.message || "Could not load profiles from Supabase.";
            }

            if (!attemptsRes.error && Array.isArray(attemptsRes.data)) {
                attempts = attemptsRes.data.map(normalizeAttemptRecord).filter(Boolean);
            } else if (attemptsRes.error) {
                const localAttempts = readLocalAttemptsList();
                attempts = localAttempts;
                if (!isSupabaseMissingResourceError(attemptsRes.error)) {
                    warning = attemptsRes.error.message || warning;
                }
            }
        } catch (err) {
            warning = err.message || "Could not fetch live analytics; showing local cache.";
            profiles = gatherLocalCohortRecords(currentUser);
            attempts = readLocalAttemptsList();
        }
    } else {
        const dir = await listAccounts(currentUser);
        const roster = Array.isArray(dir?.accounts) ? dir.accounts : [];
        const localMerged = gatherLocalCohortRecords(currentUser);
        const mergedById = new Map();
        roster.forEach((entry) => {
            if (entry?.id) mergedById.set(String(entry.id), entry);
        });
        localMerged.forEach((entry) => {
            if (entry?.id) {
                mergedById.set(String(entry.id), { ...(mergedById.get(String(entry.id)) || {}), ...entry });
            }
        });
        profiles = Array.from(mergedById.values());
        attempts = readLocalAttemptsList();
    }

    // Count real paired Pre+Post learners before considering local-only sample overlay
    const realWavesByUser = new Map();
    attempts.forEach((att) => {
        if (!att?.user_id) return;
        if (!realWavesByUser.has(att.user_id)) realWavesByUser.set(att.user_id, new Set());
        realWavesByUser.get(att.user_id).add(att.wave);
    });
    let realPairedCount = 0;
    realWavesByUser.forEach((waveSet) => {
        if (waveSet.has("pre") && waveSet.has("post")) realPairedCount += 1;
    });

    const localSample = loadLocalSampleCohort();
    const hasSample = Boolean(localSample?.profiles?.length);
    const savedPref = getIncludeLocalSamplePreference();
    const effectiveIncludeSample = hasSample && (
        typeof includeLocalSample === "boolean"
            ? includeLocalSample
            : savedPref !== null
                ? savedPref
                : realPairedCount === 0
    );

    const combinedProfiles = effectiveIncludeSample
        ? [...profiles, ...localSample.profiles.map((p) => ({ ...p, isLocalSample: true }))]
        : profiles;
    const combinedAttempts = effectiveIncludeSample
        ? [...attempts, ...localSample.attempts.map((a) => ({ ...a, isLocalSample: true }))]
        : attempts;

    const settings = await getAssessmentSettings();
    const analytics = computeCohortAnalytics({ profiles: combinedProfiles, attempts: combinedAttempts, filters, settings });
    return {
        ...analytics,
        sourceMode,
        settings,
        warning,
        localSampleMeta: {
            hasSample,
            sampleLearnerCount: localSample?.profiles?.length || 0,
            sampleAttemptCount: localSample?.attempts?.length || 0,
            generatedAt: localSample?.generatedAt || null,
            includeSample: effectiveIncludeSample,
            realPairedCount
        }
    };
}

export function computeCohortAnalytics({ profiles = [], attempts = [], filters = {}, settings = DEFAULT_ASSESSMENT_SETTINGS } = {}) {
    const normalizedAttempts = (Array.isArray(attempts) ? attempts : []).map(normalizeAttemptRecord).filter((a) => a && a.protocol_version === ASSESSMENT_BANK_VERSION);
    const excludedHistoricalAttemptCount = (Array.isArray(attempts) ? attempts : []).length - normalizedAttempts.length;
    const attemptsByUser = new Map();
    normalizedAttempts.forEach((att) => {
        if (!attemptsByUser.has(att.user_id)) attemptsByUser.set(att.user_id, {});
        attemptsByUser.get(att.user_id)[att.wave] = att;
    });

    // Include learners (role === 'student') and any user who has assessment attempts recorded
    const profileMap = new Map();
    (Array.isArray(profiles) ? profiles : []).forEach((p) => {
        if (!p?.id) return;
        const id = String(p.id);
        const hasAttempts = attemptsByUser.has(id);
        if (p.role === "student" || hasAttempts) {
            profileMap.set(id, p);
        }
    });
    attemptsByUser.forEach((waveMap, userId) => {
        if (!profileMap.has(userId)) {
            const sample = waveMap.pre || waveMap.post || waveMap.retention;
            profileMap.set(userId, {
                id: userId,
                display_name: "Learner",
                email: "",
                role: "student",
                class_code: sample?.class_code || null,
                assigned_form: sample?.assigned_form || null
            });
        }
    });

    const allLearnerRows = Array.from(profileMap.values()).map((profile) => {
        const userId = String(profile.id);
        const waveMap = attemptsByUser.get(userId) || {};
        const cb = resolveUserCounterbalance(profile, settings);
        const pre = waveMap.pre || null;
        const post = waveMap.post || null;
        const retention = waveMap.retention || null;

        const firstName = profile.first_name || null;
        const lastName = profile.last_name || null;
        const fullName = [firstName, lastName].filter(Boolean).join(" ").trim()
            || profile.display_name
            || profile.username
            || "Learner";

        const rawGainPct = pre && post ? Number((post.percentage - pre.percentage).toFixed(1)) : null;
        const hakeGain = pre && post ? computeHakeGain(pre.percentage, post.percentage) : null;
        const rtShiftMs = pre && post && pre.mean_rt_ms > 0 && post.mean_rt_ms > 0
            ? post.mean_rt_ms - pre.mean_rt_ms
            : null;
        const preTrainedPct = pre?.trained_pct ?? null;
        const preTransferPct = pre?.transfer_pct ?? null;
        const postTrainedPct = post?.trained_pct ?? null;
        const postTransferPct = post?.transfer_pct ?? null;
        const retentionTrainedPct = retention?.trained_pct ?? null;
        const retentionTransferPct = retention?.transfer_pct ?? null;
        const trainedGainPct = preTrainedPct !== null && postTrainedPct !== null
            ? Number((postTrainedPct - preTrainedPct).toFixed(1))
            : null;
        const transferGainPct = preTransferPct !== null && postTransferPct !== null
            ? Number((postTransferPct - preTransferPct).toFixed(1))
            : null;

        const stagesCleared = getCompletedCoreStageCount(profile);
        const levelStars = profile.level_stars && typeof profile.level_stars === "object" ? profile.level_stars : {};
        let totalStars = 0;
        let zonesMastered = 0;
        (allUnits || []).forEach((unit) => {
            const stageIds = (unit?.levels || []).map((l) => l.id);
            let unitStars = 0;
            stageIds.forEach((id) => {
                const legacyId = id.replace(/^level_/, "lesson_");
                const starVal = Math.max(
                    0,
                    Math.min(4, Math.round(finiteNumber(levelStars[id] ?? levelStars[legacyId], 0)))
                );
                unitStars += starVal;
            });
            totalStars += unitStars;
            if (stageIds.length > 0 && unitStars >= stageIds.length * 4) {
                zonesMastered += 1;
            }
        });
        const practiceDrills = Math.max(0, finiteNumber(profile.practice_sessions_completed, 0));
        const srsRecords = profile.srs_records && typeof profile.srs_records === "object" ? profile.srs_records : {};
        const srsValues = Object.values(srsRecords);
        const srsSuccesses = srsValues.reduce((sum, rec) => sum + Math.max(0, finiteNumber(rec?.successCount, 0)), 0);
        const srsMistakes = srsValues.reduce((sum, rec) => sum + Math.max(0, finiteNumber(rec?.mistakeCount, 0)), 0);
        const srsReviews = srsSuccesses + srsMistakes;
        const srsPairsPracticed = srsValues.filter(
            (rec) => (Math.max(0, finiteNumber(rec?.successCount, 0)) + Math.max(0, finiteNumber(rec?.mistakeCount, 0))) > 0
        ).length;
        const srsPairsMastered = srsValues.filter((rec) => finiteNumber(rec?.stage, 0) >= 3).length;
        const totalXp = Math.max(0, finiteNumber(profile.xp, 0));
        const perf = profile.performance_stats || {};
        const curriculumAnswered = Math.max(0, finiteNumber(perf.totalAnswered, 0));
        const curriculumCorrect = Math.min(curriculumAnswered, Math.max(0, finiteNumber(perf.totalCorrect, 0)));
        const curriculumAccuracyPct = curriculumAnswered > 0
            ? Number(((curriculumCorrect / curriculumAnswered) * 100).toFixed(1))
            : null;

        return {
            userId,
            fullName,
            firstName,
            lastName,
            email: profile.email || "",
            username: profile.username || "",
            birthday: profile.birthday || null,
            age: computeAgeYears(profile.birthday),
            classCode: profile.class_code || pre?.class_code || post?.class_code || "UNASSIGNED",
            assignedForm: profile.assigned_form || pre?.assigned_form || post?.assigned_form || cb.assignedForm,
            preForm: pre?.form_id || profile.pre_form || cb.preForm,
            postForm: post?.form_id || profile.post_form || cb.postForm,
            retentionForm: retention?.form_id || cb.retentionForm,
            isActive: profile.is_active !== false,
            pre,
            post,
            retention,
            rawGainPct,
            hakeGain,
            rtShiftMs,
            preTrainedPct,
            preTransferPct,
            postTrainedPct,
            postTransferPct,
            retentionTrainedPct,
            retentionTransferPct,
            trainedGainPct,
            transferGainPct,
            stagesCleared,
            totalStars,
            zonesMastered,
            practiceDrills,
            srsReviews,
            srsSuccesses,
            srsMistakes,
            srsPairsPracticed,
            srsPairsMastered,
            srsRecords,
            totalXp,
            streak: Math.max(0, finiteNumber(profile.streak, 0)),
            curriculumAnswered,
            curriculumCorrect,
            curriculumAccuracyPct,
            completedLessons: Array.isArray(profile.completed_lessons) ? profile.completed_lessons : [],
            lastActiveDate: profile.last_active_date || null,
            updatedAt: profile.updated_at || post?.completed_at || pre?.completed_at || profile.created_at || null,
            isLocalSample: Boolean(profile.isLocalSample)
        };
    });

    const availableClassCodes = Array.from(
        new Set(allLearnerRows.map((r) => r.classCode).filter((c) => c && c !== "UNASSIGNED"))
    ).sort();

    // Apply global cohort filters
    const filterClass = filters.classCode && filters.classCode !== "all" ? filters.classCode : null;
    const filterForm = filters.assignedForm && filters.assignedForm !== "all" ? filters.assignedForm : null;
    const filterDateFrom = filters.dateFrom || "";
    const filterDateTo = filters.dateTo || "";

    const filteredLearners = allLearnerRows.filter((row) => {
        if (filterClass && row.classCode !== filterClass) return false;
        if (filterForm && row.assignedForm !== filterForm) return false;
        if (filterDateFrom || filterDateTo) {
            const timestamps = [row.pre?.completed_at, row.post?.completed_at, row.retention?.completed_at, row.updatedAt]
                .filter(Boolean)
                .map((iso) => iso.slice(0, 10));
            const refDate = timestamps[0] || "";
            if (filterDateFrom && (!refDate || refDate < filterDateFrom)) return false;
            if (filterDateTo && (!refDate || refDate > filterDateTo)) return false;
        }
        return true;
    });

    const filteredUserIds = new Set(filteredLearners.map((r) => r.userId));
    const filteredAttempts = normalizedAttempts.filter((a) => filteredUserIds.has(a.user_id));

    const preAttempts = filteredLearners.map((r) => r.pre).filter(Boolean);
    const postAttempts = filteredLearners.map((r) => r.post).filter(Boolean);
    const retentionAttempts = filteredLearners.map((r) => r.retention).filter(Boolean);
    const pairedRows = filteredLearners.filter((r) => r.pre && r.post);
    const completeThreeWaveRows = filteredLearners.filter((r) => r.pre && r.post && r.retention);
    const inProgressCount = filteredLearners.filter((r) => r.pre && !r.post).length;

    const preStats = summarizeWaveScores(preAttempts);
    const postStats = summarizeWaveScores(postAttempts);
    const retentionStats = summarizeWaveScores(retentionAttempts);

    const pairedRawGains = pairedRows.map((r) => r.rawGainPct).filter((v) => Number.isFinite(v));
    const pairedHakeGains = pairedRows.map((r) => r.hakeGain).filter((v) => Number.isFinite(v));
    const pairedRtShifts = pairedRows.map((r) => r.rtShiftMs).filter((v) => Number.isFinite(v));

    const pairedPreMean = meanOf(pairedRows.map((r) => r.pre.percentage));
    const pairedPostMean = meanOf(pairedRows.map((r) => r.post.percentage));
    const cohortHakeG = pairedPreMean !== null && pairedPostMean !== null
        ? computeHakeGain(pairedPreMean, pairedPostMean)
        : null;

    const totalLearners = filteredLearners.length;
    const denominator = Math.max(1, totalLearners);
    const prePctRate = Number(((preAttempts.length / denominator) * 100).toFixed(1));
    const postPctRate = Number(((postAttempts.length / denominator) * 100).toFixed(1));
    const retentionPctRate = Number(((retentionAttempts.length / denominator) * 100).toFixed(1));
    const attritionPct = preAttempts.length > 0
        ? Number((((preAttempts.length - retentionAttempts.length) / preAttempts.length) * 100).toFixed(1))
        : 0;

    // Modality Breakdown across Pre, Post, Retention
    const modalityBreakdown = ASSESSMENT_MODALITIES.map((mod) => {
        const calcMod = (list) => {
            const matching = list.flatMap((a) => a.item_responses || []).filter((item) => item?.modality === mod);
            if (!matching.length) return { n: 0, correct: 0, accuracyPct: null, meanRtMs: null };
            const correct = matching.filter((item) => item.is_correct).length;
            const rts = matching.map((item) => Number(item.response_time_ms) || 0).filter((rt) => rt > 0);
            return {
                n: matching.length,
                correct,
                accuracyPct: Number(((correct / matching.length) * 100).toFixed(1)),
                meanRtMs: rts.length ? Math.round(meanOf(rts)) : null
            };
        };
        return {
            modality: mod,
            label: ASSESSMENT_MODALITY_LABELS[mod],
            pre: calcMod(preAttempts),
            post: calcMod(postAttempts),
            retention: calcMod(retentionAttempts)
        };
    });

    // Zone 1..4 Breakdown across Pre, Post, Retention + Curriculum Mastery
    const zoneBreakdown = [1, 2, 3, 4].map((zoneId) => {
        const calcZone = (list) => {
            const matching = list.flatMap((a) => a.item_responses || []).filter((item) => Number(item?.zone_id) === zoneId);
            if (!matching.length) return { n: 0, correct: 0, accuracyPct: null };
            const correct = matching.filter((item) => item.is_correct).length;
            return {
                n: matching.length,
                correct,
                accuracyPct: Number(((correct / matching.length) * 100).toFixed(1))
            };
        };
        const unit = allUnits[zoneId - 1];
        const unitStageIds = (unit?.levels || []).map((l) => l.id);
        const cohortZoneMasteryPct = filteredLearners.length && unitStageIds.length
            ? Number((meanOf(
                filteredLearners.map((learner) => {
                    const normalized = new Set(learner.completedLessons.map((id) => String(id).replace(/^lesson_/, "level_")));
                    const cleared = unitStageIds.filter((id) => normalized.has(id)).length;
                    return (cleared / unitStageIds.length) * 100;
                })
            )).toFixed(1))
            : 0;

        return {
            zoneId,
            zoneLabel: `Zone ${zoneId}`,
            pre: calcZone(preAttempts),
            post: calcZone(postAttempts),
            retention: calcZone(retentionAttempts),
            curriculumCompletionPct: cohortZoneMasteryPct
        };
    });

    // 50-Pair Confusion & Error Matrix
    const canonicalPairs = [...(lasaPairsData?.pairs || []), ...HELD_OUT_TRANSFER_PAIRS.A, ...HELD_OUT_TRANSFER_PAIRS.B];
    const pairMatrix = canonicalPairs.map((pair) => {
        const meta = getPairZoneStageMeta(pair.id);
        const summarizePairWave = (list) => {
            const items = list.flatMap((a) => a.item_responses || []).filter((item) => item?.pair_id === pair.id);
            if (!items.length) return { n: 0, errors: 0, errorPct: null, meanRtMs: null, distractors: {} };
            const wrong = items.filter((item) => !item.is_correct);
            const rts = items.map((item) => Number(item.response_time_ms) || 0).filter((rt) => rt > 0);
            const distractors = {};
            wrong.forEach((item) => {
                const chosen = String(item.selected_answer || "Unknown");
                distractors[chosen] = (distractors[chosen] || 0) + 1;
            });
            return {
                n: items.length,
                errors: wrong.length,
                errorPct: Number(((wrong.length / items.length) * 100).toFixed(1)),
                meanRtMs: rts.length ? Math.round(meanOf(rts)) : null,
                distractors
            };
        };

        const prePair = summarizePairWave(preAttempts);
        const postPair = summarizePairWave(postAttempts);
        const retentionPair = summarizePairWave(retentionAttempts);

        // Curriculum SRS aggregated errors across filtered learners
        let srsTotal = 0;
        let srsErrors = 0;
        filteredLearners.forEach((learner) => {
            const rec = learner.srsRecords?.[pair.id];
            if (rec) {
                const okCount = Math.max(0, finiteNumber(rec.successCount, 0));
                const errCount = Math.max(0, finiteNumber(rec.mistakeCount, 0));
                srsTotal += okCount + errCount;
                srsErrors += errCount;
            }
        });
        const curriculumErrorPct = srsTotal > 0 ? Number(((srsErrors / srsTotal) * 100).toFixed(1)) : null;

        // Top confused distractor overall
        const mergedDistractors = { ...prePair.distractors };
        Object.entries(postPair.distractors).forEach(([k, v]) => {
            mergedDistractors[k] = (mergedDistractors[k] || 0) + v;
        });
        Object.entries(retentionPair.distractors).forEach(([k, v]) => {
            mergedDistractors[k] = (mergedDistractors[k] || 0) + v;
        });
        const topConfusionEntry = Object.entries(mergedDistractors).sort((a, b) => b[1] - a[1])[0] || null;
        const combinedRts = [prePair.meanRtMs, postPair.meanRtMs, retentionPair.meanRtMs].filter((v) => Number.isFinite(v));
        const totalResponses = prePair.n + postPair.n + retentionPair.n;
        const totalErrors = prePair.errors + postPair.errors + retentionPair.errors;

        return {
            pairId: pair.id,
            zoneId: pair.id.startsWith("transfer_") ? null : meta?.zoneNumber || 1,
            zoneName: pair.id.startsWith("transfer_") ? "Held-Out Transfer" : meta?.zoneName || "Zone 1",
            tallManA: pair.drugA.tallManName,
            tallManB: pair.drugB.tallManName,
            preErrorPct: prePair.errorPct,
            preN: prePair.n,
            curriculumErrorPct,
            curriculumN: srsTotal,
            curriculumErrors: srsErrors,
            curriculumSuccesses: Math.max(0, srsTotal - srsErrors),
            postErrorPct: postPair.errorPct,
            postN: postPair.n,
            retentionErrorPct: retentionPair.errorPct,
            overallErrorPct: totalResponses > 0 ? Number(((totalErrors / totalResponses) * 100).toFixed(1)) : null,
            topDistractor: topConfusionEntry ? topConfusionEntry[0] : null,
            topDistractorCount: topConfusionEntry ? topConfusionEntry[1] : 0,
            meanRtMs: combinedRts.length ? Math.round(meanOf(combinedRts)) : null
        };
    }).sort((a, b) => (b.preErrorPct ?? b.overallErrorPct ?? -1) - (a.preErrorPct ?? a.overallErrorPct ?? -1));

    // Engagement metrics across filtered learners
    const meanXp = filteredLearners.length ? Math.round(meanOf(filteredLearners.map((r) => r.totalXp))) : 0;
    const meanStagesCleared = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.stagesCleared)).toFixed(1)) : 0;
    const meanStars = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.totalStars)).toFixed(1)) : 0;
    const meanPracticeDrills = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.practiceDrills)).toFixed(1)) : 0;
    const meanSrsReviews = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.srsReviews)).toFixed(1)) : 0;
    const meanStreak = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.streak)).toFixed(1)) : 0;
    const activeLearnersCount = filteredLearners.filter(
        (r) => r.stagesCleared > 0 || r.practiceDrills > 0 || r.curriculumAnswered > 0 || r.srsReviews > 0
    ).length;
    const practiceActiveCount = filteredLearners.filter((r) => r.practiceDrills > 0).length;
    const totalStagesCleared = filteredLearners.reduce((sum, r) => sum + r.stagesCleared, 0);
    const totalCurrAns = filteredLearners.reduce((sum, r) => sum + r.curriculumAnswered, 0);
    const totalCurrRight = filteredLearners.reduce((sum, r) => sum + r.curriculumCorrect, 0);
    const totalSrsReviews = filteredLearners.reduce((sum, r) => sum + r.srsReviews, 0);
    const totalSrsMistakes = filteredLearners.reduce((sum, r) => sum + r.srsMistakes, 0);
    const overallCurriculumAccuracyPct = totalCurrAns > 0 ? Number(((totalCurrRight / totalCurrAns) * 100).toFixed(1)) : null;

    const formDistribution = {
        A: filteredLearners.filter((r) => r.assignedForm === "A").length,
        B: filteredLearners.filter((r) => r.assignedForm === "B").length
    };

    const summarizeSubscale = (key) => {
        const preVals = preAttempts.map((a) => a[key]).filter((v) => Number.isFinite(v));
        const postVals = postAttempts.map((a) => a[key]).filter((v) => Number.isFinite(v));
        const retVals = retentionAttempts.map((a) => a[key]).filter((v) => Number.isFinite(v));
        const pairedSub = pairedRows
            .filter((r) => Number.isFinite(r.pre?.[key]) && Number.isFinite(r.post?.[key]))
            .map((r) => ({ pre: r.pre[key], post: r.post[key] }));
        const preMeanPct = preVals.length ? Number(meanOf(preVals).toFixed(1)) : null;
        const postMeanPct = postVals.length ? Number(meanOf(postVals).toFixed(1)) : null;
        const retentionMeanPct = retVals.length ? Number(meanOf(retVals).toFixed(1)) : null;
        const pPre = pairedSub.length ? meanOf(pairedSub.map((p) => p.pre)) : null;
        const pPost = pairedSub.length ? meanOf(pairedSub.map((p) => p.post)) : null;
        const rawGainPct = pPre !== null && pPost !== null ? Number((pPost - pPre).toFixed(1)) : null;
        const cohortHake = pPre !== null && pPost !== null ? computeHakeGain(pPre, pPost) : null;
        return {
            preMeanPct,
            postMeanPct,
            retentionMeanPct,
            rawGainPct,
            cohortHakeG: cohortHake,
            preN: preVals.length,
            postN: postVals.length,
            retentionN: retVals.length,
            pairedN: pairedSub.length
        };
    };

    const maxScoreObserved = filteredAttempts.length
        ? Math.max(...filteredAttempts.map((a) => a.max_score || ASSESSMENT_ITEM_COUNT))
        : ASSESSMENT_ITEM_COUNT;

    return {
        kpis: {
            totalLearners,
            maxScore: maxScoreObserved,
            preCompletedCount: preAttempts.length,
            preCompletedPct: prePctRate,
            inProgressCount,
            postCompletedCount: postAttempts.length,
            postCompletedPct: postPctRate,
            retentionCompletedCount: retentionAttempts.length,
            retentionCompletedPct: retentionPctRate,
            pairedCount: pairedRows.length,
            completeThreeWaveCount: completeThreeWaveRows.length,
            attritionPct,
            targetCompleteSample: THESIS_SAMPLE_TARGETS.completeSampleTarget,
            targetRecruitedSample: THESIS_SAMPLE_TARGETS.recruitedSampleTarget,
            preStats,
            postStats,
            retentionStats,
            meanRawGainPct: pairedRawGains.length ? Number(meanOf(pairedRawGains).toFixed(1)) : null,
            sdRawGainPct: pairedRawGains.length >= 2 ? Number((sdOf(pairedRawGains) ?? 0).toFixed(1)) : null,
            meanIndividualHakeG: pairedHakeGains.length ? Number(meanOf(pairedHakeGains).toFixed(3)) : null,
            cohortHakeG,
            meanRtShiftMs: pairedRtShifts.length ? Math.round(meanOf(pairedRtShifts)) : null,
            formDistribution,
            subscaleComparison: {
                trained: summarizeSubscale("trained_pct"),
                transfer: summarizeSubscale("transfer_pct")
            },
            engagement: {
                activeLearnersCount,
                practiceActiveCount,
                totalStagesCleared,
                meanXp,
                meanStagesCleared,
                meanStars,
                meanPracticeDrills,
                meanSrsReviews,
                meanStreak,
                totalCurriculumAnswered: totalCurrAns,
                totalCurriculumCorrect: totalCurrRight,
                totalSrsReviews,
                totalSrsMistakes,
                overallCurriculumAccuracyPct
            }
        },
        excludedHistoricalAttemptCount,
        availableClassCodes,
        modalityBreakdown,
        zoneBreakdown,
        pairMatrix,
        learners: filteredLearners,
        attempts: filteredAttempts
    };
}

function escapeCsvCell(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "number" && !Number.isFinite(value)) return "";
    const raw = String(value);
    const str = /^[=+@\t\r]/.test(raw) || /^-\D/.test(raw) ? `'${raw}` : raw;
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, "\"\"")}"`;
    }
    return str;
}

function toCsvString(headers, rows) {
    const lines = [headers.map(escapeCsvCell).join(",")];
    rows.forEach((row) => {
        lines.push(row.map(escapeCsvCell).join(","));
    });
    return `\uFEFF${lines.join("\r\n")}`;
}

export function buildLearnerActivitySummaryCsv(analytics) {
    const headers = [
        "user_id",
        "full_name",
        "first_name",
        "last_name",
        "email",
        "username",
        "birthday",
        "age",
        "class_code",
        "stages_completed",
        "total_stars",
        "zones_mastered",
        "practice_sessions",
        "srs_pairs_practiced",
        "srs_pairs_mastered",
        "srs_reviews",
        "srs_successes",
        "srs_mistakes",
        "curriculum_answered",
        "curriculum_correct",
        "curriculum_accuracy_pct",
        "total_xp",
        "daily_streak",
        "last_active_date",
        "data_source"
    ];

    const learners = Array.isArray(analytics?.learners) ? analytics.learners : [];
    const rows = learners.map((r) => [
        r.userId,
        r.fullName,
        r.firstName || "",
        r.lastName || "",
        r.email || "",
        r.username || "",
        r.birthday || "",
        r.age ?? "",
        r.classCode === "UNASSIGNED" ? "" : r.classCode,
        r.stagesCleared,
        r.totalStars ?? 0,
        r.zonesMastered ?? 0,
        r.practiceDrills,
        r.srsPairsPracticed ?? 0,
        r.srsPairsMastered ?? 0,
        r.srsReviews,
        r.srsSuccesses ?? 0,
        r.srsMistakes ?? 0,
        r.curriculumAnswered,
        r.curriculumCorrect,
        r.curriculumAccuracyPct ?? "",
        r.totalXp,
        r.streak,
        r.lastActiveDate || "",
        r.isLocalSample ? "local_sample" : "real"
    ]);

    return toCsvString(headers, rows);
}

export function buildPairConfusionMatrixCsv(analytics, { includeLegacy = false } = {}) {
    const baseHeaders = [
        "pair_id",
        "zone_id",
        "zone_name",
        "drug_a_tallman",
        "drug_b_tallman",
        "curriculum_attempts",
        "curriculum_mistakes",
        "curriculum_successes",
        "curriculum_error_pct"
    ];
    const headers = includeLegacy
        ? [...baseHeaders, "legacy_pre_attempts", "legacy_pre_error_pct", "legacy_post_attempts", "legacy_post_error_pct", "legacy_top_distractor", "legacy_mean_rt_ms"]
        : baseHeaders;

    const pairs = (Array.isArray(analytics?.pairMatrix) ? analytics.pairMatrix : [])
        .filter((p) => includeLegacy || p.zoneId !== null);

    const rows = pairs.map((p) => {
        const base = [
            p.pairId,
            p.zoneId ?? "",
            p.zoneName || "",
            p.tallManA || "",
            p.tallManB || "",
            p.curriculumN ?? 0,
            p.curriculumErrors ?? 0,
            p.curriculumSuccesses ?? 0,
            p.curriculumErrorPct ?? ""
        ];
        if (!includeLegacy) return base;
        return [
            ...base,
            p.preN ?? 0,
            p.preErrorPct ?? "",
            p.postN ?? 0,
            p.postErrorPct ?? "",
            p.topDistractor || "",
            p.meanRtMs ?? ""
        ];
    });

    return toCsvString(headers, rows);
}

/** @deprecated Legacy in-app paired Pre/Post/Retention CSV export (assessments moved to Paper / Google Docs). */
export function buildPairedLearnerSummaryCsv(analytics) {
    const headers = [
        "user_id",
        "full_name",
        "first_name",
        "last_name",
        "email",
        "birthday",
        "age",
        "class_code",
        "protocol_version",
        "retention_delay_hours",
        "counterbalanced_form",
        "pre_form",
        "pre_score",
        "pre_max_score",
        "pre_pct",
        "pre_trained_pct",
        "pre_transfer_pct",
        "pre_mean_rt_ms",
        "pre_median_rt_ms",
        "pre_focus_loss_count",
        "pre_completed_at",
        "post_form",
        "post_score",
        "post_max_score",
        "post_pct",
        "post_trained_pct",
        "post_transfer_pct",
        "post_mean_rt_ms",
        "post_median_rt_ms",
        "post_focus_loss_count",
        "post_completed_at",
        "retention_form",
        "retention_score",
        "retention_max_score",
        "retention_pct",
        "retention_trained_pct",
        "retention_transfer_pct",
        "retention_mean_rt_ms",
        "retention_completed_at",
        "raw_gain_pct",
        "trained_gain_pct",
        "transfer_gain_pct",
        "hake_normalized_gain",
        "rt_shift_ms",
        "stages_completed",
        "practice_sessions",
        "srs_reviews",
        "total_xp",
        "daily_streak",
        "curriculum_accuracy_pct",
        "last_active_date",
        "data_source"
    ];

    const learners = Array.isArray(analytics?.learners) ? analytics.learners : [];
    const rows = learners.map((r) => [
        r.userId,
        r.fullName,
        r.firstName || "",
        r.lastName || "",
        r.email || "",
        r.birthday || "",
        r.age ?? "",
        r.classCode === "UNASSIGNED" ? "" : r.classCode,
        ASSESSMENT_BANK_VERSION,
        48,
        r.assignedForm,
        r.pre?.form_id || "",
        r.pre?.score ?? "",
        r.pre?.max_score ?? "",
        r.pre?.percentage ?? "",
        r.pre?.trained_pct ?? "",
        r.pre?.transfer_pct ?? "",
        r.pre?.mean_rt_ms ?? "",
        r.pre?.median_rt_ms ?? "",
        r.pre?.focus_loss_count ?? "",
        r.pre?.completed_at || "",
        r.post?.form_id || "",
        r.post?.score ?? "",
        r.post?.max_score ?? "",
        r.post?.percentage ?? "",
        r.post?.trained_pct ?? "",
        r.post?.transfer_pct ?? "",
        r.post?.mean_rt_ms ?? "",
        r.post?.median_rt_ms ?? "",
        r.post?.focus_loss_count ?? "",
        r.post?.completed_at || "",
        r.retention?.form_id || "",
        r.retention?.score ?? "",
        r.retention?.max_score ?? "",
        r.retention?.percentage ?? "",
        r.retention?.trained_pct ?? "",
        r.retention?.transfer_pct ?? "",
        r.retention?.mean_rt_ms ?? "",
        r.retention?.completed_at || "",
        r.rawGainPct ?? "",
        r.trainedGainPct ?? "",
        r.transferGainPct ?? "",
        r.hakeGain ?? "",
        r.rtShiftMs ?? "",
        r.stagesCleared,
        r.practiceDrills,
        r.srsReviews,
        r.totalXp,
        r.streak,
        r.curriculumAccuracyPct ?? "",
        r.lastActiveDate || "",
        r.isLocalSample ? "local_sample" : "real"
    ]);

    return toCsvString(headers, rows);
}

export function buildItemLevelResponseLogCsv(analytics) {
    const headers = [
        "user_id",
        "full_name",
        "class_code",
        "assigned_form",
        "protocol_version",
        "assessment_wave",
        "form_id",
        "item_order",
        "item_id",
        "pair_id",
        "item_category",
        "subscale",
        "difficulty_tier",
        "zone_id",
        "stage_id",
        "modality",
        "target_drug",
        "distractor_drugs",
        "selected_answer",
        "correct_answer",
        "is_correct",
        "response_time_ms",
        "audio_replays",
        "tab_blur_count",
        "focus_lost_ms",
        "orthographic_similarity_pct",
        "completed_at",
        "data_source"
    ];

    const learnerById = new Map((analytics?.learners || []).map((r) => [r.userId, r]));
    const rows = [];

    (analytics?.attempts || []).forEach((att) => {
        const learner = learnerById.get(att.user_id);
        (att.item_responses || []).forEach((item, idx) => {
            rows.push([
                att.user_id,
                learner?.fullName || "",
                learner?.classCode && learner.classCode !== "UNASSIGNED" ? learner.classCode : (att.class_code || ""),
                learner?.assignedForm || att.assigned_form || "",
                att.protocol_version,
                att.wave,
                att.form_id,
                idx + 1,
                item.item_id || "",
                item.pair_id || "",
                item.item_category || (item.stage_id === "held_out_transfer" || String(item.pair_id || "").startsWith("transfer_") ? "transfer" : "trained"),
                item.subscale || item.item_category || "",
                item.difficulty_tier || "",
                item.zone_id ?? "",
                item.stage_id || "",
                item.modality || "",
                item.target_drug || "",
                Array.isArray(item.distractor_drugs) ? item.distractor_drugs.join(" | ") : "",
                item.selected_answer ?? "",
                item.correct_answer ?? "",
                item.is_correct ? 1 : 0,
                item.response_time_ms ?? "",
                item.audio_replays_count ?? 0,
                item.tab_blur_count ?? 0,
                item.focus_lost_ms ?? 0,
                item.orthographic_similarity_pct ?? "",
                att.completed_at || "",
                att.isLocalSample || learner?.isLocalSample ? "local_sample" : "real"
            ]);
        });
    });

    return toCsvString(headers, rows);
}

export function buildFullRawDatasetJson(analytics) {
    return JSON.stringify(
        {
            exportedAt: new Date().toISOString(),
            protocolVersion: ASSESSMENT_BANK_VERSION,
            retentionDelayHours: 48,
            thesisSampleTargets: THESIS_SAMPLE_TARGETS,
            settings: analytics?.settings || DEFAULT_ASSESSMENT_SETTINGS,
            kpis: analytics?.kpis || {},
            modalityBreakdown: analytics?.modalityBreakdown || [],
            zoneBreakdown: analytics?.zoneBreakdown || [],
            pairMatrix: analytics?.pairMatrix || [],
            learners: analytics?.learners || [],
            attempts: analytics?.attempts || []
        },
        null,
        2
    );
}

export function triggerResearchDownload(content, filename, mimeType = "text/csv;charset=utf-8;") {
    if (typeof document === "undefined") return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
