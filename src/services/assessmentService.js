import lasaPairsData from "../data/lasaPairs.json" with { type: "json" };
import { allUnits } from "../data/levels/index.js";
import {
    ASSESSMENT_MODALITIES,
    ASSESSMENT_MODALITY_LABELS,
    getAssessmentFormItems
} from "../data/assessmentForms.js";
import { getPairZoneStageMeta } from "./drugService.js";
import { listAccounts } from "./accountService.js";
import { getLevelProgress } from "./levelingService.js";
import { setUserProfileCache } from "./userService.js";
import { supabase, isSupabaseConfigured } from "./supabaseClient.js";

const ATTEMPTS_STORAGE_KEY = "lasa_assessment_attempts_v1";
const SETTINGS_STORAGE_KEY = "lasa_assessment_settings_v1";
const ASSIGNMENTS_STORAGE_KEY = "lasa_assessment_assignments_v1";
const LOCAL_PROFILES_SNAPSHOT_KEY = "lasa_assessment_local_profiles_v1";
const DEMO_PROFILES_STORAGE_KEY = "lasa_quest_demo_profiles_v1";
const CURRENT_PROGRESS_STORAGE_KEY = "duoclongo_user_progress";

export const THESIS_SAMPLE_TARGETS = {
    completeSampleTarget: 41,
    recruitedSampleTarget: 50,
    attritionAllowancePct: 15
};

export const DEFAULT_ASSESSMENT_SETTINGS = {
    requirePretestBeforeStage1: false,
    postTestMilestoneStages: 24,
    retentionDelayDays: 7,
    retentionFormMode: "C",
    timedModeEnabled: false,
    timedModeMinutes: 15
};

export const WAVE_LABELS = {
    pre: "Baseline Pre-Test",
    post: "Immediate Post-Test",
    retention: "Delayed Retention Test"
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
    } catch {
        // Ignore storage quota errors
    }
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
    const milestone = Number(src.postTestMilestoneStages ?? src.post_test_milestone_stages);
    const delayDays = Number(src.retentionDelayDays ?? src.retention_delay_days);
    const timedMins = Number(src.timedModeMinutes ?? src.timed_mode_minutes);
    const retentionMode = src.retentionFormMode ?? src.retention_form_mode;
    return {
        requirePretestBeforeStage1: Boolean(src.requirePretestBeforeStage1 ?? src.require_pretest_before_stage1 ?? false),
        postTestMilestoneStages: Number.isFinite(milestone) ? Math.min(24, Math.max(0, Math.round(milestone))) : 24,
        retentionDelayDays: Number.isFinite(delayDays) ? Math.min(90, Math.max(0, Math.round(delayDays))) : 7,
        retentionFormMode: retentionMode === "baseline" ? "baseline" : "C",
        timedModeEnabled: Boolean(src.timedModeEnabled ?? src.timed_mode_enabled ?? false),
        timedModeMinutes: Number.isFinite(timedMins) ? Math.min(60, Math.max(5, Math.round(timedMins))) : 15
    };
}

export async function getAssessmentSettings() {
    const localCached = normalizeAssessmentSettings(readJsonStorage(SETTINGS_STORAGE_KEY, DEFAULT_ASSESSMENT_SETTINGS));
    if (isSupabaseConfigured && supabase) {
        try {
            const { data, error } = await supabase
                .from("assessment_settings")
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
    const merged = normalizeAssessmentSettings({ ...current, ...nextPartial });
    writeJsonStorage(SETTINGS_STORAGE_KEY, merged);

    let cloudSynced = false;
    let cloudNotice = "";
    if (isSupabaseConfigured && supabase) {
        try {
            const payload = {
                id: "global",
                require_pretest_before_stage1: merged.requirePretestBeforeStage1,
                post_test_milestone_stages: merged.postTestMilestoneStages,
                retention_delay_days: merged.retentionDelayDays,
                retention_form_mode: merged.retentionFormMode,
                timed_mode_enabled: merged.timedModeEnabled,
                timed_mode_minutes: merged.timedModeMinutes,
                updated_at: new Date().toISOString()
            };
            const { error } = await supabase
                .from("assessment_settings")
                .upsert([payload], { onConflict: "id" });
            if (!error) {
                cloudSynced = true;
            } else if (isSupabaseMissingResourceError(error)) {
                cloudNotice = "Saved locally; run 20261207_assessments_and_admin_analytics.sql in Supabase to sync across devices.";
            } else {
                cloudNotice = error.message || "Could not sync assessment settings to Supabase.";
            }
        } catch (err) {
            cloudNotice = err.message || "Could not sync assessment settings to Supabase.";
        }
    }

    dispatchAssessmentEvent("duoclongo:assessment-settings-updated", { settings: merged });
    return { ok: true, settings: merged, cloudSynced, notice: cloudNotice };
}

function readAssignmentsMap() {
    const raw = readJsonStorage(ASSIGNMENTS_STORAGE_KEY, {});
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

export function resolveUserCounterbalance(user, settings = DEFAULT_ASSESSMENT_SETTINGS) {
    const normalizedSettings = normalizeAssessmentSettings(settings);
    const map = readAssignmentsMap();
    const userId = user?.id ? String(user.id) : null;

    let assignedForm = user?.assigned_form === "A" || user?.assigned_form === "B"
        ? user.assigned_form
        : (userId && (map[userId] === "A" || map[userId] === "B") ? map[userId] : null);

    if (!assignedForm) {
        const assignedCount = Object.keys(map).length;
        if (assignedCount > 0) {
            const aCount = Object.values(map).filter((v) => v === "A").length;
            const bCount = Object.values(map).filter((v) => v === "B").length;
            assignedForm = aCount <= bCount ? "A" : "B";
        } else {
            const seed = String(userId || user?.email || user?.username || "learner");
            let sum = 0;
            for (let i = 0; i < seed.length; i += 1) sum += seed.charCodeAt(i);
            assignedForm = sum % 2 === 0 ? "A" : "B";
        }
        if (userId) {
            map[userId] = assignedForm;
            writeJsonStorage(ASSIGNMENTS_STORAGE_KEY, map);
        }
    } else if (userId && map[userId] !== assignedForm) {
        map[userId] = assignedForm;
        writeJsonStorage(ASSIGNMENTS_STORAGE_KEY, map);
    }

    const preForm = user?.pre_form === "A" || user?.pre_form === "B"
        ? user.pre_form
        : assignedForm;
    const postForm = user?.post_form === "A" || user?.post_form === "B"
        ? user.post_form
        : (preForm === "A" ? "B" : "A");
    const retentionForm = normalizedSettings.retentionFormMode === "baseline" ? preForm : "C";

    return {
        assignedForm,
        preForm,
        postForm,
        retentionForm
    };
}

export function getFormIdForWave(wave, counterbalance) {
    if (wave === "post") return counterbalance?.postForm || "B";
    if (wave === "retention") return counterbalance?.retentionForm || "C";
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

export function normalizeAttemptRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const score = Math.max(0, Number(raw.score) || 0);
    const maxScore = Math.max(1, Number(raw.max_score ?? raw.maxScore) || 25);
    const pct = Number.isFinite(Number(raw.percentage))
        ? Number(Number(raw.percentage).toFixed(2))
        : Number(((score / maxScore) * 100).toFixed(2));
    return {
        id: raw.id || `att_${raw.user_id || "local"}_${raw.wave || "pre"}`,
        user_id: String(raw.user_id || raw.userId || ""),
        wave: ["pre", "post", "retention"].includes(raw.wave) ? raw.wave : "pre",
        form_id: ["A", "B", "C"].includes(raw.form_id ?? raw.formId) ? (raw.form_id ?? raw.formId) : "A",
        assigned_form: ["A", "B"].includes(raw.assigned_form ?? raw.assignedForm) ? (raw.assigned_form ?? raw.assignedForm) : null,
        class_code: raw.class_code ?? raw.classCode ?? null,
        score,
        max_score: maxScore,
        percentage: pct,
        mean_rt_ms: Math.max(0, Math.round(Number(raw.mean_rt_ms ?? raw.meanRtMs) || 0)),
        median_rt_ms: Math.max(0, Math.round(Number(raw.median_rt_ms ?? raw.medianRtMs) || 0)),
        focus_loss_count: Math.max(0, Math.round(Number(raw.focus_loss_count ?? raw.focusLossCount) || 0)),
        focus_lost_ms: Math.max(0, Math.round(Number(raw.focus_lost_ms ?? raw.focusLostMs) || 0)),
        started_at: raw.started_at || raw.startedAt || new Date().toISOString(),
        completed_at: raw.completed_at || raw.completedAt || new Date().toISOString(),
        item_responses: Array.isArray(raw.item_responses ?? raw.itemResponses)
            ? (raw.item_responses ?? raw.itemResponses)
            : []
    };
}

function readLocalAttemptsList() {
    const raw = readJsonStorage(ATTEMPTS_STORAGE_KEY, []);
    return Array.isArray(raw) ? raw.map(normalizeAttemptRecord).filter(Boolean) : [];
}

function writeLocalAttemptRecord(attempt) {
    const list = readLocalAttemptsList();
    const filtered = list.filter(
        (entry) => !(entry.user_id === attempt.user_id && entry.wave === attempt.wave)
    );
    const updated = [...filtered, attempt];
    writeJsonStorage(ATTEMPTS_STORAGE_KEY, updated);
    return updated;
}

export async function getUserAssessmentAttempts(userId) {
    if (!userId) return [];
    const localOwn = readLocalAttemptsList().filter((a) => a.user_id === String(userId));
    if (isSupabaseConfigured && supabase) {
        try {
            const { data, error } = await supabase
                .from("assessment_attempts")
                .select("*")
                .eq("user_id", userId)
                .order("completed_at", { ascending: true });
            if (!error && Array.isArray(data)) {
                const cloudNormalized = data.map(normalizeAttemptRecord).filter(Boolean);
                const mergedMap = new Map();
                localOwn.forEach((a) => mergedMap.set(a.wave, a));
                cloudNormalized.forEach((a) => mergedMap.set(a.wave, a));
                return Array.from(mergedMap.values());
            }
        } catch {
            // Fall back cleanly to local storage
        }
    }
    return localOwn;
}

export function getAssessmentWaveStates(user, attempts = [], settings = DEFAULT_ASSESSMENT_SETTINGS) {
    const cfg = normalizeAssessmentSettings(settings);
    const cb = resolveUserCounterbalance(user, cfg);
    const byWave = {};
    (Array.isArray(attempts) ? attempts : []).forEach((att) => {
        if (att?.wave) byWave[att.wave] = att;
    });

    const completedStages = getCompletedCoreStageCount(user);
    const milestoneTarget = cfg.postTestMilestoneStages;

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
    const postUnlocked = Boolean(postAttempt) || completedStages >= milestoneTarget;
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
        lockReason: postUnlocked ? null : `Complete ${remainingStages} more ${remainingStages === 1 ? "Stage" : "Stages"} (${completedStages}/${milestoneTarget}) to unlock`
    };

    const retentionAttempt = byWave.retention || null;
    const delayMs = cfg.retentionDelayDays * 24 * 60 * 60 * 1000;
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
        title: "Delayed Retention Check",
        subtitle: retentionUnlocked
            ? `${cfg.retentionDelayDays}-day follow-up assessment measuring durable discrimination memory`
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
    return raw;
}

export function saveAssessmentDraft(userId, wave, draft) {
    if (!userId || !wave || !draft) return;
    writeJsonStorage(`lasa_assessment_draft_${userId}_${wave}`, {
        ...draft,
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

    const cleanItems = Array.isArray(itemResponses) ? itemResponses : [];
    const maxScore = cleanItems.length || getAssessmentFormItems(formId).length;
    const score = cleanItems.filter((item) => item?.is_correct).length;
    const percentage = Number(((score / Math.max(1, maxScore)) * 100).toFixed(2));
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
        user_id: String(user.id),
        wave,
        form_id: formId || getFormIdForWave(wave, cb),
        assigned_form: effectiveAssigned,
        class_code: user.class_code || null,
        score,
        max_score: maxScore,
        percentage,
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
                wave: record.wave,
                form_id: record.form_id,
                assigned_form: record.assigned_form,
                class_code: record.class_code,
                score: record.score,
                max_score: record.max_score,
                percentage: record.percentage,
                mean_rt_ms: record.mean_rt_ms,
                median_rt_ms: record.median_rt_ms,
                focus_loss_count: record.focus_loss_count,
                focus_lost_ms: record.focus_lost_ms,
                started_at: record.started_at,
                completed_at: record.completed_at,
                item_responses: record.item_responses
            };
            const { data, error } = await supabase
                .from("assessment_attempts")
                .insert([payload])
                .select()
                .maybeSingle();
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
    if (values.length < 2) return values.length === 1 ? 0 : null;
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
    if (prePct >= 100) return postPct >= 100 ? 0 : Number(((postPct - prePct) / 100).toFixed(4));
    return Number(((postPct - prePct) / (100 - prePct)).toFixed(4));
}

function computeKr20ForAttempts(attempts, formId) {
    const formAttempts = attempts.filter((a) => a.form_id === formId && Array.isArray(a.item_responses) && a.item_responses.length > 0);
    if (formAttempts.length < 2) return null;
    const k = formAttempts[0].item_responses.length;
    if (k < 2) return null;

    const itemScores = Array.from({ length: k }, (_, idx) =>
        formAttempts.map((att) => (att.item_responses[idx]?.is_correct ? 1 : 0))
    );
    const sumPQ = itemScores.reduce((sum, col) => {
        const p = meanOf(col);
        return sum + p * (1 - p);
    }, 0);
    const totalScores = formAttempts.map((att) => att.score);
    const totalSd = sdOf(totalScores);
    const totalVar = totalSd !== null ? totalSd ** 2 : 0;
    if (totalVar <= 0) return null;
    const kr20 = (k / (k - 1)) * (1 - sumPQ / totalVar);
    return Number.isFinite(kr20) ? Number(Math.max(-1, Math.min(1, kr20)).toFixed(3)) : null;
}

function computePairedDiagnostics(pairedRows) {
    if (!pairedRows.length) {
        return { n: 0, tStat: null, cohensDz: null, wilcoxonWPlus: null, wilcoxonWMinus: null };
    }
    const diffs = pairedRows.map((r) => r.rawGainPct);
    const n = diffs.length;
    const m = meanOf(diffs);
    const s = sdOf(diffs);
    const tStat = n >= 2 && s > 0 ? Number((m / (s / Math.sqrt(n))).toFixed(3)) : null;
    const cohensDz = n >= 2 && s > 0 ? Number((m / s).toFixed(3)) : null;

    // Non-zero signed ranks for Wilcoxon signed-rank summary
    const nonZero = diffs.filter((d) => d !== 0).map((d) => ({ sign: d > 0 ? 1 : -1, abs: Math.abs(d) }))
        .sort((a, b) => a.abs - b.abs);
    let wPlus = 0;
    let wMinus = 0;
    let i = 0;
    while (i < nonZero.length) {
        let j = i;
        while (j + 1 < nonZero.length && nonZero[j + 1].abs === nonZero[i].abs) j += 1;
        const avgRank = (i + 1 + j + 1) / 2;
        for (let k = i; k <= j; k += 1) {
            if (nonZero[k].sign > 0) wPlus += avgRank;
            else wMinus += avgRank;
        }
        i = j + 1;
    }

    return {
        n,
        tStat,
        cohensDz,
        wilcoxonWPlus: nonZero.length ? Number(wPlus.toFixed(1)) : null,
        wilcoxonWMinus: nonZero.length ? Number(wMinus.toFixed(1)) : null
    };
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
        sdPct: Number((sdOf(pcts) ?? 0).toFixed(1)),
        medianPct: Number(medianPct.toFixed(1)),
        minPct: Number(Math.min(...pcts).toFixed(1)),
        maxPct: Number(Math.max(...pcts).toFixed(1)),
        meanRaw: Number(meanOf(raws).toFixed(2)),
        sdRaw: Number((sdOf(raws) ?? 0).toFixed(2)),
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

    const snapshots = readJsonStorage(LOCAL_PROFILES_SNAPSHOT_KEY, {});
    if (snapshots && typeof snapshots === "object") {
        Object.values(snapshots).forEach(absorb);
    }

    const currentSaved = readJsonStorage(CURRENT_PROGRESS_STORAGE_KEY, null);
    if (currentSaved?.id) absorb(currentSaved);
    if (currentUser?.id) absorb(currentUser);

    return Array.from(byId.values());
}

export async function fetchAdminCohortAnalytics({ currentUser = null, filters = {} } = {}) {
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
                if (isSupabaseMissingResourceError(attemptsRes.error)) {
                    warning = "Showing local assessment records; run supabase/migrations/20261207_assessments_and_admin_analytics.sql in Supabase SQL Editor.";
                } else {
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

    const settings = await getAssessmentSettings();
    const analytics = computeCohortAnalytics({ profiles, attempts, filters, settings });
    return {
        ...analytics,
        sourceMode,
        settings,
        warning
    };
}

export function computeCohortAnalytics({ profiles = [], attempts = [], filters = {}, settings = DEFAULT_ASSESSMENT_SETTINGS } = {}) {
    const normalizedAttempts = (Array.isArray(attempts) ? attempts : []).map(normalizeAttemptRecord).filter(Boolean);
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

        const stagesCleared = getCompletedCoreStageCount(profile);
        const practiceDrills = Math.max(0, Number(profile.practice_sessions_completed) || 0);
        const srsRecords = profile.srs_records && typeof profile.srs_records === "object" ? profile.srs_records : {};
        const srsReviews = Object.values(srsRecords).reduce(
            (sum, rec) => sum + Math.max(0, Number(rec?.successCount) || 0) + Math.max(0, Number(rec?.mistakeCount) || 0),
            0
        );
        const totalXp = Math.max(0, Number(profile.xp) || 0);
        const levelInfo = getLevelProgress(totalXp);
        const perf = profile.performance_stats || {};
        const curriculumAnswered = Math.max(0, Number(perf.totalAnswered) || 0);
        const curriculumCorrect = Math.min(curriculumAnswered, Math.max(0, Number(perf.totalCorrect) || 0));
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
            stagesCleared,
            practiceDrills,
            srsReviews,
            srsRecords,
            totalXp,
            levelNumber: levelInfo.level,
            streak: Math.max(0, Number(profile.streak) || 0),
            curriculumAnswered,
            curriculumCorrect,
            curriculumAccuracyPct,
            completedLessons: Array.isArray(profile.completed_lessons) ? profile.completed_lessons : [],
            lastActiveDate: profile.last_active_date || null,
            updatedAt: profile.updated_at || post?.completed_at || pre?.completed_at || profile.created_at || null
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
    const canonicalPairs = Array.isArray(lasaPairsData?.pairs) ? lasaPairsData.pairs : [];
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
                const okCount = Math.max(0, Number(rec.successCount) || 0);
                const errCount = Math.max(0, Number(rec.mistakeCount) || 0);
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
            zoneId: meta?.zoneNumber || 1,
            zoneName: meta?.zoneName || "Zone 1",
            tallManA: pair.drugA.tallManName,
            tallManB: pair.drugB.tallManName,
            preErrorPct: prePair.errorPct,
            preN: prePair.n,
            curriculumErrorPct,
            curriculumN: srsTotal,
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
    const meanPracticeDrills = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.practiceDrills)).toFixed(1)) : 0;
    const meanSrsReviews = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.srsReviews)).toFixed(1)) : 0;
    const meanStreak = filteredLearners.length ? Number(meanOf(filteredLearners.map((r) => r.streak)).toFixed(1)) : 0;
    const totalCurrAns = filteredLearners.reduce((sum, r) => sum + r.curriculumAnswered, 0);
    const totalCurrRight = filteredLearners.reduce((sum, r) => sum + r.curriculumCorrect, 0);
    const overallCurriculumAccuracyPct = totalCurrAns > 0 ? Number(((totalCurrRight / totalCurrAns) * 100).toFixed(1)) : null;

    const formDistribution = {
        A: filteredLearners.filter((r) => r.assignedForm === "A").length,
        B: filteredLearners.filter((r) => r.assignedForm === "B").length
    };

    return {
        kpis: {
            totalLearners,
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
            kr20ByForm: {
                A: computeKr20ForAttempts(filteredAttempts, "A"),
                B: computeKr20ForAttempts(filteredAttempts, "B"),
                C: computeKr20ForAttempts(filteredAttempts, "C")
            },
            pairedDiagnostics: computePairedDiagnostics(pairedRows),
            engagement: {
                meanXp,
                meanStagesCleared,
                meanPracticeDrills,
                meanSrsReviews,
                meanStreak,
                overallCurriculumAccuracyPct
            }
        },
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
    const str = String(value);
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
        "counterbalanced_form",
        "pre_form",
        "pre_score",
        "pre_max_score",
        "pre_pct",
        "pre_mean_rt_ms",
        "pre_median_rt_ms",
        "pre_focus_loss_count",
        "pre_completed_at",
        "post_form",
        "post_score",
        "post_max_score",
        "post_pct",
        "post_mean_rt_ms",
        "post_median_rt_ms",
        "post_focus_loss_count",
        "post_completed_at",
        "retention_form",
        "retention_score",
        "retention_max_score",
        "retention_pct",
        "retention_mean_rt_ms",
        "retention_completed_at",
        "raw_gain_pct",
        "hake_normalized_gain",
        "rt_shift_ms",
        "stages_completed",
        "practice_sessions",
        "srs_reviews",
        "total_xp",
        "daily_streak",
        "curriculum_accuracy_pct",
        "last_active_date"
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
        r.assignedForm,
        r.pre?.form_id || "",
        r.pre?.score ?? "",
        r.pre?.max_score ?? "",
        r.pre?.percentage ?? "",
        r.pre?.mean_rt_ms ?? "",
        r.pre?.median_rt_ms ?? "",
        r.pre?.focus_loss_count ?? "",
        r.pre?.completed_at || "",
        r.post?.form_id || "",
        r.post?.score ?? "",
        r.post?.max_score ?? "",
        r.post?.percentage ?? "",
        r.post?.mean_rt_ms ?? "",
        r.post?.median_rt_ms ?? "",
        r.post?.focus_loss_count ?? "",
        r.post?.completed_at || "",
        r.retention?.form_id || "",
        r.retention?.score ?? "",
        r.retention?.max_score ?? "",
        r.retention?.percentage ?? "",
        r.retention?.mean_rt_ms ?? "",
        r.retention?.completed_at || "",
        r.rawGainPct ?? "",
        r.hakeGain ?? "",
        r.rtShiftMs ?? "",
        r.stagesCleared,
        r.practiceDrills,
        r.srsReviews,
        r.totalXp,
        r.streak,
        r.curriculumAccuracyPct ?? "",
        r.lastActiveDate || ""
    ]);

    return toCsvString(headers, rows);
}

export function buildItemLevelResponseLogCsv(analytics) {
    const headers = [
        "user_id",
        "full_name",
        "class_code",
        "assigned_form",
        "assessment_wave",
        "form_id",
        "item_order",
        "item_id",
        "pair_id",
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
        "completed_at"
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
                att.wave,
                att.form_id,
                idx + 1,
                item.item_id || "",
                item.pair_id || "",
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
                att.completed_at || ""
            ]);
        });
    });

    return toCsvString(headers, rows);
}

export function buildFullRawDatasetJson(analytics) {
    return JSON.stringify(
        {
            exportedAt: new Date().toISOString(),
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
