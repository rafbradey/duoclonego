import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import * as sfx from "../src/utils/uiSfx.js";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { resolveZoneRouteUnit, publishActiveZone, resetActiveZone, getActiveZoneSnapshot, getServerZoneSnapshot, subscribeActiveZone } from "../src/services/zoneRouteService.js";
import { getStarRevealDelayMs } from "../src/utils/celebrationEffects.js";
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const cueNames = ["playMatchSelectSound", "playMatchSuccessSound", "playMatchMismatchSound", "playHeartLossSound"];
for (const name of cueNames) assert.doesNotThrow(() => sfx[name]());
assert.deepEqual([0, 1, 2, 3].map(getStarRevealDelayMs), [160, 340, 520, 700]);
const pitches = [1, 2, 3, 4].map((n) => sfx.getMatchChimeNotes(n, 4));
assert.ok(pitches.every(([low, high], i) => high > low && (!i || low > pitches[i - 1][0])));
for (const bad of [NaN, Infinity, -10, 0, "bad"]) assert.ok(sfx.getMatchChimeNotes(bad, bad).every(Number.isFinite));
const server = getServerZoneSnapshot();
publishActiveZone({ unitId: allUnits[2].id });
assert.equal(getActiveZoneSnapshot(), server, "SSR must not mutate navigation snapshots");
for (const [i, unit] of allUnits.entries()) {
    assert.equal(resolveZoneRouteUnit({ hash: `#${unit.levels[0].id}`, preferredUnitId: allUnits[0].id }).unitIdx, i);
    assert.equal(resolveZoneRouteUnit({ hash: `#${unit.levels[0].id.replace(/^level_/, "lesson_")}` }).unit.id, unit.id);
    for (const pin of PHARMACY_ZONES[i].npcPins) assert.equal(resolveZoneRouteUnit({ hash: `#npc_${pin.id}` }).unit.id, unit.id);
}
assert.equal(resolveZoneRouteUnit({ hash: "#npc_bad", preferredUnitId: allUnits[2].id }).unitIdx, 2);
assert.equal(resolveZoneRouteUnit({ activeLevelId: allUnits[3].levels[0].id }).unitIdx, 3);
assert.equal(resolveZoneRouteUnit({ units: [] }), null);
let notified = 0;
globalThis.window = new EventTarget();
const unsubscribe = subscribeActiveZone(() => notified++);
publishActiveZone({ unitId: allUnits[1].id, ownerId: "one" });
const stable = getActiveZoneSnapshot();
publishActiveZone({ unitId: allUnits[1].id, ownerId: "one" });
assert.equal(getActiveZoneSnapshot(), stable); assert.equal(notified, 1);
assert.equal(getActiveZoneSnapshot().unitId, allUnits[1].id, "Late drawer sees latest zone");
resetActiveZone("two"); assert.equal(getActiveZoneSnapshot().unitId, allUnits[0].id); assert.equal(getActiveZoneSnapshot().ownerId, "two");
unsubscribe(); publishActiveZone({ unitId: allUnits[3].id, ownerId: "two" }); assert.equal(notified, 2);
resetActiveZone(); delete globalThis.window;

let contexts = 0; const notes = [], stops = [];
class AudioMock {
    constructor() { contexts++; this.state = "running"; this.currentTime = 0; this.destination = {}; }
    createOscillator() { return { frequency: { setValueAtTime: (n) => notes.push(n), exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() { stops.push(true); }, disconnect() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
}
globalThis.window = Object.assign(new EventTarget(), { AudioContext: AudioMock });
sfx.setSfxMuted(true); for (const name of cueNames) sfx[name](); assert.equal(contexts, 0);
sfx.setSfxMuted(false); for (const name of cueNames) sfx[name](); assert.equal(contexts, 1); assert.equal(notes.length, 6);
const selected = notes[0]; assert.ok(notes[1] > notes[3] && selected > notes[3]);
sfx.setSfxMuted(true); assert.ok(stops.length >= 6);
globalThis.window = Object.assign(new EventTarget(), { AudioContext: class { constructor() { throw Error("Unavailable"); } } });
sfx.setSfxMuted(false); for (const name of cueNames) assert.doesNotThrow(() => sfx[name]());
let resume;
globalThis.window = Object.assign(new EventTarget(), { AudioContext: class extends AudioMock { constructor() { super(); this.state = "suspended"; } resume() { return new Promise((resolve) => { resume = resolve; }); } } });
sfx.playMatchSuccessSound(); sfx.setSfxMuted(true); resume(); await Promise.resolve();
assert.equal(notes.length, 6, "Muted suspended requests do not play later");
delete globalThis.window; sfx.setSfxMuted(false);

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase420-interaction-hooks", enforce: "pre",
    transform(source, id) {
        if (!id.includes("phase420-harness")) return;
        return source.replace('import { useState, useMemo, useRef, useEffect } from "react";', 'const useState = (...a) => globalThis.phase420Hooks.useState(...a), useMemo = (...a) => globalThis.phase420Hooks.useMemo(...a), useRef = (...a) => globalThis.phase420Hooks.useRef(...a), useEffect = (...a) => globalThis.phase420Hooks.useEffect(...a);');
    }
}] });
const oldSetTimeout = globalThis.setTimeout, oldClearTimeout = globalThis.clearTimeout;
try {
    const { default: Matching } = await vite.ssrLoadModule("/src/components/QuestionCard/MatchingQuestion.jsx?phase420-harness");
    const question = { id: "match-fixture", prompt: "Match", pairs: [{ left: "Alpha", right: "Alfa" }, { left: "Beta", right: "Baita" }] };
    const find = (node, predicate) => Array.isArray(node) ? node.flatMap((child) => find(child, predicate)) : !isValidElement(node) ? [] : [...(predicate(node) ? [node] : []), ...find(node.props.children, predicate)];
    function harness() {
        let cursor = 0, nextId = 0; const slots = [], effects = [], cleanup = [], timers = new Map(), answers = [];
        globalThis.setTimeout = (fn) => { timers.set(++nextId, fn); return nextId; };
        globalThis.clearTimeout = (id) => timers.delete(id);
        globalThis.phase420Hooks = {
            useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial; return [slots[i], (value) => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }]; },
            useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
            useMemo(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((d, j) => d !== slots[i].deps[j])) slots[i] = { value: fn(), deps }; return slots[i].value; },
            useEffect(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((d, j) => d !== slots[i][j])) { slots[i] = deps; effects.push(() => { cleanup[i]?.(); cleanup[i] = fn(); }); } }
        };
        const render = (extra = {}) => { cursor = 0; const wrapper = Matching({ question, onSelect: (answer) => answers.push(JSON.parse(answer)), ...extra }); const tree = wrapper.type(wrapper.props); while (effects.length) effects.shift()(); return tree; };
        const click = (item, extra) => { const tree = render(extra); const button = find(tree, (node) => node.type === "button" && node.props["aria-label"]?.startsWith(item))[0]; button.props.onClick(); };
        const flush = () => { for (const [id, fn] of [...timers]) { timers.delete(id); fn(); } };
        return { render, click, flush, answers, timers, unmount: () => cleanup.forEach((fn) => fn?.()) };
    }
    let h = harness(); h.click("Alpha"); h.click("Baita");
    assert.equal(h.timers.size, 1); h.click("Alfa"); assert.equal(h.answers.length, 0);
    h.flush(); h.click("Alfa"); h.click("Alpha"); h.click("Beta"); h.click("Baita");
    assert.deepEqual(h.answers, [{ Alpha: "Alfa", Beta: "Baita" }]);
    h.click("Baita"); h.click("Alpha"); assert.equal(h.answers.length, 1);
    h.unmount(); assert.equal(h.timers.size, 0);
    h = harness(); h.click("Beta"); h.click("Alfa"); h.unmount(); assert.equal(h.timers.size, 0);
    h = harness(); h.click("Alpha"); h.click("Alfa"); h.render({ isSubmitted: true }); assert.equal(h.timers.size, 0); h.click("Beta", { isSubmitted: true }); assert.equal(h.answers.length, 0); h.unmount();
    assert.notEqual(Matching({ question }).key, Matching({ question: { ...question, pairs: [] } }).key, "Replacement mounts a fresh timer/state generation");
    assert.notEqual(Matching({ question }).key, Matching({ question: { ...question, _retryInstanceId: "retry" } }).key);
    const { default: ActualMatching } = await vite.ssrLoadModule("/src/components/QuestionCard/MatchingQuestion.jsx");
    assert.ok(renderToStaticMarkup(createElement(ActualMatching, { question })).includes("Matched Pairs"));
} finally {
    globalThis.setTimeout = oldSetTimeout; globalThis.clearTimeout = oldClearTimeout;
    delete globalThis.phase420Hooks; await vite.close();
}
const matching = await read("src/components/QuestionCard/MatchingQuestion.jsx");
for (const forbidden of ["deductHeart", "recordAnswerAnalytics", "evaluateAnswer"]) assert.ok(!matching.includes(forbidden));
const runner = await read("src/pages/Lesson/LessonSession.jsx");
assert.equal((runner.match(/if \(newHearts < beforeHearts\) playHeartLossSound\(\);/g) || []).length, 2);
for (const token of ["!isSubmitted || stageIntroActive || modeGuideActive", "soundToken !== soundSession.current", "playNavTapSound();"]) assert.ok(runner.includes(token));
for (const [file, tokens] of [
    ["src/components/FeedbackDrawer/FeedbackDrawer.css", ["var(--bg-surface)", "var(--ui-ink)", "var(--ui-on-danger)"]],
    ["src/components/QuestionCard/MatchingQuestion.css", ["var(--ui-soft)", "prefers-reduced-motion", "opacity: 1"]],
    ["src/components/Sidebar/Sidebar.jsx", ["ZONE ROUTE", "useActiveZoneRoute", "({ unit, unitIdx })", "duoclongo:user-updated"]],
    ["src/pages/Learn/Learn.jsx", ["publishActiveZone({ unitId: unit.id, ownerId: user.id })"]],
    ["src/components/LessonCompletion/LessonCompletion.jsx", ["getStarRevealDelayMs(starNum - 1)"]]
]) for (const token of tokens) assert.ok((await read(file)).includes(token), `${file}: ${token}`);
console.log("Phase 4.20 passed: zone resolution/ownership/SSR/late subscribers; match transitions, reverse order, timer cleanup and single completion; escalating SFX/mute/context safety; star schedule and theme/lesson integration guards.");
