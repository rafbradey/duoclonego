import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getPendingPostLevelNpcPin } from "../src/services/npcService.js";
import { buildStageIntroScene } from "../src/data/stageIntros.js";
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
let introCount = 0;
for (const [i, unit] of allUnits.entries()) {
    const zone = PHARMACY_ZONES[i];
    for (const [index, level] of unit.levels.entries()) {
        const user = { completed_lessons: unit.normalLevels.slice(0, index).map((item) => item.id), completed_npcs: [] };
        const expected = ({ 1: zone.npcPins[0], 3: zone.npcPins[1], 4: zone.npcPins[2] })[index] || null;
        assert.equal(getPendingPostLevelNpcPin(unit, level.id, user), expected);
        assert.equal(getPendingPostLevelNpcPin(unit, level.id.replace(/^level_/, "lesson_"), user), expected);
        if (expected) {
            assert.equal(getPendingPostLevelNpcPin(unit, level.id, { ...user, completed_npcs: [expected.id] }), null);
            assert.equal(getPendingPostLevelNpcPin(unit, level.id, { completed_lessons: [] }), null);
        }
        const scene = buildStageIntroScene({ lesson: level, unit, zone });
        assert.equal(scene.lines.length, index === 5 ? 3 : 2);
        assert.ok(scene.badgeText.includes(index === 5 ? "Unit Mastery" : `Stage ${index + 1}`));
        assert.equal(scene.stageCast.right.npcId, zone.npcPin.id);
        for (const line of scene.lines) assert.ok(line.text.length > 0 && line.text.length <= 120, line.text);
        introCount++;
    }
    assert.equal(buildStageIntroScene({ lesson: { isPractice: true }, unit, zone }), null);
}
assert.equal(introCount, 24);
assert.equal(buildStageIntroScene(), null);
assert.equal(getPendingPostLevelNpcPin(null, "practice", {}), null);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase417-completion-fixture", enforce: "pre",
    transform(source, id) {
        if (id.replaceAll("\\", "/").endsWith("/LessonCompletion/LessonCompletion.jsx")) return source.replace('const [user, setUser] = useState(null);', 'const [user, setUser] = useState(globalThis.phase417User);');
    }
}] });
try {
    const { default: TallMan } = await vite.ssrLoadModule("/src/components/QuestionCard/TallManQuestion.jsx");
    const { default: Portrait } = await vite.ssrLoadModule("/src/components/VNDialogue/NpcPortraitArt.jsx");
    const { default: VN } = await vite.ssrLoadModule("/src/components/VNDialogue/VNDialogueBox.jsx");
    const { default: Completion } = await vite.ssrLoadModule("/src/components/LessonCompletion/LessonCompletion.jsx");
    const render = (Component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Component, props)));
    const question = { id: "inline", standardName: "hydralazine", prefix: "hydr", expectedSegment: "ALAZ", suffix: "ine" };
    for (const compact of [false, true]) {
        const html = render(TallMan, { question, selectedAnswer: "alaz", compact });
        for (const token of ["tm-guided-frame", "tm-prefix", "tm-suffix", "--tm-seg-len:4", "ALAZ", "tm-preview-value"]) assert.ok(html.includes(token), token);
        assert.ok(html.includes("tm-focal-card") && html.includes("tm-guided-frame"));
        assert.equal(html.includes('size="15"'), false);
    }
    for (const [i, zone] of PHARMACY_ZONES.entries()) {
        const portrait = render(Portrait, { npcId: zone.npcPins[2].id, alt: zone.npcPin.name });
        if (i === 0) assert.ok(portrait.includes("npc-pharmacy-assistant") && portrait.includes("<img"));
        else assert.ok(portrait.includes("<img") && portrait.includes(["", "npc-nurse", "npc-fellow-pharmacist", "npc-patient"][i]));
        const unit = allUnits[i];
        const scene = buildStageIntroScene({ lesson: unit.levels[0], unit, zone });
        for (const speaker of ["Pilly", scene.stageCast.right.speakerName]) {
            const html = render(VN, { sceneMode: true, stageCast: scene.stageCast, lines: [{ speakerName: speaker, text: "Ready." }] });
            assert.ok(html.includes("vn-dual-stage"));
            assert.ok(html.includes(`slot-${speaker === "Pilly" ? "left" : "right"} is-speaking`));
            assert.ok(html.includes(`slot-${speaker === "Pilly" ? "right" : "left"} is-listening`));
            assert.equal(html.includes('class="pilly-portrait'), false);
        }
        for (const index of [1, 3, 4]) {
            const level = unit.normalLevels[index], pin = zone.npcPins.find((item) => item.pathInsertAfterIndex === index);
            const user = { hearts: 5, completed_lessons: unit.normalLevels.slice(0, index + 1).map((item) => item.id), completed_npcs: [] };
            globalThis.phase417User = user;
            const html = render(Completion, { lesson: level, session: { totalQuestions: 5, correctCount: 5, answers: [] } });
            assert.ok(html.includes(`href="/learn#npc_${pin.id}"`) && html.includes("MEET "));
            assert.ok(html.includes(index === 4 ? "Pre-Mastery Sign-Off Ready:" : "NPC Checkpoint Unlocked:"));
            globalThis.phase417User = { ...user, hearts: 0 };
            const depleted = render(Completion, { lesson: level, session: { totalQuestions: 5, correctCount: 5, answers: [] } });
            assert.ok(depleted.includes('href="/practice?mode=mistakes"') && depleted.includes("RESTORE HEARTS IN PRACTICE HUB"));
            globalThis.phase417User = { ...user, completed_npcs: [pin.id] };
            assert.ok(render(Completion, { lesson: level, session: { totalQuestions: 5, correctCount: 5, answers: [] } }).includes("CONTINUE TO NEXT LEVEL"));
        }
    }
    const fallback = render(Portrait, { npcId: "unknown_npc", alt: "Unknown mentor" });
    assert.ok(fallback.includes("<svg") && fallback.includes("vn-fallback-portrait") && fallback.includes("Unknown mentor"));
    const legacy = render(VN, { lines: [{ text: "Hello!" }] });
    assert.ok(legacy.includes('class="pilly-portrait') && !legacy.includes("vn-dual-stage"));
} finally { await vite.close(); delete globalThis.phase417User; }
const css = await read("src/components/QuestionCard/TallManQuestion.css");
assert.match(css, /\.tm-guided-frame\s*\{[^}]*display: inline-flex;[^}]*flex-wrap: nowrap;/);
assert.ok(!css.includes("#1c1c1e") && !css.includes("#2c2c2e"));
const vnCss = await read("src/components/VNDialogue/VNDialogueBox.css");
for (const token of [".vn-dual-stage", ".is-speaking", ".is-listening", "prefers-reduced-motion", "24vw", "saturate(.75)"]) assert.ok(vnCss.includes(token));
const lessonSource = await read("src/pages/Lesson/LessonSession.jsx");
for (const token of ["modalOpen: guideModalOpen || stageIntroActive", "if (stageIntroActive) return;", "if (modeGuideActive || !selectedAnswer", "if (stageIntroActive) return; if (!modeGuideActive) setSelectedAnswer", "onSkip={() => setIntroDismissedKey(currentLessonKey)}", "onClose={() => setIntroDismissedKey(currentLessonKey)}", "inert={stageIntroActive || modeGuideActive}"]) assert.ok(lessonSource.includes(token), token);
console.log("Phase 4.17 inline/compact Tall Man, all-zone checkpoint handoffs and remediation precedence, PNG/SVG dual-speaker stage, 24 short stage intros and guide collision guards passed.");
