import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getNpcCaseById, isNpcAvailable, buildNpcVnScene } from "../src/services/npcService.js";
import { evaluateAnswer } from "../src/services/lessonEngine.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
for (const [index, zone] of PHARMACY_ZONES.entries()) {
    const unit = allUnits[index];
    assert.equal(zone.nodePositions.length, 6);
    assert.equal(zone.npcPin.pathInsertAfterIndex, 1);
    assert.equal(zone.npcPin.unlockAfterLevelIndex, 2);
    for (let count = 0; count <= 3; count++) {
        const completed_lessons = unit.normalLevels.slice(0, count).map((level) => level.id);
        const state = isNpcAvailable(zone.npcPin, unit, { completed_lessons }, true);
        assert.equal(state.available, count >= 2);
        assert.equal(state.requiredStageNumber, 2);
        assert.equal(state.prerequisiteLevelId, unit.levels[1].id);
        assert.equal(state.nextLevelId, unit.levels[2].id);
        assert.equal(state.statusLabel, count >= 2 ? "Checkpoint A" : "Unlocks after Stage 2");
        assert.equal(isNpcAvailable(zone.npcPin, unit, { completed_lessons }, false).available, false);
        assert.equal(isNpcAvailable(zone.npcPin, unit, { completed_lessons: completed_lessons.map((id) => id.replace("level_", "lesson_")) }, true).available, count >= 2);
    }
    const definition = getNpcCaseById(zone.npcPin.id);
    for (const question of definition.questions) {
        const scene = buildNpcVnScene({ definition, question, accentColor: zone.accentColor });
        assert.equal(scene.introLines.length, 3);
        assert.equal(scene.introLines[0].text, definition.introDialogue);
        assert.equal(scene.introLines[1].text, question.scenario);
        assert.equal(scene.introLines[2].speakerName, "Pilly");
        assert.equal(scene.introLines[2].text, definition.pillyCue);
        assert.equal(scene.decisionLine[0].text, question.prompt);
        for (const answer of [question.correctAnswer, "wrong-name"]) {
            const evaluation = evaluateAnswer(question, answer);
            const debrief = scene.buildDebriefLines(evaluation, { diamondsAwarded: 35, xpAwarded: 20 });
            assert.equal(debrief.length, 2);
            assert.equal(debrief[0].speakerName, definition.name.split(" (")[0]);
            assert.equal(debrief[1].speakerName, "Pilly");
            assert.equal(debrief[1].expression, evaluation.isCorrect ? "happy" : "warning");
            assert.ok(debrief[1].text.length <= 120);
            assert.doesNotMatch(debrief[1].text, /diamonds|XP|\+35|\+20/);
            assert.equal(JSON.stringify(debrief).includes("icon-energy"), false);
        }
    }
}
assert.equal(isNpcAvailable(null, null, null, true).available, false);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase49-scene-state-fixture", enforce: "pre",
    transform(source, id) {
        if (!id.replaceAll("\\", "/").endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return;
        return source.replace('useState("intro")', 'useState(globalThis.phase49Stage || "intro")')
            .replace('const [evaluation, setEvaluation] = useState(null);', 'const [evaluation, setEvaluation] = useState(globalThis.phase49Evaluation || null);')
            .replace('const [reward, setReward] = useState(null);', 'const [reward, setReward] = useState(globalThis.phase49Reward || null);')
            .replace('const [saveError, setSaveError] = useState("");', 'const [saveError, setSaveError] = useState(globalThis.phase49SaveError || "");');
    }
}] });
try {
    const { default: VN } = await vite.ssrLoadModule("/src/components/VNDialogue/VNDialogueBox.jsx");
    const { default: Pilly } = await vite.ssrLoadModule("/src/components/PillyDialogue/PillyDialogueBox.jsx");
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: TallMan } = await vite.ssrLoadModule("/src/components/TallManText/TallManText.jsx");
    const render = (component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component, props)));
    const custom = render(VN, { sceneMode: true, lines: [{ text: "Verify this handoff.", speakerName: "Sam", speakerRole: "Nurse", portraitSrc: null, accentColor: "#488bd6" }], choices: [{ value: "a", label: "Choice A", selected: true }, { value: "b", label: "Choice B" }] });
    for (const token of ["data-vn-scene", "Sam", "Nurse", "vn-fallback-portrait", 'role="radiogroup"', 'role="radio"', 'aria-checked="true"', "#488bd6"]) assert.ok(custom.includes(token), token);
    assert.equal(custom.includes("<img"), false);
    const pilly = render(Pilly, { lines: [{ text: "Ready to rotate.", expression: "happy" }], allowSkip: true });
    for (const token of ["data-pilly-dialogue", "pilly-dialogue-box", "pilly-nameplate", "pilly-portrait", "pilly-next-button", "pilly-skip-button", "pilly-happy.png"]) assert.ok(pilly.includes(token));
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[index];
        const user = { completed_lessons: unit.levels.slice(0, 3).map((level) => level.id), completed_npcs: [] };
        const props = { unit, unitIdx: index, zone, user, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, user) };
        const active = render(Map, props);
        assert.ok(active.includes('pharmacy-npc-node active'));
        assert.ok(active.includes("Checkpoint A"));
        assert.equal((active.match(/class="segment-completed"/g) || []).length, 3);
        assert.ok(active.indexOf(`id="${unit.levels[1].id}"`) < active.indexOf("pharmacy-npc-node active"));
        assert.ok(active.indexOf("pharmacy-npc-node active") < active.indexOf(`id="${unit.levels[2].id}"`));
        const assisted = render(Map, { ...props, user: { ...user, completed_npcs: [zone.npcPin.id] } });
        assert.ok(assisted.includes("pharmacy-npc-node completed"));
        assert.ok(assisted.includes("Assisted · Replay"));
        assert.equal((assisted.match(/class="segment-completed"/g) || []).length, 3);
        const locked = render(Map, { ...props, user: {} });
        assert.match(locked, /pharmacy-npc-node locked[\s\S]*?aria-disabled="true"/);
        assert.ok(locked.includes("Unlocks after Stage 2"));
        const modalProps = { npcPin: zone.npcPin, zoneName: zone.zoneName, zoneAccent: zone.accentColor, unit, user, isUnitUnlocked: true, onClose: () => {} };
        globalThis.phase49Stage = "intro";
        const intro = render(Modal, modalProps);
        for (const token of ["data-vn-scene", "pilly-nameplate", "npc-scene-status-bar", "npc-phase-dots", "vn-log-button", getNpcCaseById(zone.npcPin.id).introDialogue]) assert.ok(intro.includes(token));
        if (index === 0) assert.ok(intro.includes("npc-pharmacy-assistant"));
        else assert.ok(intro.includes("vn-fallback-portrait"));
        assert.ok(render(Modal, { ...modalProps, isUnitUnlocked: false }).includes("Encounter locked"));
        globalThis.phase49Stage = "decision";
        const decision = render(Modal, modalProps);
        if (index === 1) assert.ok(decision.includes("Medication handoff context") && decision.includes("<input"));
        else assert.equal((decision.match(/role="radio"/g) || []).length, 4);
        if (index === 2) assert.ok(decision.includes("Simulated Prescription Order"));
        if (index === 3) assert.ok(decision.includes("Spoken medication read-back"));
        globalThis.phase49Stage = "debrief";
        const question = getNpcCaseById(zone.npcPin.id).questions[0];
        globalThis.phase49Evaluation = evaluateAnswer(question, question.correctAnswer);
        globalThis.phase49SaveError = "Network unavailable";
        assert.ok(render(Modal, modalProps).includes("Retry Saving Reward"));
        globalThis.phase49SaveError = "";
        globalThis.phase49Reward = { diamondsAwarded: 35, xpAwarded: 20, alreadyCompleted: false };
        const debrief = render(Modal, modalProps);
        for (const token of ["Continue to Stage 3", "npc-debrief-card", "npc-drug-pill", "FDA / ISMP", "npc-reward-chip", "+35", "+20 XP", globalThis.phase49Evaluation.explanation]) assert.ok(debrief.includes(token), token);
        assert.ok(debrief.includes(renderToStaticMarkup(createElement(TallMan, { name: globalThis.phase49Evaluation.correctAnswer }))));
        globalThis.phase49Evaluation = null;
        globalThis.phase49Reward = null;
    }
} finally {
    await vite.close();
    for (const key of ["phase49Stage", "phase49Evaluation", "phase49Reward", "phase49SaveError"]) delete globalThis[key];
}
const mapCss = await read("src/components/PharmacyMap/PharmacyMap.css");
const vnCss = await read("src/components/VNDialogue/VNDialogueBox.css");
for (const token of ["100dvh", "safe-area-inset-bottom", "prefers-reduced-motion"]) assert.ok(vnCss.includes(token));
for (const token of ["left: var(--mobile-x); top: var(--mobile-y)", "prefers-reduced-motion", "pharmacy-npc-pulse"]) assert.ok(mapCss.includes(token));
const source = await read("src/components/PharmacyMap/NpcEncounterModal.jsx");
for (const token of ["submittedRef.current", "rewardPendingRef.current", "completeNpcEncounter", "recordAnswerAnalytics", "stopSpeech()", "previousOverflow", "previousFocus", "excludeQuestionId"]) assert.ok(source.includes(token));
assert.equal(source.includes("deductHeart"), false);
console.log("Phase 4.9 Checkpoint gating, multi-speaker scripts, shared VN/Pilly markup, nine-stop map states, all decision artifacts, save retry, and cleanup guards passed.");
