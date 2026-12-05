import seedData from "../data/lasaData.json" with { type: "json" };
import seedPairs from "../data/lasaPairs.json" with { type: "json" };
import unit1 from "../data/levels/section-1/unit-1.json" with { type: "json" };
import unit2 from "../data/levels/section-1/unit-2.json" with { type: "json" };
import unit3 from "../data/levels/section-1/unit-3.json" with { type: "json" };
import unit4 from "../data/levels/section-2/unit-1.json" with { type: "json" };
const allUnits = [unit1, unit2, unit3, unit4];
export const DEFAULT_CLINICAL_SAFETY_TIP = "Compare the full medication names carefully before dispensing.";

const KEY = "lasa_quest_cms_overrides_v1";
const empty = () => ({ version: 1, updatedAt: null, customPairs: {}, archivedPairIds: [], customQuestions: {}, customNpcCases: {} });
let memory = empty();
const storage = () => typeof window !== "undefined" ? window.localStorage : null;
const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value) => typeof value === "string" ? value.trim() : "";
const seedIds = new Set(seedData.entries.map(p => p.id));
export function validateLasaPairDraft(draft = {}) {
    const errors = {}, warnings = [];
    if (!object(draft)) return { valid: false, errors: { draft: "Enter a LASA pair object." }, warnings };
    for (const key of ["classA", "classB", "sourceCitation"]) if (draft[key] !== undefined && typeof draft[key] !== "string") errors[key] = "Enter text for this field.";
    for (const side of ["A", "B"]) {
        const name = text(draft[`drug${side}`]), tall = text(draft[`tallMan${side}`]);
        if (!name) errors[`drug${side}`] = `Enter a medication name for Drug ${side}.`;
        if (draft[`tallMan${side}`] !== undefined && typeof draft[`tallMan${side}`] !== "string") errors[`tallMan${side}`] = "Enter text for this field.";
        else if (tall && tall.toLowerCase() !== name.toLowerCase()) errors[`tallMan${side}`] = "Tall Man spelling must match the standard name (only capitalization may differ).";
        if (tall && !/[A-Z]/.test(tall)) warnings.push(`Drug ${side}: distinguishing capitals can help readers compare names.`);
        if (tall && tall === tall.toUpperCase()) warnings.push(`Drug ${side}: prefer distinguishing letters over all capitals.`);
    }
    if (text(draft.drugA) && text(draft.drugA).toLowerCase() === text(draft.drugB).toLowerCase()) errors.drugB = "Choose two distinct medication names.";
    if (draft.tallManA && draft.tallManA === draft.tallManB) warnings.push("The Tall Man forms are identical.");
    if (draft.riskSummary !== undefined && typeof draft.riskSummary !== "string") errors.riskSummary = "Enter text for the optional safety tip.";
    if (!Number.isInteger(draft.level) || draft.level < 1 || draft.level > 5) errors.level = "Choose curriculum level 1–5.";
    if (!["lookalike_only", "soundalike_lookalike"].includes(draft.confusionType)) errors.confusionType = "Choose a supported confusion mechanism.";
    if (typeof draft.highAlert !== "boolean") errors.highAlert = "High-alert status must be a boolean.";
    return { valid: !Object.keys(errors).length, errors, warnings };
}
function validateOverrides(value) {
    if (object(value)) value = { customQuestions: {}, customNpcCases: {}, ...value };
    if (!object(value) || value.version !== 1 || !object(value.customPairs) || !Array.isArray(value.archivedPairIds) || !value.archivedPairIds.every(id => typeof id === "string")) throw Error("Invalid curriculum overlay schema.");
    for (const [id, draft] of Object.entries(value.customPairs)) {
        if (!/^lasa_[a-z0-9_]+$/i.test(id) || draft?.id !== id || !validateLasaPairDraft(draft).valid) throw Error(`Invalid LASA pair: ${id}`);
    }
    for (const key of ["customQuestions", "customNpcCases"]) if (!object(value[key])) throw Error(`Invalid ${key} object.`);
    for (const [id,q] of Object.entries(value.customQuestions)) { const seed = stageSeed(q.levelId,id); const unchangedSeed = seed && ["type","prompt","choices","correctAnswer","tallManName","pairs","explanation","feedbackFact"].every(key => JSON.stringify(seed[key]) === JSON.stringify(q[key])); if (q.id !== id || (!unchangedSeed && !validateStageQuestionDraft(q,seed).valid)) throw Error("Invalid stage question backup."); }
    for (const [id,npc] of Object.entries(value.customNpcCases)) {
        if (!NPC_CASES[id] || npc.id !== id || (npc.introDialogue !== undefined && !validateNpcDialogueDraft(npc).valid)) throw Error("Invalid checkpoint dialogue backup.");
        if (npc.questions !== undefined && !object(npc.questions)) throw Error("Invalid clinical case backup.");
        for (const [qid,q] of Object.entries(npc.questions || {})) if (q.id !== qid || !validateNpcCaseQuestionDraft(q,NPC_CASES[id]).valid) throw Error("Invalid clinical case backup.");
    }
    for (const level of coreLevels().filter(l => Object.values(value.customQuestions).some(q => q.levelId === l.id))) {
        const seeds = seedQuestions(level), all = [...seeds.map(q => ({ ...q,...value.customQuestions[q.id] })), ...Object.values(value.customQuestions).filter(q => q.levelId === level.id && !seeds.some(s => s.id === q.id))];
        const active = all.filter(q => !q.archived);
        if (active.length < 3 || activitiesOf(level).some(a => !active.some(q => q.activityId === a.id))) throw Error("Keep at least three active questions and one per practice group.");
    }
    for (const [id,npc] of Object.entries(value.customNpcCases)) {
        const active = [...NPC_CASES[id].questions.map(q => ({...q,...npc.questions?.[q.id]})), ...Object.values(npc.questions || {}).filter(q => !NPC_CASES[id].questions.some(s => s.id === q.id))].filter(q => !q.archived);
        if (!active.length) throw Error("Keep at least one active clinical case.");
    }
    return value;
}
export function loadCmsOverrides() {
    try { const target = storage(); const raw = target?.getItem(KEY); return raw ? validateOverrides(JSON.parse(raw)) : target ? empty() : structuredClone(memory); }
    catch { return empty(); }
}
function notify(overrides) {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("duoclongo:cms-updated", { detail: overrides }));
}
export function saveCmsOverrides(overrides) {
    const next = structuredClone(validateOverrides({ ...overrides, updatedAt: new Date().toISOString() }));
    storage()?.setItem(KEY, JSON.stringify(next));
    memory = next;
    notify(next);
    return next;
}
export function upsertCustomLasaPair(draft) {
    const check = validateLasaPairDraft(draft);
    if (!check.valid) return { ok: false, errors: check.errors };
    const overrides = loadCmsOverrides();
    let id = draft.id;
    if (!id) { id = `lasa_custom_${Date.now().toString(36)}`; while (overrides.customPairs[id]) id += "_new"; }
    const next = { id, level: draft.level, highAlert: draft.highAlert, confusionType: draft.confusionType };
    for (const key of ["drugA", "drugB", "tallManA", "tallManB", "classA", "classB", "riskSummary", "sourceCitation"]) next[key] = text(draft[key]);
    next.tallManA ||= next.drugA;
    next.tallManB ||= next.drugB;
    next.sourceCitation ||= "Clinical Admin Authoring Override (ISMP/FDA Aligned)";
    overrides.customPairs[id] = next;
    saveCmsOverrides(overrides);
    return { ok: true, id };
}
export function archiveLasaPair(id) { const o = loadCmsOverrides(); o.archivedPairIds = [...new Set([...o.archivedPairIds, id])]; return saveCmsOverrides(o); }
export function restoreLasaPair(id) { const o = loadCmsOverrides(); o.archivedPairIds = o.archivedPairIds.filter(key => key !== id); return saveCmsOverrides(o); }
export function revertSeedPair(id) { const o = loadCmsOverrides(); delete o.customPairs[id]; o.archivedPairIds = o.archivedPairIds.filter(key => key !== id); return saveCmsOverrides(o); }
export function deleteCustomLasaPair(id) { if (seedIds.has(id)) throw Error("Seed pairs can only be reverted or archived."); return revertSeedPair(id); }
export function resetCmsOverrides() { storage()?.removeItem(KEY); memory = empty(); notify(memory); }
function status(id, overrides) { return overrides.archivedPairIds.includes(id) ? "archived" : overrides.customPairs[id] ? seedIds.has(id) ? "edited" : "custom" : "seed"; }
let entryCacheKey = "", entryCache = [];
export function getEffectiveLasaDataEntries({ includeArchived = false } = {}) {
    const o = loadCmsOverrides();
    const cacheKey = JSON.stringify(o) + includeArchived;
    if (cacheKey === entryCacheKey) return entryCache;
    const entries = new Map(seedData.entries.map(p => [p.id, { ...p }]));
    for (const d of Object.values(o.customPairs)) entries.set(d.id, { ...entries.get(d.id), id: d.id, drugName: d.drugA, confusedDrugName: d.drugB, tallManName: d.tallManA || d.drugA, confusedTallManName: d.tallManB || d.drugB, level: d.level, highAlert: d.highAlert, confusionType: d.confusionType, riskSummary: d.riskSummary || "", distinguishingFeature: d.riskSummary || DEFAULT_CLINICAL_SAFETY_TIP, source: "Clinical Admin Authoring Override", sourceCitation: d.sourceCitation, sourceUrl: entries.get(d.id)?.sourceUrl || "" });
    entryCache = [...entries.values()].map(p => ({ ...p, _cmsStatus: status(p.id, o) })).filter(p => includeArchived || p._cmsStatus !== "archived");
    entryCacheKey = cacheKey;
    return entryCache;
}
function distractors(name) {
    const lower = name.toLowerCase();
    return [...new Set([lower, name.toUpperCase(), lower[0]?.toUpperCase() + lower.slice(1), lower.slice(0, -1) + lower.slice(-1).toUpperCase()])].filter(n => n && n !== name);
}
export function getEffectiveLasaPairRecords(options = {}) {
    const o = loadCmsOverrides();
    return getEffectiveLasaDataEntries(options).map(entry => {
        const base = seedPairs.pairs.find(p => p.id === entry.id);
        const authored = o.customPairs[entry.id];
        const d = authored ? { ...authored, tallManA: authored.tallManA || authored.drugA, tallManB: authored.tallManB || authored.drugB } : null;
        if (!d) return { ...base, level: entry.level, _cmsStatus: entry._cmsStatus };
        const drug = (side) => ({ ...base?.[`drug${side}`], tallManName: d[`tallMan${side}`] || d[`drug${side}`], displayName: d[`tallMan${side}`] || d[`drug${side}`], genericName: d[`drug${side}`], isBrand: base?.[`drug${side}`]?.isBrand || false, ...(base?.[`drug${side}`]?.isBrand ? { brandName: d[`tallMan${side}`] || d[`drug${side}`] } : {}), classOrIndication: d[`class${side}`] || "" });
        return { ...base, id: d.id, level: d.level, drugA: drug("A"), drugB: drug("B"), category: d.classA || d.classB || "Admin-authored LASA", confusionType: d.confusionType, verifiedSoundAlike: d.confusionType === "soundalike_lookalike", highAlert: d.highAlert, riskSummary: d.riskSummary, distinguishingFeature: d.riskSummary || DEFAULT_CLINICAL_SAFETY_TIP, source: entry.source, sourceCitation: entry.sourceCitation, sourceUrl: entry.sourceUrl, tallManDistractorsA: base?.drugA.tallManName === d.tallManA ? base.tallManDistractorsA : distractors(d.tallManA), tallManDistractorsB: base?.drugB.tallManName === d.tallManB ? base.tallManDistractorsB : distractors(d.tallManB), distractors: (base?.distractors || seedPairs.pairs.slice(0, 6).map(p => p.drugA.tallManName)).filter(n => n !== d.tallManA && n !== d.tallManB), _cmsStatus: entry._cmsStatus };
    });
}
export function isHighAlertPair(p) {
    if (p._cmsStatus !== "seed" && typeof p.highAlert === "boolean") return p.highAlert;
    return p.highAlert === true || p.level === 2 || p.level === 4 || /oncolog|opioid|anticoagulan|insulin|cytotoxic/i.test(`${p.category || ""} ${p.riskSummary || ""}`);
}
export function exportCurriculumJson() {
    const t = getAdminTelemetrySummary();
    return JSON.stringify({ app: "LASA-Quest", schemaVersion: 1, exportedAt: new Date().toISOString(), summary: { activePairs: t.activePairCount, customOrEdited: t.customEditedCount, archived: t.archivedCount, customQuestions: Object.keys(loadCmsOverrides().customQuestions).length, customNpcCases: Object.keys(loadCmsOverrides().customNpcCases).length }, overrides: loadCmsOverrides() }, null, 2);
}
export function importCurriculumJson(rawText) {
    try {
        const parsed = JSON.parse(rawText);
        if (parsed.app !== "LASA-Quest" || parsed.schemaVersion !== 1) throw Error("Unsupported curriculum backup.");
        const o = validateOverrides(parsed.overrides);
        const normalized = structuredClone(o);
        for (const draft of Object.values(normalized.customPairs)) {
            for (const key of ["drugA", "drugB", "tallManA", "tallManB", "classA", "classB", "riskSummary", "sourceCitation"]) draft[key] = text(draft[key]);
            draft.tallManA ||= draft.drugA;
            draft.tallManB ||= draft.drugB;
            draft.sourceCitation ||= "Clinical Admin Authoring Override (ISMP/FDA Aligned)";
        }
        saveCmsOverrides(normalized);
        return { ok: true, summary: getAdminTelemetrySummary() };
    } catch (error) { return { ok: false, error: error.message }; }
}
export function getAdminTelemetrySummary(user) {
    const entries = getEffectiveLasaDataEntries(), o = loadCmsOverrides();
    const mistakes = user?.mistakes_queue || [];
    const counts = {};
    for (const m of mistakes) { const raw = typeof m === "string" ? m : m.lasaId || m.pairId || m.lasaPairId; const id = raw?.match(/lasa_(?:custom_[a-z0-9_]+|\d{3})/i)?.[0]; if (id) counts[id] = (counts[id] || 0) + 1; }
    for (const [key, record] of Object.entries(user?.srs_records || {})) {
        const id = record.lasaId || key;
        if (record.mistakeCount > 0) counts[id] = Math.max(counts[id] || 0, record.mistakeCount);
    }
    const driverLabels = { visual: "Visual", sound_alike: "Sound-Alike", tall_man: "Tall Man", visual_discrimination: "Visual", auditory_discrimination: "Sound-Alike", tall_man_precision: "Tall Man" };
    const drivers = Object.entries(user?.performance_stats?.byDriver || {}).sort((a,b) => (b[1]?.errors || 0) - (a[1]?.errors || 0));
    return { activePairCount: entries.length, seedPairCount: seedData.entries.length, customEditedCount: Object.keys(o.customPairs).length, archivedCount: o.archivedPairIds.length, highAlertCount: entries.filter(isHighAlertPair).length, soundAlikeCount: getEffectiveLasaPairRecords().filter(p => p.verifiedSoundAlike).length, zoneCount: allUnits.length, stageCount: allUnits.reduce((n,u) => n + u.levels.length, 0), npcCheckpointCount: 12, npcCaseCount: 24, levelDistribution: Array.from({ length: 5 }, (_,i) => ({ level: i + 1, count: entries.filter(p => p.level === i + 1).length })), studentHotspots: { topErrorMode: drivers[0]?.[1]?.errors ? (driverLabels[drivers[0][0]] || drivers[0][0]) : null, totalMistakes: mistakes.length, dueReviews: Object.values(user?.srs_records || {}).filter(r => typeof r.nextReviewDue === "number" && r.nextReviewDue <= Date.now()).length, pairs: Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0,5).map(([id,count]) => ({ id, count, pair: entries.find(p => p.id === id) })).filter(p => p.pair) } };
}
import { NPC_CASES, LEGACY_NPC_ALIASES } from "../data/npcCases.js";

export const getWorkshopCoreUnits = () => structuredClone(allUnits);
const coreLevels = () => allUnits.flatMap(u => u.levels);
const activitiesOf = l => l.lessons?.flatMap(s => s.activities || []) || l.activities || [];
function seedQuestions(level) { return activitiesOf(level).flatMap(a => (a.questions || []).map(q => ({ ...structuredClone(q), activityId: a.id, levelId: level.id }))); }
const stageSeed = (levelId, id) => { const level = coreLevels().find(l => l.id === levelId); return level ? seedQuestions(level).find(q => q.id === id) : null; };
export function decomposeTallManSegments(name = "") {
    if (typeof name !== "string") return { prefix: "", expectedSegment: "", suffix: "" };
    const match = name.match(/^([\s\S]*?)([A-Z]{2,})([\s\S]*)$/) || name.match(/^(.+?)([A-Z])([^A-Z]*)$/);
    return match ? { prefix: match[1], expectedSegment: match[2], suffix: match[3] } : { prefix: "", expectedSegment: name, suffix: "" };
}
function normalizeAuthored(q) {
    const next = structuredClone(q);
    for (const key of ["prompt", "scenario", "explanation", "feedbackFact", "tallManName"]) if (typeof next[key] === "string") next[key] = next[key].trim();
    if (next.feedbackFact !== undefined) next.riskSummary = next.feedbackFact;
    if (next.type === "tall_man") Object.assign(next, decomposeTallManSegments(next.tallManName), { standardName: next.tallManName.toLowerCase(), correctAnswer: next.tallManName });
    return next;
}
export function validateStageQuestionDraft(draft, seedQuestion = null) {
    const errors = {}, warnings = [];
    if (!object(draft)) return { valid: false, errors: { question: "Enter a question." }, warnings };
    if (!coreLevels().some(l => l.id === draft.levelId)) errors.levelId = "Choose a core game stage.";
    if (text(draft.prompt).length < 8) errors.prompt = "Write a question of at least 8 characters.";
    if (text(draft.explanation).length < 10) errors.explanation = "Explain the answer in at least 10 characters.";
    const owner = coreLevels().find(l => seedQuestions(l).some(q => q.id === draft.id));
    if (owner && owner.id !== draft.levelId) errors.levelId = "Keep this question in its original stage.";
    if (draft.activityId && !activitiesOf(coreLevels().find(l => l.id === draft.levelId) || {}).some(a => a.id === draft.activityId)) errors.activityId = "Choose a practice group in this stage.";
    if (seedQuestion && draft.type !== seedQuestion.type) errors.type = "Keep the original question format.";
    if (["multiple_choice", "sound_alike", "dispensing_defense"].includes(draft.type)) {
        const choices = draft.choices;
        if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4 || choices.some(c => !text(c)) || new Set(choices.map(c => text(c).toLowerCase())).size !== choices.length) errors.choices = "Enter 2–4 different answer choices.";
        if (!Array.isArray(choices) || !choices.includes(draft.correctAnswer)) errors.correctAnswer = "Select the correct answer.";
        if ((draft.isTallManChoice || draft.subtype === "tall_man_mcq") && !/[A-Z]/.test(draft.correctAnswer || "")) errors.correctAnswer = "Use Tall Man capitals in the correct answer.";
    } else if (draft.type === "tall_man") {
        if (!text(draft.tallManName) || !/[A-Z]/.test(draft.tallManName) || !decomposeTallManSegments(draft.tallManName).expectedSegment) errors.tallManName = "Enter the medication with distinguishing capitals.";
        if (typeof draft.tallManName === "string" && draft.tallManName && draft.tallManName === draft.tallManName.toUpperCase()) warnings.push("Prefer distinguishing letters over all capitals.");
    } else if (draft.type === "matching") {
        const names = Array.isArray(draft.pairs) && draft.pairs.every(object) ? draft.pairs.flatMap(p => [text(p.left).toLowerCase(), text(p.right).toLowerCase()]) : null;
        if (!names || draft.pairs.length < 3 || draft.pairs.length > 4 || names.some(n => !n) || new Set(names).size !== names.length) errors.pairs = "Enter 3–4 pairs, using each medication only once.";
    } else errors.type = "Choose a supported question format.";
    return { valid: !Object.keys(errors).length, errors, warnings };
}
const statusFor = (seed, edit) => edit?.archived ? "archived" : edit ? seed ? "edited" : "custom" : "seed";
function mergeQuestion(seed, edit) {
    if (!edit) return structuredClone(seed);
    const merged = normalizeAuthored({ ...seed, ...edit });
    for (const key of ["audioDrugId","medicationId","canonicalDrugId","spokenDrug","scaffold","activityRole","isFinalTask","lasaId"]) if (seed?.[key] !== undefined) merged[key] = seed[key];
    return merged;
}
export function getEffectiveStageQuestions(levelId, { includeArchived = false } = {}) {
    const level = coreLevels().find(l => l.id === levelId); if (!level) return [];
    const edits = loadCmsOverrides().customQuestions, seeds = seedQuestions(level);
    const questions = seeds.map(q => ({ ...mergeQuestion(q, edits[q.id]), _cmsStatus: statusFor(true,edits[q.id]) }));
    for (const q of Object.values(edits)) if (q.levelId === levelId && !seeds.some(s => s.id === q.id)) questions.push({ ...normalizeAuthored(q), _cmsStatus: statusFor(false,q) });
    return questions.filter(q => includeArchived || !q.archived);
}
export function applyStageQuestionOverridesToLevel(level) {
    if (!level || !Object.values(loadCmsOverrides().customQuestions).some(q => q.levelId === level.id)) return level;
    const effective = getEffectiveStageQuestions(level.id), original = level.questions || [];
    const containers = activitiesOf(level);
    const mapped = containers.map((a,index) => {
        const questions = effective.filter(q => (q.activityId || containers.find(c => c.questions?.some(s => s.type === q.type))?.id || containers[0]?.id) === a.id).map(q => { const seed = original.find(s => s.id === q.id); const template = seed || a.questions?.[0] || {}; const context = Object.fromEntries(["sectionId","sectionNumber","sectionTitle","unitId","unitNumber","unitTitle","levelNumber","levelTitle","originLabel","lessonId","activityType","activityRole","isFinalTask","isMastery"].filter(key => template[key] !== undefined).map(key => [key,template[key]])); return { ...context, ...seed, ...q, id: q.id, activityId: a.id, levelId: level.id }; });
        return { ...a, questions, sessionQuestionCount: Math.min(a.sessionQuestionCount || questions.length,questions.length), _cmsActivityIndex: index };
    });
    return { ...level, lessons: level.lessons?.map(l => ({ ...l, activities: (l.activities || []).map(a => mapped.find(m => m.id === a.id)) })), activities: mapped, questions: mapped.flatMap(a => a.questions) };
}
export function upsertStageQuestion(draft) {
    const seed = stageSeed(draft.levelId,draft.id), check = validateStageQuestionDraft(draft,seed);
    if (!check.valid) return { ok: false, errors: check.errors };
    const o = loadCmsOverrides(); let id = draft.id || `q_custom_${Date.now().toString(36)}`; while (!draft.id && o.customQuestions[id]) id += "x";
    const level = coreLevels().find(l => l.id === draft.levelId);
    const activityId = seed?.activityId || draft.activityId || activitiesOf(level).find(a => a.questions?.some(q => q.type === draft.type))?.id || activitiesOf(level)[0]?.id;
    o.customQuestions[id] = normalizeAuthored({ ...seed, ...draft, id, activityId, isCustom: !seed }); saveCmsOverrides(o); return { ok: true, id };
}
const stageGuard = "Each stage must keep at least 3 active questions (and at least 1 per activity) so students can always complete it.";
export function archiveStageQuestion(levelId,id) {
    const active = getEffectiveStageQuestions(levelId), target = active.find(q => q.id === id);
    if (!target) return { ok: false, error: "Question not found." };
    if (active.length <= 3 || active.filter(q => q.activityId === target.activityId).length <= 1) return { ok: false, error: stageGuard };
    const o = loadCmsOverrides(); o.customQuestions[id] = { ...target, archived: true }; saveCmsOverrides(o); return { ok: true };
}
export function restoreStageQuestion(id) { const o = loadCmsOverrides(); if (o.customQuestions[id]) o.customQuestions[id].archived = false; saveCmsOverrides(o); return { ok: true }; }
export function revertStageQuestion(id) { const o = loadCmsOverrides(); delete o.customQuestions[id]; saveCmsOverrides(o); return { ok: true }; }
export function deleteCustomStageQuestion(id) { const q = loadCmsOverrides().customQuestions[id]; if (!q?.isCustom) return { ok: false, error: "Default questions can be restored or archived." }; if (!q.archived) { const result = archiveStageQuestion(q.levelId,id); if (!result.ok) return result; } return revertStageQuestion(id); }
const npcKey = (raw) => {
    const id = typeof raw === "string" ? raw.trim() : "";
    if (!id) return undefined;
    if (Object.hasOwn(NPC_CASES, id)) return id;
    if (Object.hasOwn(LEGACY_NPC_ALIASES, id)) return LEGACY_NPC_ALIASES[id];
    const lower = id.toLowerCase();
    if (Object.hasOwn(NPC_CASES, lower)) return lower;
    if (Object.hasOwn(LEGACY_NPC_ALIASES, lower)) return LEGACY_NPC_ALIASES[lower];
    return undefined;
};
export function validateNpcDialogueDraft(draft) {
    const errors = {}, warnings = [];
    for (const [key,value] of Object.entries({ introDialogue: draft?.introDialogue, pillyCue: draft?.pillyCue, ...Object.fromEntries(["npcCorrect","npcIncorrect","pillyCorrect","pillyIncorrect"].map(k => [k,draft?.reactions?.[k]])) })) { if (text(value).length < 10) errors[key] = "Use at least 10 characters for each spoken line."; if (text(value).length > 140) warnings.push("Keep spoken lines short for comfortable reading."); }
    return { valid: !Object.keys(errors).length, errors, warnings };
}
export function validateNpcCaseQuestionDraft(draft, checkpoint) {
    const seed = checkpoint?.questions?.find(q => q.id === draft?.id) || checkpoint?.questions?.[0];
    const check = validateStageQuestionDraft({ ...draft, levelId: coreLevels()[0].id, type: seed?.type });
    if (text(draft?.scenario).length < 10) check.errors.scenario = "Write a first-person setup of at least 10 characters.";
    if (!text(draft?.evidenceDoc?.documentType) || !Array.isArray(draft?.evidenceDoc?.fields) || !draft.evidenceDoc.fields.length || draft.evidenceDoc.fields.some(f => !text(f.label) || (!f.isAudio && !text(f.value)))) check.errors.evidenceDoc = "Add a slip title and complete each pharmacy field.";
    if (seed?.type === "tall_man" && draft.evidenceDoc?.fields?.some(f => f.isFocal && text(f.value) !== text(f.value).toLowerCase())) check.errors.evidenceDoc = "Keep the restock target lowercase on the slip.";
    if (seed?.type === "sound_alike" && JSON.stringify(draft.evidenceDoc || {}).toLowerCase().includes(text(draft.correctAnswer).toLowerCase())) check.errors.evidenceDoc = "Keep the spoken medication answer off the audio slip.";
    check.valid = !Object.keys(check.errors).length; return check;
}
function npcQuestion(seed, edit) {
    const q = mergeQuestion(seed,edit);
    if (q.type === "tall_man" && q.evidenceDoc) q.evidenceDoc.fields = q.evidenceDoc.fields.map(f => f.isFocal ? { ...f, value: q.standardName, isTallMan: false } : f);
    if (q.type === "sound_alike") for (const key of ["audioDrugId","medicationId","canonicalDrugId","spokenDrug"]) q[key] = seed[key];
    if (q.type === "dispensing_defense" && q.evidenceDoc) { const fields = Object.fromEntries(q.evidenceDoc.fields.map(f => [f.label,f.value])); q.rxOrder = { ...seed.rxOrder, patientLabel: fields.Patient || seed.rxOrder?.patientLabel, prescriber: fields.Prescriber || seed.rxOrder?.prescriber, orderedText: `Medication ordered: ${q.correctAnswer}. Verify the complete name against the shelf pick.`, dosage: fields["Strength / Form"] || seed.rxOrder?.dosage, quantity: fields.Qty || seed.rxOrder?.quantity, directions: fields["Sig / Directions"] || seed.rxOrder?.directions }; q.evidenceDoc.fields = q.evidenceDoc.fields.map(f => f.isFocal ? { ...f, value: q.correctAnswer } : f); }
    return q;
}
export function getEffectiveNpcCaseById(id, { includeArchived = false, preserveSeedIdentity = false } = {}) {
    id = npcKey(id); const seed = NPC_CASES[id]; if (!seed) return null;
    const edit = loadCmsOverrides().customNpcCases[id]; if (!edit && preserveSeedIdentity) return seed; if (!edit) return { ...structuredClone(seed), _cmsStatus: "seed", _dialogueEdited: false, questions: seed.questions.map(q => ({ ...structuredClone(q), _cmsStatus: "seed" })) };
    const questions = seed.questions.map(q => ({ ...npcQuestion(q,edit.questions?.[q.id]), _cmsStatus: statusFor(true,edit.questions?.[q.id]) }));
    for (const q of Object.values(edit.questions || {})) if (!seed.questions.some(s => s.id === q.id)) questions.push({ ...npcQuestion(seed.questions[0],q), id: q.id, _cmsStatus: statusFor(false,q) });
    return { ...structuredClone(seed), ...(edit.introDialogue ? { introDialogue: edit.introDialogue, pillyCue: edit.pillyCue, reactions: { ...seed.reactions,...edit.reactions } } : {}), questions: questions.filter(q => includeArchived || !q.archived), _dialogueEdited: Boolean(edit.introDialogue), _cmsStatus: "edited" };
}
export function upsertNpcDialogue(id,draft) { id = npcKey(id); const check = validateNpcDialogueDraft(draft); if (!id) check.errors.checkpoint = "Choose a checkpoint."; if (Object.keys(check.errors).length) return { ok: false, errors: check.errors }; const o = loadCmsOverrides(); o.customNpcCases[id] = { ...o.customNpcCases[id], id, introDialogue: draft.introDialogue, pillyCue: draft.pillyCue, reactions: draft.reactions }; saveCmsOverrides(o); return { ok: true }; }
export function upsertNpcCaseQuestion(id,draft) { id = npcKey(id); const seed = NPC_CASES[id]; const check = validateNpcCaseQuestionDraft(draft,seed); if (!seed || !check.valid) return { ok: false, errors: check.errors }; const o = loadCmsOverrides(); let qid = draft.id || `q_custom_${Date.now().toString(36)}`; while (!draft.id && o.customNpcCases[id]?.questions?.[qid]) qid += "x"; const original = seed.questions.find(q => q.id === qid); const q = npcQuestion(original || seed.questions[0],{ ...draft, id: qid, type: seed.questions[0].type, isCustom: !original }); o.customNpcCases[id] = { ...o.customNpcCases[id], id, questions: { ...o.customNpcCases[id]?.questions, [qid]: q } }; saveCmsOverrides(o); return { ok: true, id: qid }; }
export function archiveNpcCaseQuestion(id,qid) { id = npcKey(id); const q = getEffectiveNpcCaseById(id)?.questions.find(q => q.id === qid); if (!q) return { ok: false, error: "Case not found." }; if (getEffectiveNpcCaseById(id).questions.length <= 1) return { ok: false, error: "Keep at least 1 active clinical case in this NPC checkpoint." }; const o = loadCmsOverrides(); o.customNpcCases[id] = { ...o.customNpcCases[id], id, questions: { ...o.customNpcCases[id]?.questions, [qid]: { ...q, archived: true } } }; saveCmsOverrides(o); return { ok: true }; }
export function restoreNpcCaseQuestion(id,qid) { id = npcKey(id); const o = loadCmsOverrides(); if (o.customNpcCases[id]?.questions?.[qid]) o.customNpcCases[id].questions[qid].archived = false; saveCmsOverrides(o); return { ok: true }; }
export function revertNpcDialogue(id) { id = npcKey(id); const o = loadCmsOverrides(); if (o.customNpcCases[id]) { const questions = o.customNpcCases[id].questions || {}; if (Object.keys(questions).length) o.customNpcCases[id] = { id, questions }; else delete o.customNpcCases[id]; } saveCmsOverrides(o); return { ok: true }; }
export function revertNpcCaseQuestion(id,qid) { id = npcKey(id); const o = loadCmsOverrides(); if (o.customNpcCases[id]?.questions) { delete o.customNpcCases[id].questions[qid]; if (!o.customNpcCases[id].introDialogue && !Object.keys(o.customNpcCases[id].questions).length) delete o.customNpcCases[id]; } saveCmsOverrides(o); return { ok: true }; }
export function deleteCustomNpcCaseQuestion(id,qid) { const q = getEffectiveNpcCaseById(id,{includeArchived:true})?.questions.find(q => q.id === qid); if (!q?.isCustom) return { ok: false, error: "Default cases can be restored or archived." }; if (!q.archived) { const result = archiveNpcCaseQuestion(id,qid); if (!result.ok) return result; } return revertNpcCaseQuestion(id,qid); }
