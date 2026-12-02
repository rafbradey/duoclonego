import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { NPC_CASES } from "../src/data/npcCases.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { buildNpcVnScene } from "../src/services/npcService.js";
import { evaluateAnswer } from "../src/services/lessonEngine.js";
import * as scripts from "../src/data/pillyScripts.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
let spokenCount = 0;
const audit = (text) => {
    assert.equal(typeof text, "string");
    assert.ok(text.trim().length > 0 && text.length <= 120, `${text.length} characters: ${text}`);
    spokenCount++;
};
assert.equal(Object.keys(NPC_CASES).length, 12);
let caseCount = 0;
for (const definition of Object.values(NPC_CASES)) {
    for (const text of [definition.introDialogue, definition.pillyCue, ...Object.values(definition.reactions)]) audit(text);
    for (const question of definition.questions) {
        caseCount++;
        audit(question.scenario);
        audit(question.prompt);
        assert.ok(question.explanation.length > 120, "Full clinical rationale remains separate from spoken beats");
        const scene = buildNpcVnScene({ definition, question });
        for (const answer of [question.correctAnswer, "wrong-name"]) {
            const result = evaluateAnswer(question, answer);
            for (const line of [...scene.introLines, ...scene.decisionLine, ...scene.buildDebriefLines(result, { diamondsAwarded: 30, xpAwarded: 20 })]) audit(line.text);
            for (const line of scene.buildDebriefLines(result, { diamondsAwarded: 30, xpAwarded: 20 })) {
                assert.doesNotMatch(line.text, /diamonds|XP|\+30|\+20/i);
            }
        }
    }
}
assert.equal(caseCount, 24);
function auditRegistry(value) {
    if (!value || typeof value !== "object") return;
    if (Object.hasOwn(value, "text")) audit(value.text);
    for (const child of Object.values(value)) auditRegistry(child);
}
auditRegistry(scripts);
for (const zone of PHARMACY_ZONES) {
    const definitions = zone.npcPins.map((pin) => NPC_CASES[pin.id]);
    for (const key of ["introDialogue", "pillyCue"]) assert.equal(new Set(definitions.map((entry) => entry[key])).size, 3);
}
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase412-debrief-fixture", enforce: "pre",
    transform(source, id) {
        if (!id.replaceAll("\\", "/").endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return;
        return source.replace('useState("intro")', 'useState("debrief")')
            .replace('const [evaluation, setEvaluation] = useState(null);', 'const [evaluation, setEvaluation] = useState(globalThis.phase412Evaluation);')
            .replace('const [reward, setReward] = useState(null);', 'const [reward, setReward] = useState(globalThis.phase412Reward);')
            .replace('const [saving, setSaving] = useState(false);', 'const [saving, setSaving] = useState(globalThis.phase412Saving || false);')
            .replace('const [saveError, setSaveError] = useState("");', 'const [saveError, setSaveError] = useState(globalThis.phase412SaveError || "");');
    }
}] });
try {
    const { default: VN, buildDialogueTranscript } = await vite.ssrLoadModule("/src/components/VNDialogue/VNDialogueBox.jsx");
    const { default: Drawer } = await vite.ssrLoadModule("/src/components/VNDialogue/DialogueLogDrawer.jsx");
    const { default: Pilly } = await vite.ssrLoadModule("/src/components/PillyDialogue/PillyDialogueBox.jsx");
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: TallMan } = await vite.ssrLoadModule("/src/components/TallManText/TallManText.jsx");
    const { getPillyAsset } = await vite.ssrLoadModule("/src/config/pillyAssets.js");
    const render = (component, props) => renderToStaticMarkup(createElement(component, props));
    const lines = [{ text: "Check the name.", expression: "happy" }, { text: "I will hold the tray.", speakerName: "Alex", speakerRole: "Assistant", portraitSrc: null }];
    const first = buildDialogueTranscript([], lines, 0);
    assert.equal(first[0].speakerName, "Pilly");
    assert.equal(first[0].speakerRole, "Pharmacy Mentor");
    assert.equal(first[0].portraitSrc, getPillyAsset("happy"));
    assert.equal(buildDialogueTranscript([], [{ text: "Check.", portraitSrc: null }])[0].portraitSrc, null);
    assert.deepEqual(buildDialogueTranscript(first, lines, 0), first);
    const decision = { kind: "choice", speakerName: "You", speakerRole: "Pharmacy Intern", text: "traMADol", isCorrect: true };
    const history = buildDialogueTranscript([...first, decision], lines, 1);
    assert.deepEqual(history.map((entry) => entry.speakerName), ["Pilly", "You", "Pilly", "Alex"]);
    assert.deepEqual(history[1], decision);
    assert.equal(history[3].portraitSrc, null);
    assert.deepEqual(buildDialogueTranscript([decision, decision], [], -1), [decision]);
    assert.deepEqual(buildDialogueTranscript([], lines, -1), []);
    assert.equal(buildDialogueTranscript([], lines, 99).length, 2);
    assert.deepEqual(buildDialogueTranscript(), []);
    const drawer = render(Drawer, { isOpen: true, entries: history });
    for (const token of ['role="dialog"', 'aria-modal="true"', 'aria-label="Dialogue Log"', "4 lines", "vn-log-thumb", "lucide-user-round", "Your Decision", "Pharmacy Intern", "Verified", 'class="tallman-highlight"', "Alex", "Check the name.", "pilly-happy.png"]) assert.ok(drawer.includes(token), token);
    assert.ok(render(Drawer, { isOpen: true, entries: [{ ...decision, isCorrect: false }] }).includes("Review"));
    assert.ok(render(Drawer, { isOpen: true }).includes("No dialogue recorded yet."));
    assert.equal(render(Drawer, { isOpen: false, entries: history }), "");
    for (const component of [VN, Pilly]) {
        const html = render(component, { lines });
        for (const token of ["vn-log-button", "Log", "data-pilly-dialogue", "pilly-nameplate", "pilly-next-button", 'aria-expanded="false"']) assert.ok(html.includes(token), token);
        assert.equal(render(component, { lines, showLogButton: false }).includes("vn-log-button"), false);
    }
    const zone = PHARMACY_ZONES[0];
    const definition = NPC_CASES[zone.npcPins[2].id];
    const question = definition.questions[0];
    const props = { npcPin: zone.npcPins[2], zoneName: zone.zoneName, unit: allUnits[0], isUnitUnlocked: true,
        user: { completed_lessons: allUnits[0].normalLevels.map((level) => level.id) }, onClose: () => {} };
    for (const mode of ["first", "replay", "incorrect", "saving", "failure"]) {
        globalThis.phase412Evaluation = evaluateAnswer(question, mode === "incorrect" ? "wrong-name" : question.correctAnswer);
        globalThis.phase412Reward = mode === "first" || mode === "replay" ? { diamondsAwarded: 30, xpAwarded: 20, alreadyCompleted: mode === "replay" } : null;
        globalThis.phase412Saving = mode === "saving";
        globalThis.phase412SaveError = mode === "failure" ? "Network unavailable" : "";
        const html = render(Modal, props);
        for (const token of ["npc-scene-status-bar", "npc-debrief-card", "npc-status-pill", "npc-drug-pill", "npc-source-chip", "FDA / ISMP", "npc-clinical-note", globalThis.phase412Evaluation.explanation, render(TallMan, { name: question.correctAnswer })]) assert.ok(html.includes(token), `${mode}: ${token}`);
        assert.equal(html.includes("npc-encounter-steps"), false);
        if (mode === "first") for (const token of ["npc-reward-chip is-gems", "npc-reward-chip is-xp", "+30", "+20 XP"]) assert.ok(html.includes(token));
        if (mode === "replay") { assert.ok(html.includes("Practice Replay · Claimed")); assert.equal(html.includes("npc-reward-chip is-gems"), false); }
        if (mode === "incorrect") { assert.ok(html.includes("npc-no-hearts-chip")); assert.ok(html.includes("Double-Check Needed")); assert.equal(html.includes("npc-reward-chip"), false); }
        if (mode === "saving") assert.match(html, /disabled=""[^>]*>Continue to Unit Mastery/);
        if (mode === "failure") assert.ok(html.includes("Retry Saving Reward"));
    }
} finally {
    await vite.close();
    for (const key of ["phase412Evaluation", "phase412Reward", "phase412Saving", "phase412SaveError"]) delete globalThis[key];
}
for (const [path, tokens] of [
    ["src/components/VNDialogue/VNDialogueBox.css", [".vn-log-drawer", "z-index: 9040", "safe-area-inset-bottom", "prefers-reduced-motion", "scrollbar-width: thin"]],
    ["src/components/PharmacyMap/NpcEncounterModal.css", [".npc-debrief-card", ".npc-reward-chip", "npcChipPop", "safe-area-inset-bottom", "prefers-reduced-motion"]],
    ["src/components/VNDialogue/VNDialogueBox.jsx", ["if (isLogOpen || reducedMotion", "event.defaultPrevented || isLogOpen", "logButtonRef.current?.focus", "if (isLogOpen || completedRef.current)"]],
    ["src/components/VNDialogue/DialogueLogDrawer.jsx", ['window.addEventListener("keydown", handleKey, true)', "event.stopImmediatePropagation()", "previousFocus", "listRef.current.scrollHeight", "data-pilly-dialogue"]],
    ["src/components/PharmacyMap/NpcEncounterModal.jsx", ["transcript={sceneTranscript}", "setSceneTranscript([])", "buildDialogueTranscript(previous, scene.introLines", "buildDialogueTranscript(previous, scene.decisionLine", 'kind: "choice"', "submittedRef.current", "rewardPendingRef.current", "recordAnswerAnalytics", "completeNpcEncounter", "excludeQuestionId"]]
]) {
    const source = await read(path);
    for (const token of tokens) assert.ok(source.includes(token), token);
}
console.log(`Phase 4.12 passed: ${spokenCount} spoken beats audited; 12 checkpoints / 24 cases; zero stat narration; transcript ordering/deduplication; VN/Pilly log compatibility; first-assist/replay/review/save debriefs; keyboard, cleanup, and reduced-motion guards.`);
