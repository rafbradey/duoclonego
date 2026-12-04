import { normalizeMatchingPairs, generateMatchingQuestion, generateLevelContent, getAllLasaPairs } from "../src/services/questionGenerator.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import postcss from "postcss";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getAllLasaEntries, getLevels } from "../src/services/drugService.js";
import { getAllQuests } from "../src/services/questService.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getNpcCaseById } from "../src/services/npcService.js";
import { auditThemeSurfaces } from "./auditThemeSurfaces.js";
import * as sfx from "../src/utils/uiSfx.js";
import userData from "../src/data/user.json" with { type: "json" };
const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
// Matching boards must be disjoint across both columns, including overlapping LASA chains.
const assertDisjointBoard = question => {
    const left = question.pairs.map(pair => pair.left.trim().toLowerCase());
    const right = question.pairs.map(pair => pair.right.trim().toLowerCase());
    assert.equal(new Set([...left, ...right]).size, left.length + right.length, question.id || "Normalized matching board");
    assert.ok(question.pairs.length <= 4);
};
const overlappingPairs = [
    { id: "chain_a", left: "clonazePAM", right: "LORazepam" },
    { id: "chain_b", left: "cloZAPine", right: "CLONAZEPAM" },
    { id: "same", left: "predniSONE", right: "PREDNISONE" },
    { id: "reverse", left: "lorazepam", right: "clonazepam" }
];
const narrowBoard = generateMatchingQuestion(overlappingPairs);
assertDisjointBoard(narrowBoard);
assert.deepEqual(narrowBoard.pairs, [{ left: "clonazePAM", right: "LORazepam", lasaId: "chain_a" }]);
assertDisjointBoard({ pairs: normalizeMatchingPairs([
    { left: "drugA / drugB", right: "drugC ↔ drugD" },
    { left: "drugC / drugE", right: "drugF" },
    "drugG / drugH",
    { left: " drugH ", right: "drugI" }
]) });
const curriculumPairs = getAllLasaPairs();
const expandedBoard = generateMatchingQuestion(overlappingPairs, { pool: curriculumPairs });
assertDisjointBoard(expandedBoard);
assert.equal(expandedBoard.pairs.length, 4, "Broader pool fills overlapping chunks with disjoint pairs");
assert.deepEqual(generateMatchingQuestion([]).pairs, []);
for (let i = 0; i < curriculumPairs.length; i++) {
    assertDisjointBoard(generateMatchingQuestion(curriculumPairs.slice(i, i + 4)));
    assertDisjointBoard(generateMatchingQuestion(curriculumPairs.slice(i, i + 4), { pool: curriculumPairs }));
}
for (const pool of [curriculumPairs, overlappingPairs, ...Array.from({ length: 5 }, (_, index) => curriculumPairs.slice(index * 10, index * 10 + 10))]) {
    const generated = generateLevelContent({ id: "matching-regression", levelNumber: 5 }, pool);
    for (const question of generated.questions.filter(question => question.type === "matching")) assertDisjointBoard(question);
}

const rawEmoji = /💎|💡|🏆|🎨|❤️|❤|🔥/u;
assert.doesNotThrow(() => sfx.playMatchCompleteFlourish());
let made = 0, disconnected = 0; const notes = [];
class AudioMock {
    constructor() { made++; this.state = "running"; this.currentTime = 0; this.destination = {}; }
    createOscillator() { return { frequency: { setValueAtTime: (frequency, time) => notes.push({ frequency, time }), exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {}, disconnect() { disconnected++; } }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() { disconnected++; } }; }
}
globalThis.window = Object.assign(new EventTarget(), { AudioContext: AudioMock });
sfx.setSfxMuted(true); sfx.playMatchCompleteFlourish(); assert.equal(made, 0);
sfx.setSfxMuted(false); sfx.playMatchCompleteFlourish();
assert.deepEqual(notes.map((note) => note.frequency), [523.25, 659.25, 783.99, 1046.5]);
assert.deepEqual(notes.map((note) => Math.round(note.time * 100)), [0, 7, 14, 21]);
sfx.playNavTapSound(); assert.equal(made, 1, "Flourish reuses the shared UI context");
sfx.setSfxMuted(true); assert.ok(disconnected >= 10, "Muting releases flourish and navigation nodes");
for (const Mode of [class { constructor() { throw Error("Unavailable"); } }, class extends AudioMock { constructor() { super(); this.state = "suspended"; } resume() { return Promise.reject(Error("Autoplay denied")); } }]) {
    globalThis.window = Object.assign(new EventTarget(), { AudioContext: Mode }); sfx.setSfxMuted(false);
    assert.doesNotThrow(() => sfx.playMatchCompleteFlourish()); await Promise.resolve(); await Promise.resolve();
}
delete globalThis.window;
const fullUser = { ...userData[0], id: "phase421-review", display_name: "Clinical Intern", username: "intern", diamonds: 321, hearts: 4, streak: 7,
    completed_lessons: allUnits.flatMap((unit) => unit.levels.map((level) => level.id)), completed_npcs: PHARMACY_ZONES.flatMap((zone) => zone.npcPins.map((pin) => pin.id)),
    level_stars: Object.fromEntries(allUnits.flatMap((unit) => unit.levels.map((level) => [level.id, 4]))), has_completed_onboarding: true,
    seen_guides: { learn: true, shop: true, practice_hub: true, quests_board: true, profile_analytics: true } };
globalThis.phase421User = fullUser;
globalThis.phase421Entries = await getAllLasaEntries(); globalThis.phase421Levels = await getLevels();
globalThis.phase421Recent = getAllQuests(fullUser).progression[0].rewardKey;
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase421-ui-fixtures", enforce: "pre",
    resolveId(source) {
        if (source.endsWith("/context/AuthContext.jsx")) return "\0phase421-auth";
        if (source.endsWith("/hooks/useTransientFeedback.js")) return "\0phase421-feedback";
    },
    load(id) {
        if (id === "\0phase421-auth") return "export const useAuth=()=>({user:globalThis.phase421User,signOut:()=>{}});";
        if (id === "\0phase421-feedback") return "export default ()=>[globalThis.phase421Recent,()=>{}];";
    },
    transform(source, id) {
        const file = id.replaceAll("\\", "/");
        if (file.includes("phase421-harness")) return source.replace('import { useState, useMemo, useRef, useEffect } from "react";', 'const useState=(...a)=>globalThis.phase421Hooks.useState(...a),useMemo=(...a)=>globalThis.phase421Hooks.useMemo(...a),useRef=(...a)=>globalThis.phase421Hooks.useRef(...a),useEffect=(...a)=>globalThis.phase421Hooks.useEffect(...a);');
        if (file.endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return source.replace('useState("intro")', 'useState(globalThis.phase421NpcStage || "intro")');
        if (["/Layout/AppLayout.jsx", "/RightInfoBar/RightInfoBar.jsx", "/Practice/Practice.jsx", "/Shop/Shop.jsx", "/Quests/Quests.jsx", "/LessonCompletion/LessonCompletion.jsx"].some((suffix) => file.endsWith(suffix))) return source
            .replace("const [user, setUser] = useState(null);", "const [user, setUser] = useState(globalThis.phase421User);")
            .replace("const [loading, setLoading] = useState(true);", "const [loading, setLoading] = useState(false);")
            .replace("const [lasaPairs, setLasaPairs] = useState([]);", "const [lasaPairs, setLasaPairs] = useState(globalThis.phase421Entries);")
            .replace("const [levels, setLevels] = useState([]);", "const [levels, setLevels] = useState(globalThis.phase421Levels);")
            .replace("const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);", "const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(Boolean(globalThis.phase421Desktop));")
            .replace("const [isMobileQuestsOpen, setIsMobileQuestsOpen] = useState(false);", "const [isMobileQuestsOpen, setIsMobileQuestsOpen] = useState(Boolean(globalThis.phase421Mobile));")
            .replace('const [questNotice, setQuestNotice] = useState("");', 'const [questNotice, setQuestNotice] = useState("Rotation complete: Claimed +20 Diamonds and +15 XP!");');
    }
}] });
const render = (Component, props = {}, route = "/learn") => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [route] }, createElement(Component, props)));
const checkChrome = (html, label) => { assert.ok(!rawEmoji.test(html), `${label}: raw decorative emoji`); assert.ok(html.includes("data-app-icon="), `${label}: bespoke icon`); };
try {
    const { AppIcon, APP_ICON_NAMES, hasAppIcon } = await vite.ssrLoadModule("/src/components/icons/index.js");
    assert.equal(APP_ICON_NAMES.length, 25);
    for (const name of APP_ICON_NAMES) for (const filled of [false, true]) {
        const html = renderToStaticMarkup(createElement(AppIcon, { name, filled }));
        for (const token of ['<svg', 'viewBox="0 0 24 24"', `data-app-icon="${name}"`, 'aria-hidden="true"', 'focusable="false"']) assert.ok(html.includes(token), token);
        assert.ok(!html.includes('role="img"'));
        const labeled = renderToStaticMarkup(createElement(AppIcon, { name, title: "Clinical symbol" }));
        assert.ok(labeled.includes('role="img"') && labeled.includes('aria-label="Clinical symbol"'));
        assert.ok(!labeled.includes('aria-hidden="true"'));
    }
    for (const bad of ["__proto__", "constructor", "missing", null]) {
        assert.equal(hasAppIcon(bad), false); assert.ok(renderToStaticMarkup(createElement(AppIcon, { name: bad })).includes('data-app-icon="xp"'));
    }
    // Visual polish: both APIs select silver Platinum, without changing gold or empty wells.
    for (const prop of [{ tone: "platinum" }, { tier: "platinum" }, { tone: "gold", tier: "platinum" }]) {
        const html = renderToStaticMarkup(createElement(AppIcon, { name: "star", filled: true, ...prop }));
        for (const token of ['data-star-tier="platinum"', '#F8FAFC', '#BAE6FD', '#38BDF8', '#334155', 'offset="52%"', '#FFFFFF']) assert.ok(html.includes(token), token);
        assert.ok(!html.includes('tier="platinum" tone='));
    }
    const gold = renderToStaticMarkup(createElement(AppIcon, { name: "star", filled: true, tone: "gold" }));
    for (const token of ['data-star-tier="gold"', '#fff499', '#ffc928', '#e08100']) assert.ok(gold.includes(token), token);
    assert.ok(!renderToStaticMarkup(createElement(AppIcon, { name: "star", tone: "platinum" })).includes("data-star-tier="));
    const shared = renderToStaticMarkup(createElement("div", null, [0, 1].map((key) => createElement(AppIcon, { key, name: "star", filled: true, tier: "platinum" }))));
    const gradientIds = [...shared.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(gradientIds).size, gradientIds.length, "Gradient IDs remain unique per instance");
    const { default: IconText } = await vite.ssrLoadModule("/src/components/icons/IconText.jsx");
    const adapted = renderToStaticMarkup(createElement(IconText, { rewards: true }, "__proto__ 💎 ❤️ 🔥 🏆 💡 🎨 +20 Diamonds and +15 XP"));
    checkChrome(adapted, "legacy text adapter"); assert.ok(adapted.includes("__proto__")); assert.equal((adapted.match(/quest-reward-chip/g) || []).length, 2);
    const { default: Sidebar } = await vite.ssrLoadModule("/src/components/Sidebar/Sidebar.jsx");
    for (const [index, unit] of allUnits.entries()) {
        const html = render(Sidebar, {}, `/learn#${unit.levels[0].id}`); checkChrome(html, "Sidebar");
        assert.ok(html.includes("ZONE ROUTE")); assert.equal((html.match(/data-sidebar-level-id=/g) || []).length, 6); assert.equal((html.match(/data-sidebar-npc-id=/g) || []).length, 3);
        assert.ok(html.includes(`data-sidebar-level-id="${unit.levels[0].id}"`));
        for (const name of ["learn", "practice", "quests", "shop", "profile", "check-seal"]) assert.ok(html.includes(`data-app-icon="${name}"`), `${index}: ${name}`);
    }
    for (const path of ["MobileNav/MobileNav", "RightInfoBar/RightInfoBar", "Layout/AppLayout"]) {
        const { default: Component } = await vite.ssrLoadModule(`/src/components/${path}.jsx`);
        for (const mobile of [false, true]) {
            globalThis.phase421Desktop = !mobile; globalThis.phase421Mobile = mobile;
            const html = render(Component); checkChrome(html, path);
            if (path.includes("AppLayout")) for (const token of ["drawer-claim-pop", "hud-quest-notice", "quest-reward-chip", 'data-app-icon="diamond"', 'data-app-icon="xp"']) assert.ok(html.includes(token), token);
        }
    }
    for (const name of ["Practice", "Quests", "Shop", "Profile"]) {
        const { default: Page } = await vite.ssrLoadModule(`/src/pages/${name}/${name}.jsx`);
        const html = render(Page, {}, `/${name.toLowerCase()}`); checkChrome(html, name);
        assert.ok(html.includes(`data-app-icon="${name.toLowerCase()}"`));
        if (name === "Profile") assert.equal((html.match(/data-stage-id=/g) || []).length, 24);
        if (name === "Quests") assert.ok(html.includes("drawer-claim-pop"));
    }
    const question = { ...getNpcCaseById(PHARMACY_ZONES[0].npcPins[0].id).questions[0] };
    for (const [path, props] of [
        ["FeedbackDrawer/FeedbackDrawer", { question, evaluation: { isCorrect: true, riskSummary: "Confirm the full medication name." }, onContinue() {} }],
        ["QuestionCard/QuestionInfoModal", { question, onClose() {} }],
        ["GuidebookModal/GuidebookModal", { isOpen: true, levelId: 1, onClose() {} }],
        ["UnitDescriptionModal/UnitDescriptionModal", { isOpen: true, unit: allUnits[0], onClose() {} }],
        ["OutOfHeartsModal/OutOfHeartsModal", { onClose() {} }],
        ["LessonCompletion/LessonCompletion", { lesson: allUnits[0].levels[5], session: { correctCount: 6, totalQuestions: 6, answers: [], startedAt: Date.now() - 11000, completedAt: Date.now() } }],
        ["AudioPronounceButton/AudioPronounceButton", { drug: "bupropion" }],
        ["QuestionCard/SoundAlikeQuestion", { question: { ...question, type: "sound_alike", choices: ["DOPamine", "DOBUTamine"] }, onSelect() {} }],
        ["VNDialogue/VNDialogueBox", { lines: [{ text: "Clinical handoff." }] }],
        ["VNDialogue/DialogueLogDrawer", { isOpen: true, entries: [{ speakerName: "Pilly", text: "Check the full name." }], onClose() {} }]
    ]) {
        const { default: Component } = await vite.ssrLoadModule(`/src/components/${path}.jsx`); checkChrome(render(Component, props), path);
    }
    const { default: PharmacyMap } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { default: Npc } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: Popover, buildNpcPreviewModel, buildStagePreviewModel } = await vite.ssrLoadModule("/src/components/PharmacyMap/NodePreviewPopover.jsx");
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[index];
        checkChrome(render(PharmacyMap, { unit, unitIdx: index, zone, user: fullUser, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, fullUser) }), "Map");
        for (const stage of ["intro", "decision"]) { globalThis.phase421NpcStage = stage; checkChrome(render(Npc, { npcPin: zone.npcPins[0], unit, zoneName: zone.zoneName, user: fullUser, isUnitUnlocked: true, onClose() {} }), "NPC"); }
        const model = buildNpcPreviewModel({ pin: zone.npcPins[0], availability: { available: true }, caseDef: getNpcCaseById(zone.npcPins[0].id) });
        assert.ok(rawEmoji.test(model.rewardText), "Legacy model contract retained"); checkChrome(render(Popover, { model }), "NPC preview");
        checkChrome(render(Popover, { model: buildStagePreviewModel({ level: unit.levels[0], unlocked: true, stars: 3 }) }), "Stage preview");
    }
    // Completed world-map circles are flat checks, active normals flat stars; locks/capstones stay bespoke.
    const unit = allUnits[0], zone = PHARMACY_ZONES[0];
    const circle = (html, id) => html.slice(html.indexOf(`id="${id}"`)).match(/class="pharmacy-node-circle"[\s\S]*?<\/(?:a|button)>/)[0];
    const mapProps = (user) => ({ unit, unitIdx: 0, zone, user, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, user) });
    const freshUser = { ...fullUser, completed_lessons: [], completed_npcs: [], level_stars: {} };
    const activeMap = render(PharmacyMap, { ...mapProps(freshUser), activeProgressionQuests: [{ id: "storage_stages_1_3", title: "Route quest" }] });
    for (const token of ['pharmacy-node-star-glyph', 'stroke-width="2.2"', 'stroke="#ffffff"', 'fill="none"']) assert.ok(circle(activeMap, unit.levels[0].id).includes(token));
    assert.match(activeMap, /pharmacy-node-quest[\s\S]*?lucide-compass/);
    const completedMap = render(PharmacyMap, mapProps(fullUser));
    const completedCircle = circle(completedMap, unit.levels[0].id);
    for (const token of ['pharmacy-node-check-glyph', 'stroke-width="2.75"', 'stroke="#ffffff"']) assert.ok(completedCircle.includes(token));
    assert.ok(!completedCircle.includes('data-app-icon="check-seal"'));
    const badge = (html) => html.match(/class="pharmacy-star-badge[^>]*>[\s\S]*?<\/span>/)[0];
    assert.equal((badge(completedMap).match(/data-star-tier="platinum"/g) || []).length, 3);
    const partialUser = { ...fullUser, level_stars: { ...fullUser.level_stars, [unit.levels[0].id]: 3 } };
    const partialBadge = badge(render(PharmacyMap, mapProps(partialUser)));
    assert.equal((partialBadge.match(/data-star-tier="gold"/g) || []).length, 3); assert.ok(!partialBadge.includes('data-star-tier="platinum"'));
    const readyUser = { ...fullUser, completed_lessons: fullUser.completed_lessons.filter((id) => id !== unit.levels[5].id), level_stars: { ...fullUser.level_stars, [unit.levels[5].id]: 0 } };
    assert.ok(circle(render(PharmacyMap, mapProps(readyUser)), unit.levels[5].id).includes('data-app-icon="trophy"'));
    const { default: Completion } = await vite.ssrLoadModule("/src/components/LessonCompletion/LessonCompletion.jsx");
    for (const [correctCount, tier, count] of [[6, "platinum", 3], [4, "gold", 2]]) {
        const html = render(Completion, { lesson: unit.levels[0], session: { correctCount, totalQuestions: 6, answers: [], startedAt: 1000, completedAt: 12000 } });
        assert.equal((html.match(new RegExp(`data-star-tier="${tier}"`, "g")) || []).length, count);
        if (tier === "gold") assert.ok(!html.includes('data-star-tier="platinum"'));
    }
    // Real transition handlers with deterministic hooks/timers; no DOM-test dependency.
    let cursor = 0, timerId = 0; const slots = [], timers = new Map(), effects = [], cleanups = [], answers = [];
    globalThis.phase421Hooks = {
        useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial; return [slots[i], (v) => { slots[i] = typeof v === "function" ? v(slots[i]) : v; }]; },
        useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
        useMemo(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((d, j) => d !== slots[i].deps[j])) slots[i] = { value: fn(), deps }; return slots[i].value; },
        useEffect(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((d, j) => d !== slots[i][j])) { slots[i] = deps; effects.push(() => { cleanups[i]?.(); cleanups[i] = fn(); }); } }
    };
    const { default: Matching } = await vite.ssrLoadModule("/src/components/QuestionCard/MatchingQuestion.jsx?phase421-harness");
    const pairs = [{ left: "DOPamine", right: "DOBUTamine" }, { left: "hydrALAZINE", right: "hydrOXYzine" }, { left: "predniSONE", right: "prednisoLONE" }, { left: "buPROPion", right: "busPIRone" }];
    const props = { question: { id: "flourish", pairs }, onSelect: (answer) => answers.push(JSON.parse(answer)) };
    const originalSet = globalThis.setTimeout, originalClear = globalThis.clearTimeout;
    const find = (node, predicate) => Array.isArray(node) ? node.flatMap((child) => find(child, predicate)) : !isValidElement(node) ? [] : [...(predicate(node) ? [node] : []), ...find(node.props.children, predicate)];
    try {
        globalThis.setTimeout = (fn) => { timers.set(++timerId, fn); return timerId; }; globalThis.clearTimeout = (id) => timers.delete(id);
        globalThis.window = Object.assign(new EventTarget(), { AudioContext: AudioMock });
        const renderRound = () => { cursor = 0; const outer = Matching(props), tree = outer.type(outer.props); while (effects.length) effects.shift()(); return tree; };
        const click = (name) => find(renderRound(), (node) => node.type === "button" && node.props["aria-label"]?.startsWith(name))[0].props.onClick();
        click(pairs[0].left); click(pairs[1].right);
        assert.equal(find(renderRound(), (node) => node.props.className?.includes("wrong animate-shake")).length, 2);
        for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
        notes.length = 0;
        for (const pair of pairs) { click(pair.left); click(pair.right); }
        assert.equal(notes.length, 14, "4 selects + 3 intermediate two-note matches + one four-note flourish");
        assert.deepEqual(notes.slice(-4).map((note) => note.frequency), [523.25, 659.25, 783.99, 1046.5]); assert.equal(answers.length, 1);
        click(pairs[0].left); assert.equal(answers.length, 1); assert.equal(notes.length, 14);
        cleanups.forEach((fn) => fn?.()); assert.equal(timers.size, 0);
        sfx.setSfxMuted(true);
    } finally { globalThis.setTimeout = originalSet; globalThis.clearTimeout = originalClear; delete globalThis.window; sfx.setSfxMuted(false); }
} finally {
    await vite.close(); for (const key of ["phase421User", "phase421Entries", "phase421Levels", "phase421Recent", "phase421Desktop", "phase421Mobile", "phase421NpcStage", "phase421Hooks"]) delete globalThis[key];
}
const animationCss = postcss.parse(await read("src/styles/animations.css"));
let inFlow = false;
animationCss.walkRules((rule) => { if (rule.selector?.includes(".ui-floating-reward")) { for (const decl of rule.nodes.filter((node) => node.type === "decl")) assert.ok(!(decl.prop === "top" && decl.value.startsWith("-")), "No negative reward offset"); if (rule.nodes.some((decl) => decl.prop === "position" && decl.value === "static")) inFlow = true; } });
assert.ok(inFlow);
for (const [file, tokens] of [
    ["src/components/Layout/AppLayout.css", [".hud-quest-notice", "flex-wrap: wrap", "max-width: 100%", "overflow-wrap: anywhere", ".drawer-claim-pop"]],
    ["src/styles/animations.css", [".quest-reward-chip", "white-space: nowrap", "flex-shrink: 0", "prefers-reduced-motion", ".drawer-claim-pop.ui-floating-reward { color: var(--vn-theme-on-primary); }"]],
    ["src/components/QuestionCard/MatchingQuestion.jsx", ["playMatchCompleteFlourish()", 'name="check-seal"', "wrong animate-shake"]]
]) for (const token of tokens) assert.ok((await read(file)).includes(token), `${file}: ${token}`);
const popoverCss = postcss.parse(await read("src/components/PharmacyMap/NodePreviewPopover.css"));
const declarations = (selector) => Object.fromEntries(popoverCss.nodes.filter((node) => node.type === "rule" && node.selector === selector).flatMap((rule) => rule.nodes.filter((node) => node.type === "decl").map((decl) => [decl.prop, decl.value])));
const cta = declarations(".node-popover-cta.duo-button");
for (const [key, value] of Object.entries({ display: "flex", "align-items": "center", "justify-content": "center", width: "100%", "max-width": "100%", "box-sizing": "border-box", padding: "12px 16px", "text-align": "center", "white-space": "normal", "box-shadow": "0 3px 0 var(--vn-theme-shadow)" })) assert.equal(cta[key], value);
for (const selector of [".node-preview-popover", ".node-popover-content"]) { const css = declarations(selector); assert.equal(css["box-sizing"], "border-box"); assert.equal(css["overflow-x"], "hidden"); }
assert.equal(declarations(".node-popover-content")["padding-bottom"], "4px");
assert.deepEqual((await auditThemeSurfaces()).unreviewed, []);
console.log("Phase 4.21 passed: 25 accessible bespoke icons; emoji-free navigation/HUD/maps/VN/modals/hubs; all-zone nine-stop route; mute-safe shared four-note flourish and one-time matching completion; in-flow wrapping quest rewards/notices; zero unreviewed theme literals.");
