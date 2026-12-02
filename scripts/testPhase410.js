import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES, getZoneNpcPins, getPreMasteryNpcPin } from "../src/data/pharmacyZones.js";
import { NPC_CASES, LEGACY_NPC_ALIASES } from "../src/data/npcCases.js";
import { getNpcCaseById, isNpcAvailable, buildNpcVnScene, selectRandomNpcQuestion } from "../src/services/npcService.js";
import { isLevelUnlocked, isUnitMasterySignedOff, getUnitMasteryStatus } from "../src/services/lessonService.js";
import { allUnits } from "../src/data/levels/index.js";
import { evaluateAnswer } from "../src/services/lessonEngine.js";
import lasa from "../src/data/lasaData.json" with { type: "json" };
import audio from "../src/data/audioMapping.json" with { type: "json" };

assert.equal(Object.keys(NPC_CASES).length, 12);
assert.equal(Object.values(NPC_CASES).flatMap((npc) => npc.questions).length, 24);
assert.deepEqual(getZoneNpcPins(null), []);
assert.equal(getPreMasteryNpcPin("missing"), null);
const expectedPairs = [
    [["lasa_002", "lasa_003"], ["lasa_001", "lasa_005"], ["lasa_004", "lasa_007"]],
    [["lasa_010", "lasa_019"], ["lasa_015", "lasa_016"], ["lasa_018", "lasa_017"]],
    [["lasa_012", "lasa_013"], ["lasa_026", "lasa_029"], ["lasa_027", "lasa_030"]],
    [["lasa_043", "lasa_044"], ["lasa_042", "lasa_046"], ["lasa_045", "lasa_050"]]
];
const rewards = [[[20, 15], [25, 15], [30, 20]], [[20, 15], [25, 20], [35, 25]], [[25, 20], [30, 20], [40, 30]], [[25, 20], [35, 25], [45, 35]]];
const knownNames = new Set(lasa.entries.flatMap((entry) => [entry.tallManName, entry.confusedTallManName]));
assert.equal(new Set(PHARMACY_ZONES.map((zone) => JSON.stringify(zone.nodePositions))).size, 4);
assert.equal(new Set(PHARMACY_ZONES.map((zone) => JSON.stringify(zone.npcPins.map(({ x, y }) => ({ x, y }))))).size, 4);
for (const [index, zone] of PHARMACY_ZONES.entries()) {
    const unit = allUnits[index];
    const pins = getZoneNpcPins(zone);
    assert.equal(pins.length, 3);
    assert.equal(zone.nodePositions.length, 6);
    for (const { x, y } of [...zone.nodePositions, ...pins]) assert.ok(x >= 12 && x <= 88 && y >= 24 && y <= 80);
    assert.equal(zone.npcPin, pins[0]);
    assert.deepEqual(pins.map((pin) => pin.unlockAfterLevelIndex), [2, 4, 5]);
    assert.deepEqual(pins.map((pin) => pin.pathInsertAfterIndex), [1, 3, 4]);
    assert.deepEqual(pins.map((pin) => pin.gatesMastery), [false, false, true]);
    assert.equal(getPreMasteryNpcPin(unit.id), pins[2]);
    assert.equal(getNpcCaseById(pins[0].characterId), NPC_CASES[pins[0].id]);
    assert.equal(LEGACY_NPC_ALIASES[pins[0].characterId], pins[0].id);
    for (let count = 0; count <= 5; count++) {
        const user = { completed_lessons: unit.normalLevels.slice(0, count).map((level) => level.id), completed_npcs: [] };
        assert.deepEqual(pins.map((pin) => isNpcAvailable(pin, unit, user, true).available), [count >= 2, count >= 4, count >= 5]);
        assert.equal(isLevelUnlocked(unit.masteryLevel, user), false);
        assert.equal(isLevelUnlocked(unit.masteryLevel, { ...user, completed_npcs: pins.slice(0, 2).map((pin) => pin.id) }), false);
        assert.equal(isLevelUnlocked(unit.masteryLevel, { ...user, completed_npcs: [pins[2].id] }), count === 5);
        assert.equal(isLevelUnlocked(unit.masteryLevel, { ...user, completed_lessons: user.completed_lessons.map((id) => id.replace("level_", "lesson_")), completed_npcs: [pins[2].id] }), count === 5);
    }
    assert.equal(isLevelUnlocked(unit.masteryLevel, { completed_lessons: [unit.masteryLevel.id] }), true, "Completed mastery remains replayable");
    assert.equal(isUnitMasterySignedOff(unit.id, { completed_npcs: [pins[0].characterId] }), false, "Legacy IDs never grant Checkpoint C");
    const definitions = pins.map((pin) => getNpcCaseById(pin.id));
    for (const field of ["introDialogue", "pillyCue"]) assert.equal(new Set(definitions.map((npc) => npc[field])).size, 3);
    for (const field of ["npcCorrect", "pillyCorrect", "npcIncorrect", "pillyIncorrect"]) assert.equal(new Set(definitions.map((npc) => npc.reactions[field])).size, 3);
    for (const [checkpoint, definition] of definitions.entries()) {
        assert.deepEqual([definition.diamondsReward, definition.xpReward], rewards[index][checkpoint]);
        assert.deepEqual(definition.questions.map((q) => q.lasaId), expectedPairs[index][checkpoint]);
        for (const question of definition.questions) {
            assert.ok(knownNames.has(question.correctAnswer));
            if (question.choices) { assert.equal(new Set(question.choices).size, 4); question.choices.forEach((name) => assert.ok(knownNames.has(name), name)); }
            if (question.type === "tall_man") for (const field of ["dosage", "quantity", "indication"]) assert.ok(question.orderContext[field]);
            if (question.type === "sound_alike") { assert.equal(question.audioDrugId, `${question.lasaId}_a`); await access(new URL(`../public${audio[question.audioDrugId]}`, import.meta.url)); }
            assert.equal(evaluateAnswer(question, question.correctAnswer).isCorrect, true);
            assert.equal(evaluateAnswer(question, "incorrect drug").isCorrect, false);
            assert.notEqual(selectRandomNpcQuestion(definition.id, { excludeQuestionId: question.id }).id, question.id);
        }
        const availability = isNpcAvailable(pins[checkpoint], unit, { completed_lessons: unit.normalLevels.map((level) => level.id) }, true);
        assert.equal(availability.nextLevelLabel, ["Stage 3", "Stage 5", "Unit Mastery"][checkpoint]);
        assert.equal(availability.nextLevelId, unit.levels[[2, 4, 5][checkpoint]].id);
        const question = definition.questions[0];
        const lines = buildNpcVnScene({ definition, question }).buildDebriefLines(evaluateAnswer(question, question.correctAnswer));
        if (checkpoint === 2) assert.ok(lines[1].text.includes("Sign-off complete!"));
    }
}

globalThis.phase410Stage = "debrief";
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase410-scene-fixture", enforce: "pre",
    transform(source, id) {
        const path = id.replaceAll("\\", "/");
        if (path.endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return source.replace('useState("intro")', 'useState(globalThis.phase410Stage)')
            .replace('const [evaluation, setEvaluation] = useState(null);', 'const [evaluation, setEvaluation] = useState({ isCorrect: true, correctAnswer: "Verified", explanation: "Confirmed" });')
            .replace('const [reward, setReward] = useState(null);', 'const [reward, setReward] = useState({ diamondsAwarded: 20, xpAwarded: 15 });');
        if (path.endsWith("/LessonCompletion/LessonCompletion.jsx")) return source.replace('const [user, setUser] = useState(null);', 'const [user, setUser] = useState(globalThis.phase410User);');
    }
}] });
try {
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: Completion } = await vite.ssrLoadModule("/src/components/LessonCompletion/LessonCompletion.jsx");
    const { getNpcPortraitAsset } = await vite.ssrLoadModule("/src/config/npcAssets.js");
    assert.equal(getNpcPortraitAsset("toString"), null);
    const render = (Component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Component, props)));
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[index];
        const user = { hearts: 5, completed_lessons: unit.normalLevels.map((level) => level.id), completed_npcs: [] };
        const props = { unit, unitIdx: index, zone, user, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, user) };
        const map = render(Map, props);
        assert.equal((map.match(/class="pharmacy-map-node /g) || []).length, 6);
        assert.equal((map.match(/class="pharmacy-npc-node /g) || []).length, 3);
        assert.equal((map.match(/class="segment-(?:completed|active|locked)"/g) || []).length, 8);
        assert.ok(map.includes("Sign-Off Needed"));
        const expectedOrder = [unit.levels[0].id, unit.levels[1].id, zone.npcPins[0].name, unit.levels[2].id, unit.levels[3].id];
        assert.ok(expectedOrder.every((token) => map.includes(token)));
        const signed = render(Map, { ...props, user: { ...user, completed_npcs: [zone.npcPins[2].id] } });
        assert.ok(signed.includes(`/unit/${unit.id}/mastery`));
        assert.equal(signed.includes("Sign-Off Needed"), false);
        for (const pin of zone.npcPins) {
            assert.equal(getNpcPortraitAsset(pin.id), getNpcPortraitAsset(pin.characterId));
            if (index === 0) assert.ok(getNpcPortraitAsset(pin.id).includes("npc-pharmacy-assistant"));
            const modal = render(Modal, { npcPin: pin, unit, user, isUnitUnlocked: true, zoneName: zone.zoneName, onClose: () => {} });
            assert.ok(modal.includes(`Continue to ${isNpcAvailable(pin, unit, user, true).nextLevelLabel}`));
        }
        globalThis.phase410User = user;
        const completion = render(Completion, { lesson: unit.normalLevels[4], session: { totalQuestions: 5, correctCount: 5, answers: [] } });
        assert.ok(completion.includes("Pre-Mastery Sign-Off Ready:"));
        assert.ok(completion.includes(zone.npcPins[2].name));
        assert.equal(completion.includes("CONTINUE TO NEXT LEVEL"), false);
        globalThis.phase410User = { ...user, completed_npcs: [zone.npcPins[2].id] };
        const cleared = render(Completion, { lesson: unit.normalLevels[4], session: { totalQuestions: 5, correctCount: 5, answers: [] } });
        assert.ok(cleared.includes(`href="/unit/${unit.id}/mastery"`));
        assert.equal(cleared.includes("Pre-Mastery Sign-Off Ready:"), false);
    }
} finally { await vite.close(); delete globalThis.phase410Stage; delete globalThis.phase410User; }
const mapCss = await readFile(new URL("../src/components/PharmacyMap/PharmacyMap.css", import.meta.url), "utf8");
assert.ok(mapCss.includes("left: var(--mobile-x); top: var(--mobile-y)"));
assert.ok(mapCss.includes(".pharmacy-npc-node.premastery"));
console.log("Phase 4.10 twelve checkpoints, 24 verified cases, distinct scripts/rewards, staged unlocking, sign-off/mastery replay, portrait aliases, nine-stop map and dynamic debrief/CTA checks passed.");
