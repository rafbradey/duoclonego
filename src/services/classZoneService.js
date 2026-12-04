import seedPairs from "../data/lasaPairs.json" with { type: "json" };
import { DEFAULT_CLINICAL_SAFETY_TIP, getEffectiveLasaPairRecords, validateLasaPairDraft } from "./cmsService.js";
import { generateLasaPairRecognitionQuestion, generateTallManRecognitionQuestion, generateTallManScaffoldQuestion, generateTallManMasteryQuestion, generateSoundAlikeQuestion, generateMatchingQuestion, synchronizeMatchingQuestion } from "./questionGenerator.js";
import { hasMedicationAudio, isSpeechSupported } from "./audioService.js";

export const CLASS_CATEGORIES = ["Core Look-Alike Pairs", "Oncology & High-Alert", "Cardio & Antimicrobial", "Critical Care & Opioids", "Brand & Sound-Alike"];
export const CLASS_ROOMS = { storage: "Storage", shelving: "Shelving", prescription_counter: "Prescription Counter", counseling_booth: "Counseling Booth" };
export const CLASS_MODES = { mixed: "Mixed Drills", spotter: "Look-Alike Spotter", tall_man: "Tall Man Rescue", audio: "Sound-Alike Audio" };
const keys = { published: "lasa_quest_published_zones_v1", joined: "lasa_quest_joined_zones_v1", progress: "lasa_quest_class_progress_v1" };
const memory = {};
const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const clone = value => structuredClone(value);
let storageError = "";
export const getClassStorageError = () => storageError;
export function safeReadStorage(key) {
    try {
        const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : memory[key];
        const value = raw ? JSON.parse(raw) : {};
        if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Invalid saved class data.");
        return { ok: true, value };
    } catch { storageError = "Saved class data could not be read. Import your Class JSON backup or check browser storage access."; return { ok: false, error: storageError }; }
}
export function safeWriteStorage(key, value) {
    try {
        const raw = JSON.stringify(value);
        if (typeof window !== "undefined") window.localStorage.setItem(key, raw); else memory[key] = raw;
        storageError = "";
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("duoclongo:class-zones-updated"));
        return { ok: true };
    } catch { storageError = "Class data could not be saved. Browser storage may be full or unavailable. Download a JSON backup."; return { ok: false, error: storageError }; }
}
const read = key => safeReadStorage(key).value || {};
const mutate = (key, fn) => { const result = safeReadStorage(key); if (!result.ok) return result; return safeWriteStorage(key, fn(result.value)); };
export const normalizeClassCode = input => String(input || "").replace(/[\s-]/g, "").toUpperCase();
const validCode = code => typeof code === "string" && code.length === 6 && [...code].every(char => alphabet.includes(char));
function deepFreeze(value) { if (value && typeof value === "object") { Object.values(value).forEach(deepFreeze); Object.freeze(value); } return value; }
function checkedPair(pair) {
    // Brand pairs compare the brand spelling; their generic ingredient is a different name.
    const standard = drug => (drug?.isBrand && drug?.brandName) || drug?.genericName || drug?.tallManName;
    const draft = { drugA: standard(pair?.drugA), tallManA: pair?.drugA?.tallManName || standard(pair?.drugA), drugB: standard(pair?.drugB), tallManB: pair?.drugB?.tallManName || standard(pair?.drugB), level: Number.isInteger(pair?.level) ? pair.level : Math.min(5, Math.max(1, Math.ceil((pair?.numericId || 1) / 10))), confusionType: pair?.confusionType || "lookalike_only", highAlert: Boolean(pair?.highAlert), riskSummary: typeof pair?.riskSummary === "string" ? pair.riskSummary : "", classA: pair?.drugA?.classOrIndication || "", classB: pair?.drugB?.classOrIndication || "" };
    const check = validateLasaPairDraft(draft);
    if (!check.valid) throw Error(Object.values(check.errors)[0]);
    if (!pair?.id || typeof pair.id !== "string") throw Error("Choose a saved drug pair.");
    for (const key of ["tallManDistractorsA", "tallManDistractorsB", "distractors"]) if (pair[key] !== undefined && (!Array.isArray(pair[key]) || !pair[key].every(item => typeof item === "string" && item.length <= 100))) throw Error("Invalid drug pair choices.");
    if (pair.sourceUrl && (typeof pair.sourceUrl !== "string" || !/^https?:\/\//i.test(pair.sourceUrl))) throw Error("Official reference links must use HTTPS or HTTP.");
    return { ...clone(pair), drugA: { ...pair.drugA, tallManName: draft.tallManA }, drugB: { ...pair.drugB, tallManName: draft.tallManB }, level: draft.level, confusionType: draft.confusionType, riskSummary: draft.riskSummary, distinguishingFeature: draft.riskSummary || DEFAULT_CLINICAL_SAFETY_TIP, highAlert: draft.highAlert, verifiedSoundAlike: draft.confusionType === "soundalike_lookalike" };
}
function stagesFor(pairs) {
    const count = Math.min(3, Math.ceil(pairs.length / 4)), size = Math.ceil(pairs.length / count);
    return Array.from({ length: count }, (_, i) => ({ id: `stage_${i + 1}`, index: i + 1, title: `Stage ${i + 1}: Core Drill`, pairIds: pairs.slice(i * size, (i + 1) * size).map(p => p.id) }));
}
function manifestFrom(raw) {
    if (!raw || raw.schemaVersion !== 1 || !validCode(raw.code) || !Number.isInteger(raw.revision) || raw.revision < 1 || typeof raw.title !== "string" || raw.title.trim().length < 3 || raw.title.length > 120 || !Object.hasOwn(CLASS_ROOMS, raw.backdropKey) || !Object.hasOwn(CLASS_MODES, raw.drillMode)) throw Error("This Class Zone has an invalid code, title, room or drill style.");
    if (!Array.isArray(raw.frozenSnapshot?.pairs) || !raw.frozenSnapshot.pairs.length || raw.frozenSnapshot.pairs.length > 18) throw Error("Select 1–18 valid drug pairs; 2 or more are recommended.");
    const pairs = raw.frozenSnapshot.pairs.map(checkedPair);
    if (new Set(pairs.map(p => p.id)).size !== pairs.length) throw Error("Choose each drug pair only once.");
    return deepFreeze({ schemaVersion: 1, code: raw.code, revision: raw.revision, publishedAt: raw.publishedAt || new Date().toISOString(), title: raw.title.trim(), description: String(raw.description || "").slice(0, 300), backdropKey: raw.backdropKey, drillMode: raw.drillMode, pairRefs: pairs.filter(isPristine).map(p => p.id), inlinePairs: pairs.filter(p => !isPristine(p)), frozenSnapshot: { pairs, stages: stagesFor(pairs) } });
}
function isPristine(pair) {
    const base = seedPairs.pairs.find(p => p.id === pair.id);
    return Boolean(base && pair.level === Math.ceil(base.numericId / 10) && ["drugA", "drugB", "riskSummary", "confusionType", "sourceCitation", "sourceUrl", "tallManDistractorsA", "tallManDistractorsB", "distractors"].every(key => JSON.stringify(pair[key]) === JSON.stringify(base[key])) && !pair.highAlert);
}
export function getPublishedClassZones() { try { return Object.values(read(keys.published)).map(entry => { if (!validCode(entry.code) || (!entry.manifest && !entry.draft)) throw Error("Invalid workshop zone."); return { ...entry, ...(entry.manifest ? { manifest: manifestFrom(entry.manifest) } : {}) }; }); } catch { storageError = "Saved workshop data is invalid. Restore a JSON backup."; return []; } }
export function getJoinedClassZones() { try { return Object.values(read(keys.joined)).map(manifestFrom); } catch { storageError = "Saved class data is invalid. Import your Class JSON file again."; return []; } }
export function getPlayableClassZone(code) {
    code = normalizeClassCode(code);
    try { const raw = read(keys.joined)[code] || read(keys.published)[code]?.manifest; return raw ? manifestFrom(raw) : null; } catch { return null; }
}
export function saveCustomZoneDraft(draft) {
    const code = normalizeClassCode(draft.code);
    if (!validCode(code)) return { ok: false, error: "Choose a valid Class Code." };
    return mutate(keys.published, data => ({ ...data, [code]: { ...data[code], code, draft: clone(draft) } }));
}
export function publishCustomZone(draft) {
    try {
        const result = safeReadStorage(keys.published); if (!result.ok) return result;
        const published = result.value;
        let code = normalizeClassCode(draft.code);
        if (!code) { do { const bytes = new Uint8Array(6); if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes); else bytes.forEach((_,i) => { bytes[i] = Math.floor(Math.random() * 256); }); code = [...bytes].map(n => alphabet[n % alphabet.length]).join(""); } while (published[code]); }
        const selected = [...new Set(draft.pairRefs || [])];
        const library = [...(draft.inlinePairs || []), ...getEffectiveLasaPairRecords({ includeArchived: true })];
        const pairs = selected.map(id => { const pair = library.find(p => p.id === id); if (!pair) throw Error("A selected pair is unavailable. Choose it again."); return checkedPair(pair); });
        const manifest = manifestFrom({ ...draft, schemaVersion: 1, code, revision: (published[code]?.manifest?.revision || 0) + 1, publishedAt: new Date().toISOString(), frozenSnapshot: { pairs } });
        const saved = safeWriteStorage(keys.published, { ...published, [code]: { code, draft: { ...clone(draft), code }, manifest } });
        return saved.ok ? { ok: true, manifest } : saved;
    } catch (error) { return { ok: false, error: error.message }; }
}
export function deleteCustomZone(code) { return mutate(keys.published, data => { delete data[normalizeClassCode(code)]; return data; }); }
export function importPublishedClassZones(zones) {
    try { if (!Array.isArray(zones)) throw Error("Invalid workshop zones."); const value = {}; for (const zone of zones) { const m = manifestFrom(zone.manifest); value[m.code] = { code: m.code, manifest: m, draft: zone.draft || { ...m, pairRefs: m.frozenSnapshot.pairs.map(p => p.id), inlinePairs: m.inlinePairs } }; } return safeWriteStorage(keys.published, value); } catch (error) { return { ok: false, error: error.message }; }
}
export function encodeClassZonePayload(raw) {
    try {
        const m = manifestFrom(raw);
        const x = m.inlinePairs.map(p => ({ i: p.id, a: p.drugA, b: p.drugB, l: p.level, h: p.highAlert, c: p.confusionType, r: p.riskSummary, sc: p.sourceCitation, su: p.sourceUrl, da: p.tallManDistractorsA, db: p.tallManDistractorsB, dx: p.distractors }));
        const wire = { v: 1, c: m.code, r: m.revision, t: m.title, d: m.description, b: m.backdropKey, m: m.drillMode, s: m.pairRefs, x };
        const bytes = new TextEncoder().encode(JSON.stringify(wire));
        const payload = btoa(Array.from(bytes, n => String.fromCharCode(n)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
        return { ok: true, payload, tooLongForUrl: payload.length > 3500 };
    } catch (error) { return { ok: false, error: error.message }; }
}
export function decodeClassZonePayload(token) {
    try {
        if (typeof token !== "string" || token.length > 150000 || !/^[A-Za-z0-9_-]+$/.test(token)) throw Error("This invite payload is invalid or too large. Ask for a Class JSON file.");
        const wire = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(token.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0))));
        if (wire.v !== 1 || !Array.isArray(wire.s) || !Array.isArray(wire.x) || wire.s.length + wire.x.length > 18) throw Error("Unsupported Class Zone invite.");
        const warnings = [];
        const pairs = wire.s.flatMap(id => { const p = seedPairs.pairs.find(p => p.id === id); if (!p) { warnings.push(`A drug pair (${String(id)}) was unavailable and skipped.`); return []; } return [checkedPair(p)]; });
        for (const p of wire.x) pairs.push(checkedPair({ id: p.i, drugA: p.a, drugB: p.b, level: p.l, highAlert: p.h, confusionType: p.c, riskSummary: p.r, distinguishingFeature: p.r, sourceCitation: p.sc, sourceUrl: p.su, tallManDistractorsA: p.da || [], tallManDistractorsB: p.db || [], distractors: p.dx || [], source: "Educator Class Zone" }));
        return { ok: true, warnings, manifest: manifestFrom({ schemaVersion: 1, code: wire.c, revision: wire.r, title: wire.t, description: wire.d, backdropKey: wire.b, drillMode: wire.m, frozenSnapshot: { pairs } }) };
    } catch (error) { return { ok: false, error: error.message }; }
}
export function joinClassZoneByCodeOrPayload(input) {
    try {
        let text = String(input || "").trim(), manifest, warnings = [];
        if (text.length > 300000) throw Error("This class file is too large.");
        if (/^https?:\/\//i.test(text) || text.startsWith("/")) { const url = new URL(text, "https://class.local"); text = url.searchParams.get("classPayload") || url.searchParams.get("classCode") || ""; }
        const code = normalizeClassCode(text);
        if (text.startsWith("{")) manifest = manifestFrom(JSON.parse(text).manifest || JSON.parse(text));
        else if (validCode(code)) { const published = read(keys.published)[code]?.manifest || read(keys.joined)[code]; if (!published) throw Error(`We couldn't find Class Code "${code}" on this device. Ask your instructor for their Invite Link or Class JSON file.`); manifest = manifestFrom(published); }
        else { const decoded = decodeClassZonePayload(text); if (!decoded.ok) return decoded; manifest = decoded.manifest; warnings = decoded.warnings; }
        const existing = read(keys.joined)[manifest.code];
        if (existing && (existing.revision > manifest.revision || (existing.revision === manifest.revision && encodeClassZonePayload(existing).payload !== encodeClassZonePayload(manifest).payload))) throw Error("This Class Code already has a newer or different revision on this device. Ask your instructor to republish, or leave the existing class first.");
        const saved = mutate(keys.joined, data => ({ ...data, [manifest.code]: clone(manifest) }));
        return saved.ok ? { ok: true, manifest, warnings } : saved;
    } catch (error) { return { ok: false, error: error.message }; }
}
export function exportClassZoneJson(code) { try { code = normalizeClassCode(code); const published = read(keys.published)[code]?.manifest; const m = published ? manifestFrom(published) : getPlayableClassZone(code); if (!m) return { ok: false, error: "Class Zone Not Found" }; return { ok: true, json: JSON.stringify({ app: "LASA-Quest Class Zone", manifest: m }, null, 2) }; } catch (error) { return { ok: false, error: error.message }; } }
export const importClassZoneJson = raw => joinClassZoneByCodeOrPayload(raw);
export const leaveClassZone = code => mutate(keys.joined, data => { delete data[normalizeClassCode(code)]; return data; });
export const getClassStageProgress = (code, revision) => read(keys.progress)[`${normalizeClassCode(code)}:${revision}`] || {};
// The next class stop is derived only from this code/revision's isolated results.
export function getClassZoneMapState(manifest) {
    const progress = getClassStageProgress(manifest.code, manifest.revision);
    const stages = manifest.frozenSnapshot.stages.map((stage, index, all) => {
        const completed = Boolean(progress[stage.id]?.completedAt);
        return { ...stage, completed, unlocked: completed || all.slice(0, index).every(previous => Boolean(progress[previous.id]?.completedAt)) };
    });
    return { progress, stages, currentStage: stages.find(stage => !stage.completed) || stages.at(-1) };
}
export function recordClassStageResult({ code, revision, stageId, correctCount, totalQuestions }) {
    if (!validCode(normalizeClassCode(code)) || !Number.isInteger(revision) || revision < 1 || !/^stage_[1-3]$/.test(stageId) || !Number.isFinite(correctCount) || !Number.isFinite(totalQuestions) || totalQuestions < 1) return { ok: false, error: "Invalid class result." };
    return mutate(keys.progress, data => { const key = `${normalizeClassCode(code)}:${revision}`; const prior = data[key]?.[stageId] || {}; const correct = Math.min(totalQuestions, Math.max(0, correctCount)); return { ...data, [key]: { ...data[key], [stageId]: { completedAt: new Date().toISOString(), bestAccuracy: Math.max(prior.bestAccuracy || 0, Math.round(correct / totalQuestions * 100)), bestCorrect: Math.max(prior.bestCorrect || 0, correct), totalQuestions, attempts: (prior.attempts || 0) + 1 } } }; });
}
export function buildClassStageLesson(raw, stageId, { speechSupported = isSpeechSupported() && typeof window.speechSynthesis?.speak === "function" && typeof SpeechSynthesisUtterance === "function" } = {}) {
    const m = manifestFrom(raw), stage = m.frozenSnapshot.stages.find(s => s.id === stageId);
    if (!stage) throw Error("Class Zone Not Found");
    const pairs = m.frozenSnapshot.pairs.filter(p => stage.pairIds.includes(p.id));
    const audioKey = (pair, side) => {
        const drug = pair[`drug${side}`];
        const seed = seedPairs.pairs.find(seed => seed.id === pair.id);
        const canonical = `${pair.id}_${side.toLowerCase()}`;
        // Never play the original recording for an educator-renamed medication.
        if (seed?.[`drug${side}`]?.tallManName.toLowerCase() === drug.tallManName.toLowerCase() && hasMedicationAudio(canonical)) return canonical;
        return hasMedicationAudio(drug.tallManName) ? drug.tallManName : null;
    };
    const usableAudio = pair => ["A", "B"].every(side => audioKey(pair, side) || speechSupported);
    const mixedAudio = pair => pair.verifiedSoundAlike && usableAudio(pair);
    let audioFallbackNote = "";
    if (m.drillMode === "audio" && pairs.some(pair => !seedPairs.pairs.some(seed => seed.id === pair.id) && !usableAudio(pair))) audioFallbackNote = "Audio isn’t available for some custom names here. Using visual/Tall Man drills.";
    const spotter = (p,i) => generateLasaPairRecognitionQuestion(p, { idSuffix: `class_${i}` });
    const sound = (p,opts) => {
        // An explicitly requested listening drill can use any selected medication;
        // Mixed mode still reserves sound-alike questions for verified pairs.
        const q = generateSoundAlikeQuestion({ ...p, verifiedSoundAlike: true },opts);
        const key = audioKey(p, opts.drugSide);
        q.audioPlaybackKey = key || p[`drug${opts.drugSide}`].tallManName;
        q.allowSpeechFallback = !key && speechSupported;
        q.riskSummary = p.riskSummary || DEFAULT_CLINICAL_SAFETY_TIP;
        q.feedbackFact = q.riskSummary;
        q.explanation = `Listen to the full medication name and compare it with ${p[`drug${opts.drugSide === "A" ? "B" : "A"}`].tallManName} before confirming.`;
        q.choices = [...new Set([q.correctAnswer, p.drugA.tallManName, p.drugB.tallManName, ...pairs.flatMap(p => [p.drugA.tallManName,p.drugB.tallManName])])].slice(0,4);
        for (let i = q.choices.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q.choices[i],q.choices[j]] = [q.choices[j],q.choices[i]]; }
        return q;
    };
    const questions = [];
    for (let i = 0; questions.length < 5; i++) {
        const frozen = pairs[i % pairs.length], p = { ...frozen, riskSummary: frozen.riskSummary || DEFAULT_CLINICAL_SAFETY_TIP }, opts = { drugSide: i % 2 ? "B" : "A", idSuffix: `class_${i}` };
        if (m.drillMode === "spotter") questions.push(spotter(p,i));
        else if (m.drillMode === "tall_man") questions.push(i % 2 ? generateTallManMasteryQuestion(p,opts) : generateTallManScaffoldQuestion(p,opts));
        else if (m.drillMode === "audio") { questions.push(usableAudio(p) ? sound(p,opts) : i % 2 ? generateTallManRecognitionQuestion(p,opts) : spotter(p,i)); }
        else if (i === 3) { const match = generateMatchingQuestion(pairs); questions.push(match.pairs.length >= 2 ? match : spotter(p,i)); }
        else if (i === 2 && pairs.some(mixedAudio)) questions.push(sound(pairs.find(mixedAudio),opts));
        else questions.push(i % 2 ? generateTallManScaffoldQuestion(p,opts) : spotter(p,i));
    }
    return { id: `class_${m.code}_r${m.revision}_${stage.id}`, isClassZone: true, classCode: m.code, classRevision: m.revision, classStageId: stage.id, classTitle: m.title, title: `${m.title} · ${stage.title}`, audioFallbackNote, questions: questions.map((q,i) => synchronizeMatchingQuestion({ ...q, id: `class_${m.code}_r${m.revision}_${stage.id}_q${i + 1}` })), totalQuestions: questions.length };
}
