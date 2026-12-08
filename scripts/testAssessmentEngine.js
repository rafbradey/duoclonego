import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { ASSESSMENT_FORMS, HELD_OUT_TRANSFER_PAIRS, validateAssessmentForms } from "../src/data/assessmentForms.js";

const storage = new Map();
globalThis.window = new EventTarget();
window.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
globalThis.localStorage = window.localStorage;
const service = await import("../src/services/assessmentService.js");
const sample = await import("../src/utils/localSampleCohort.js");
const users = await import("../src/services/userService.js");

assert.deepEqual(validateAssessmentForms().errors, []);
for (const form of Object.values(ASSESSMENT_FORMS)) for (const item of form.filter((i) => ["partner_match", "audio_hvpt"].includes(i.modality))) {
    assert.equal(new Set(item.choices.map((c) => c.toLowerCase())).size, 4, "Partner/audio choices must name distinct medications");
}
// Audit the shipped gameplay and Field Guide data, including embedded question text.
async function readGameplay(dir) {
    let result = "";
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) result += await readGameplay(path);
        else if (/\.(js|json)$/.test(entry.name) && entry.name !== "assessmentForms.js") result += await readFile(path, "utf8");
    }
    return result;
}
const gameplay = (await readGameplay("src/data")).toLowerCase();
for (const pair of [...HELD_OUT_TRANSFER_PAIRS.A, ...HELD_OUT_TRANSFER_PAIRS.B]) {
    for (const drug of [pair.drugA, pair.drugB]) assert.ok(!gameplay.includes(drug.genericName), `${drug.genericName} leaked into shipped gameplay data`);
}

assert.equal(service.normalizeAssessmentSettings({}).postTestStageThreshold, 12);
assert.equal(service.normalizeAssessmentSettings({ pre_test_gate_mode: "required" }).requirePretestBeforeStage1, true);
assert.equal(service.normalizeAssessmentSettings({ pre_test_gate_mode: "hard_gate" }).preTestGateMode, "required");
assert.equal(service.computeHakeGain(50, 75), 0.5);
assert.equal(service.computeHakeGain(100, 100), null);
assert.equal(service.getHeldOutExposureWarning(), "");
storage.set("lasa_quest_cms_overrides_v1", JSON.stringify({ customPairs: { example: { drugA: "quinidine" } } }));
assert.match(service.getHeldOutExposureWarning(), /reserved assessment names/);
storage.delete("lasa_quest_cms_overrides_v1");
assert.deepEqual(["one", "two", "three", "four"].map((id) => service.resolveUserCounterbalance({ id }).preForm), ["A", "B", "A", "B"]);
assert.deepEqual(service.resolveUserCounterbalance({id:"inconsistent-profile",assigned_form:"B",pre_form:"A",post_form:"A"}), {assignedForm:"B",preForm:"B",postForm:"A",retentionForm:"B"});

const cohort = sample.generateLocalSampleCohort(42);
assert.equal(cohort.profiles.length, 20);
assert.equal(cohort.attempts.length, 46);
assert.equal(cohort.attempts.filter((a) => a.wave === "post").length, 16);
assert.equal(cohort.attempts.filter((a) => a.wave === "retention").length, 10);
for (const a of cohort.attempts) {
    assert.equal(a.item_responses.length, 12);
    assert.equal(a.item_responses.filter((r) => r.subscale === "trained").length, 8);
    assert.ok(a.item_responses.every((r) => r.difficulty_tier && r.response_time_ms > 0));
    assert.equal(a.score, a.item_responses.filter((r) => r.is_correct).length);
    assert.equal(a.trained_pct, a.item_responses.filter((r) => r.subscale === "trained" && r.is_correct).length / 8 * 100);
}
storage.set(sample.LOCAL_SAMPLE_STORAGE_KEY, JSON.stringify({ ...cohort, version: 1 }));
assert.equal(sample.loadLocalSampleCohort(), null);
assert.equal(storage.has(sample.LOCAL_SAMPLE_STORAGE_KEY), false);
sample.seedLocalSampleCohort({ seed: 42 });
assert.equal(sample.loadLocalSampleCohort().version, 3);
storage.set("unrelated-real-record", "keep");
sample.purgeLocalSampleCohort();
assert.equal(sample.loadLocalSampleCohort(), null);
assert.equal(storage.get("unrelated-real-record"), "keep");

const analytics = service.computeCohortAnalytics(cohort);
assert.equal(analytics.kpis.pairedCount, 16);
assert.equal(analytics.kpis.completeThreeWaveCount, 10);
assert.equal(analytics.kpis.inProgressCount, 4);
assert.equal(analytics.pairMatrix.length, 58);
assert.ok(analytics.pairMatrix.some((p) => p.zoneId === null && p.preN > 0));
const pairedCsv = service.buildPairedLearnerSummaryCsv(analytics);
const itemCsv = service.buildItemLevelResponseLogCsv(analytics);
assert.equal(pairedCsv.split("\r\n").length, 21);
assert.equal(itemCsv.split("\r\n").length, 553);
assert.match(itemCsv, /subscale,difficulty_tier/);
assert.equal(JSON.parse(service.buildFullRawDatasetJson(analytics)).attempts.length, 46);

await users.getCurrentUser();
users.activateDemoAccount({ id: "assessment-regression", role: "student" });
const user = await users.getCurrentUser();
const before = structuredClone(user);
const cb = service.resolveUserCounterbalance(user);
const form = ASSESSMENT_FORMS[cb.preForm];
const responses = form.map((item) => ({ ...item, selected_answer: item.correct_answer, is_correct: false, response_time_ms: 1500, audio_replays_count: 0, tab_blur_count: 0 }));
await assert.rejects(service.submitAssessmentAttempt({ user, wave: "pre", formId: cb.preForm, itemResponses: responses.slice(1) }), /12-item/);
const result = await service.submitAssessmentAttempt({ user, wave: "pre", formId: cb.preForm, itemResponses: responses });
assert.equal(result.attempt.score, 12, "Scoring must use the key rather than caller correctness flags");
assert.equal(result.attempt.trained_pct, 100);
assert.equal(result.attempt.transfer_pct, 100);
assert.equal(result.attempt.mean_rt_ms, 1500);
const after = await users.getCurrentUser();
for (const key of ["hearts", "xp", "diamonds", "srs_records", "completed_lessons", "mistakes_queue"]) assert.deepEqual(after[key], before[key], key);
assert.equal(service.getAssessmentWaveStates(user, [result.attempt]).post.status, "locked");
const progressed = { ...user, completed_lessons: Array.from({ length: 12 }, (_, i) => `level_${String(i + 1).padStart(3, "0")}`) };
assert.equal(service.getAssessmentWaveStates(progressed, [result.attempt]).post.status, "ready");
assert.equal(service.getAssessmentWaveStates(progressed, []).post.status, "locked");
const post = { ...result.attempt, wave: "post", completed_at: new Date().toISOString() };
assert.equal(service.getAssessmentWaveStates(progressed, [result.attempt, post]).retention.status, "locked");
assert.equal(service.getAssessmentWaveStates(progressed, [result.attempt, post], { retentionDelayDays: 0 }).retention.status, "locked");
const originalNow = Date.now;
const postTime = Date.parse(post.completed_at);
try {
    Date.now = () => postTime + 48 * 60 * 60 * 1000 - 1;
    assert.equal(service.getAssessmentWaveStates(progressed, [result.attempt, post]).retention.status, "locked");
    Date.now = () => postTime + 48 * 60 * 60 * 1000;
    const state = service.getAssessmentWaveStates(progressed, [result.attempt, post]);
    assert.equal(state.retention.status, "ready");
    assert.equal(state.retention.formId, cb.preForm);
} finally { Date.now = originalNow; }
for (const form of Object.values(ASSESSMENT_FORMS)) {
    const trained = form.filter((r) => r.subscale === "trained");
    assert.equal(trained.filter((r) => r.zone_id === 1).length, 4);
    assert.equal(trained.filter((r) => r.zone_id === 2).length, 4);
}
assert.deepEqual(Object.keys(ASSESSMENT_FORMS), ["A", "B"]);
for (const delay of [0, 7, 3, 48, Infinity]) assert.equal(service.normalizeAssessmentSettings({retentionDelayDays: delay}).retentionDelayDays, 2);
for (const ret of cohort.attempts.filter((a) => a.wave === "retention")) {
    const post = cohort.attempts.find((a) => a.user_id === ret.user_id && a.wave === "post");
    assert.equal(Date.parse(ret.completed_at) - Date.parse(post.completed_at), 48 * 60 * 60 * 1000);
    assert.equal(ret.form_id, ret.assigned_form);
}
const mixed = service.computeAttemptSubscaleStats([...responses.slice(0, 8), { isWarmup:true, is_correct:true, subscale:"trained" }]);
assert.ok(mixed.trainedPct === null || mixed.trainedPct <= 100);
for (const fixture of [service.computeCohortAnalytics(), service.computeCohortAnalytics({profiles:cohort.profiles.slice(0,1),attempts:[{...cohort.attempts[0],percentage:100,mean_rt_ms:Infinity,focus_loss_count:Infinity}]})]) {
    for (const exported of [service.buildPairedLearnerSummaryCsv(fixture),service.buildItemLevelResponseLogCsv(fixture),service.buildFullRawDatasetJson(fixture)]) assert.doesNotMatch(exported, /NaN|Infinity|undefined/);
}
const ceiling = service.computeCohortAnalytics({profiles:[cohort.profiles[0]],attempts:[{...cohort.attempts[0],percentage:100}, {...cohort.attempts[1],percentage:100}]});
assert.equal(ceiling.kpis.cohortHakeG, null);
assert.equal(ceiling.kpis.preStats.sdPct, null);
storage.set("lasa_assessment_attempts_v1", JSON.stringify([{id:"historical-real", user_id:"real", wave:"pre", score:25, max_score:25}]));
storage.set("lasa_assessment_settings_v1", JSON.stringify({retentionDelayDays:7,timedModeEnabled:true,retentionFormMode:"C",postTestMilestoneStages:12}));
service.migrateAssessmentStorage();
assert.equal(storage.has("lasa_assessment_attempts_v1"), false);
assert.equal(storage.has("lasa_assessment_settings_v1"), false);
assert.ok(JSON.parse(storage.get("lasa_assessment_attempts_v3")).some((a) => a.id === "historical-real"));
assert.deepEqual(JSON.parse(storage.get("lasa_assessment_settings_v3")), service.normalizeAssessmentSettings({postTestStageThreshold:12}));
for (const key of ["lasa_local_sample_cohort_v1","lasa_local_sample_include_v1","lasa_local_sample_cohort_v2","lasa_local_sample_include_v2"]) storage.set(key,"stale");
sample.purgeLocalSampleCohort();
assert.equal([...storage.keys()].some((k) => k.startsWith("lasa_local_sample_")), false);
const sql = await readFile("supabase/migrations/20261207_assessments_and_admin_analytics.sql", "utf8");
assert.match(sql, /CHECK \(retention_delay_days = 2\)/);
assert.doesNotMatch(sql, /CREATE TABLE IF NOT EXISTS public\.assessment_settings/);
assert.match(sql, /user_id, wave, protocol_version/);
console.log("PASS 12-item forms/distractors, Zones 1–2 coverage, fixed 48-hour boundary, exact 8/4/12 scoring, finite empty/ceiling exports, historical migration, 20/16/10 samples and purge isolation");
