import assert from "node:assert/strict";
import { getEffectiveLasaPairRecords, exportCurriculumJson } from "../src/services/cmsService.js";
import { publishCustomZone, buildClassStageLesson, deleteCustomZone } from "../src/services/classZoneService.js";
import { hasMedicationAudio } from "../src/services/audioService.js";

const pairs = getEffectiveLasaPairRecords();
const before = JSON.parse(exportCurriculumJson()).overrides;
function lesson(pair, mode, speechSupported) {
    const published = publishCustomZone({ title: "Class audio regression", backdropKey: "storage", drillMode: mode, pairRefs: [pair.id], inlinePairs: [pair] });
    assert.ok(published.ok, published.error);
    try { return buildClassStageLesson(published.manifest, "stage_1", { speechSupported }); }
    finally { deleteCustomZone(published.manifest.code); }
}
for (const pair of pairs) {
    assert.equal(lesson(pair, "mixed", false).audioFallbackNote, "", `${pair.id}: Mixed mode has no audio warning`);
    const audio = lesson(pair, "audio", false);
    assert.equal(audio.audioFallbackNote, "", `${pair.id}: library recordings are available`);
    assert.ok(audio.questions.every(q => q.type === "sound_alike" && hasMedicationAudio(q.audioPlaybackKey) && !q.allowSpeechFallback));
}
const custom = { ...pairs[0], id: "lasa_custom_audio_test", drugA: { genericName: "WorkshopAlpha", tallManName: "WorkshopALPHA" }, drugB: { genericName: "WorkshopBeta", tallManName: "WorkshopBETA" }, verifiedSoundAlike: false };
const noAudio = lesson(custom, "audio", false);
assert.ok(noAudio.audioFallbackNote);
assert.ok(noAudio.questions.every(q => q.type !== "sound_alike"));
for (const mode of ["mixed", "spotter", "tall_man"]) assert.equal(lesson(custom, mode, false).audioFallbackNote, "");
const tts = lesson(custom, "audio", true);
assert.equal(tts.audioFallbackNote, "");
assert.ok(tts.questions.every(q => q.type === "sound_alike" && q.allowSpeechFallback && [custom.drugA.tallManName, custom.drugB.tallManName].includes(q.audioPlaybackKey)));
assert.ok(tts.questions.every(q => !q.audioPlaybackKey.includes(custom.id)), "TTS receives the spoken name, never a developer ID");
assert.ok(tts.questions.every(q => q.feedbackFact && q.riskSummary));
const knownNames = { ...pairs[0], id: "lasa_custom_known_names" };
assert.equal(lesson(knownNames, "audio", false).audioFallbackNote, "", "Custom IDs can reuse known-name recordings");
assert.ok(lesson(knownNames, "audio", false).questions.every(q => hasMedicationAudio(q.audioPlaybackKey)));
const renamedSeed = { ...custom, id: pairs[0].id };
assert.ok(lesson(renamedSeed, "audio", false).questions.every(q => q.type !== "sound_alike"), "Renamed drugs cannot play the original seed audio");
assert.deepEqual(JSON.parse(exportCurriculumJson()).overrides, before);
console.log("Class audio passed: 50 library pairs, Mixed notice suppression, explicit Audio mode, custom name recordings/TTS, missing-support fallback and frozen-name integrity.");
