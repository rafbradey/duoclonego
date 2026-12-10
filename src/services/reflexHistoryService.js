import { supabase, isSupabaseConfigured } from "./supabaseClient.js";

const LOCAL_RUNS_PREFIX = "lasa_rapid_reflex_runs_";
const LEGACY_BEST_PREFIX = "lasa_rapid_reflex_best_";
const MAX_LOCAL_RUNS = 25;

function isUuid(val) {
    return typeof val === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
}

function isMissingSchemaError(err) {
    const code = String(err?.code || "").toUpperCase();
    const msg = String(err?.message || "");
    return (
        code === "42P01" ||
        code === "42703" ||
        code === "PGRST205" ||
        code === "PGRST204" ||
        code === "PGRST202" ||
        /rapid_reflex_runs|schema cache|does not exist/i.test(msg)
    );
}

function getLocalRunsKey(userId) {
    return `${LOCAL_RUNS_PREFIX}${userId || "guest"}`;
}

function getLegacyBestKey(userId) {
    return `${LEGACY_BEST_PREFIX}${userId || "guest"}`;
}

function normalizeMissedPairs(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const lasaId = String(item.lasaId || item.lasa_id || "").trim();
        const targetName = String(item.targetName || item.target_name || "").trim();
        const peerName = String(item.peerName || item.peer_name || "").trim();
        if (!targetName) continue;
        const key = `${lasaId || targetName.toLowerCase()}:${peerName.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
            lasaId: lasaId || targetName.toLowerCase(),
            targetName,
            peerName,
            kind: String(item.kind || "segment")
        });
        if (out.length >= 12) break;
    }
    return out;
}

function normalizeRunRow(raw) {
    if (!raw || typeof raw !== "object") return null;
    const durationSeconds = [30, 60, 90].includes(Number(raw.duration_seconds ?? raw.durationSeconds))
        ? Number(raw.duration_seconds ?? raw.durationSeconds)
        : 60;
    const totalAnswered = Math.max(0, Math.floor(Number(raw.total_answered ?? raw.totalAnswered) || 0));
    const totalCorrect = Math.min(totalAnswered, Math.max(0, Math.floor(Number(raw.total_correct ?? raw.totalCorrect) || 0)));
    const accuracy = Number.isFinite(Number(raw.accuracy))
        ? Math.min(100, Math.max(0, Math.round(Number(raw.accuracy))))
        : (totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0);
    const avgMsRaw = raw.avg_response_ms ?? raw.avgResponseMs;
    const avgResponseMs = avgMsRaw != null && Number.isFinite(Number(avgMsRaw)) && Number(avgMsRaw) > 0
        ? Math.round(Number(avgMsRaw))
        : null;

    return {
        id: String(raw.id || `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
        durationSeconds,
        score: Math.max(0, Math.floor(Number(raw.score) || 0)),
        totalAnswered,
        totalCorrect,
        accuracy,
        bestCombo: Math.min(4, Math.max(1, Math.floor(Number(raw.best_combo ?? raw.bestCombo) || 1))),
        avgResponseMs,
        scopeLabel: String(raw.scope_label ?? raw.scopeLabel ?? "All Unlocked Pairs"),
        challengeTypes: Array.isArray(raw.challenge_types ?? raw.challengeTypes)
            ? (raw.challenge_types ?? raw.challengeTypes).map(String)
            : [],
        missedPairs: normalizeMissedPairs(raw.missed_pairs ?? raw.missedPairs),
        createdAt: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString())
    };
}

export function readLocalReflexRuns(userId) {
    if (typeof window === "undefined") return [];
    try {
        const raw = localStorage.getItem(getLocalRunsKey(userId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.map(normalizeRunRow).filter(Boolean) : [];
    } catch {
        return [];
    }
}

function writeLocalReflexRuns(userId, runs) {
    if (typeof window === "undefined") return;
    try {
        const clean = (Array.isArray(runs) ? runs : [])
            .map(normalizeRunRow)
            .filter(Boolean)
            .slice(0, MAX_LOCAL_RUNS);
        localStorage.setItem(getLocalRunsKey(userId), JSON.stringify(clean));
        const overallBest = clean.reduce((max, r) => Math.max(max, r.score), 0);
        const existingLegacy = Math.max(0, Number(localStorage.getItem(getLegacyBestKey(userId)) || 0) || 0);
        if (overallBest > existingLegacy) {
            localStorage.setItem(getLegacyBestKey(userId), String(overallBest));
        }
    } catch {
        // ignore storage quota
    }
}

export function readLegacyReflexBest(userId) {
    if (typeof window === "undefined") return 0;
    try {
        return Math.max(0, Number(localStorage.getItem(getLegacyBestKey(userId)) || 0) || 0);
    } catch {
        return 0;
    }
}

/**
 * Loads personal Rapid Reflex run history from Supabase (when authenticated & migrated),
 * falling back cleanly to localStorage so offline / pre-migration environments never break.
 */
export async function fetchReflexHistory(userId, { limit = 15 } = {}) {
    const localRuns = readLocalReflexRuns(userId);
    if (!isSupabaseConfigured || !supabase || !isUuid(userId)) {
        return { runs: localRuns.slice(0, limit), source: "local" };
    }

    try {
        const { data, error } = await supabase
            .from("rapid_reflex_runs")
            .select("id, duration_seconds, score, total_answered, total_correct, accuracy, best_combo, avg_response_ms, scope_label, challenge_types, missed_pairs, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(limit);

        if (error) {
            if (!isMissingSchemaError(error)) {
                console.warn("Could not load rapid_reflex_runs from Supabase:", error.message);
            }
            return { runs: localRuns.slice(0, limit), source: "local" };
        }

        const remoteRuns = (data || []).map(normalizeRunRow).filter(Boolean);
        if (remoteRuns.length > 0) {
            writeLocalReflexRuns(userId, remoteRuns);
            return { runs: remoteRuns, source: "supabase" };
        }
        return { runs: localRuns.slice(0, limit), source: "supabase" };
    } catch (err) {
        if (!isMissingSchemaError(err)) {
            console.warn("Rapid reflex history fetch fell back to local cache:", err?.message || err);
        }
        return { runs: localRuns.slice(0, limit), source: "local" };
    }
}

/**
 * Persists a completed Rapid Reflex run to Supabase `rapid_reflex_runs` (with safe local fallback).
 */
export async function saveReflexRun(userId, runPayload) {
    const normalized = normalizeRunRow(runPayload);
    if (!normalized) return { savedRun: null, persistedToDb: false };

    const existingLocal = readLocalReflexRuns(userId);
    writeLocalReflexRuns(userId, [normalized, ...existingLocal]);

    if (!isSupabaseConfigured || !supabase || !isUuid(userId)) {
        return { savedRun: normalized, persistedToDb: false };
    }

    try {
        const { data, error } = await supabase
            .from("rapid_reflex_runs")
            .insert({
                user_id: userId,
                duration_seconds: normalized.durationSeconds,
                score: normalized.score,
                total_answered: normalized.totalAnswered,
                total_correct: normalized.totalCorrect,
                accuracy: normalized.accuracy,
                best_combo: normalized.bestCombo,
                avg_response_ms: normalized.avgResponseMs,
                scope_label: normalized.scopeLabel,
                challenge_types: normalized.challengeTypes,
                missed_pairs: normalized.missedPairs
            })
            .select("id, duration_seconds, score, total_answered, total_correct, accuracy, best_combo, avg_response_ms, scope_label, challenge_types, missed_pairs, created_at")
            .single();

        if (error) {
            if (!isMissingSchemaError(error)) {
                console.warn("Could not persist rapid_reflex_runs row:", error.message);
            }
            return { savedRun: normalized, persistedToDb: false };
        }

        const dbRun = normalizeRunRow(data) || normalized;
        writeLocalReflexRuns(userId, [dbRun, ...existingLocal.filter((r) => r.id !== normalized.id)]);
        return { savedRun: dbRun, persistedToDb: true };
    } catch (err) {
        if (!isMissingSchemaError(err)) {
            console.warn("Rapid reflex DB save fell back to local storage:", err?.message || err);
        }
        return { savedRun: normalized, persistedToDb: false };
    }
}

/**
 * Pure summary helper computing personal best for a duration, overall best, last run,
 * and average speed (seconds per answer).
 */
export function summarizeReflexHistory(runs = [], durationSeconds = 60, legacyBest = 0) {
    const list = Array.isArray(runs) ? runs : [];
    const sameDuration = list.filter((r) => r.durationSeconds === durationSeconds);
    const durationBest = sameDuration.reduce((max, r) => Math.max(max, r.score), 0);
    const overallBest = Math.max(
        Number(legacyBest) || 0,
        list.reduce((max, r) => Math.max(max, r.score), 0)
    );
    const effectiveBestForDuration = durationSeconds === 60
        ? Math.max(durationBest, Number(legacyBest) || 0)
        : durationBest;

    const lastRun = list[0] || null;
    const withSpeed = list.filter((r) => Number.isFinite(r.avgResponseMs) && r.avgResponseMs > 0);
    const avgResponseMs = withSpeed.length > 0
        ? Math.round(withSpeed.reduce((sum, r) => sum + r.avgResponseMs, 0) / withSpeed.length)
        : null;

    return {
        totalRuns: list.length,
        durationBest: effectiveBestForDuration,
        overallBest,
        lastRun,
        avgResponseMs,
        avgResponseLabel: avgResponseMs ? `${(avgResponseMs / 1000).toFixed(1)}s / Q` : "—"
    };
}
