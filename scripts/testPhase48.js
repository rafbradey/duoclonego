import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { formatSessionDuration, getTriggeredQuestProgress, getPillyCompletionMood } from "../src/services/completionSummaryService.js";
import { allUnits } from "../src/data/levels/index.js";
import { getAllQuests } from "../src/services/questService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const start = "2026-12-03T00:00:00Z";
assert.deepEqual(formatSessionDuration(start, "2026-12-03T00:01:12Z", 6), { elapsedSeconds: 72, elapsedLabel: "1m 12s", paceLabel: "12s / Q" });
assert.deepEqual(formatSessionDuration(1000, 43000, 7), { elapsedSeconds: 42, elapsedLabel: "42s", paceLabel: "6s / Q" });
assert.equal(formatSessionDuration(1000, 1001, 10).paceLabel, "1s / Q");
assert.equal(formatSessionDuration(1000, 2000, 0).paceLabel, "1s / Q");
for (const [a, b] of [[null, 1], [1, null], ["invalid", start], [start, "invalid"], [Infinity, 1], [2, 1], ["", start]]) {
    assert.deepEqual(formatSessionDuration(a, b), { elapsedSeconds: null, elapsedLabel: "—", paceLabel: "Session complete" });
}
const today = "2026-12-03";
const base = { completed_lessons: [], level_stars: {}, daily_activity: {}, completed_npcs: [] };
assert.deepEqual(getTriggeredQuestProgress(null, base, today), []);
assert.deepEqual(getTriggeredQuestProgress(base, null, today), []);
assert.deepEqual(getTriggeredQuestProgress(base, base, today), []);
const progression = getTriggeredQuestProgress(base, { ...base, completed_lessons: ["level_001"], level_stars: { level_001: 4 } }, today);
assert.ok(progression.some((quest) => quest.category === "progression" && quest.delta > 0));
const daily = getTriggeredQuestProgress(base, { ...base, daily_activity: { [today]: { lessonsCompleted: 1, xpEarned: 30, practiceSessions: 1 } } }, today);
assert.equal(daily.length, 3);
assert.ok(daily.every((quest) => quest.newlyClaimable && quest.category === "daily"));
assert.equal(getTriggeredQuestProgress(base, { ...base, daily_activity: { yesterday: { lessonsCompleted: 1 } } }, today).length, 0);
const global = getTriggeredQuestProgress(base, { ...base, completed_npcs: ["a", "b", "c"] }, today);
assert.equal(global[0].id, "global_npc_3");
assert.equal(global[0].newlyClaimable, true);
const after = { ...base, completed_lessons: allUnits[0].levels.map((level) => level.id),
    level_stars: Object.fromEntries(allUnits[0].levels.map((level) => [level.id, 4])), daily_activity: { [today]: { lessonsCompleted: 1, xpEarned: 35 } }, completed_npcs: ["a", "b", "c"] };
const triggered = getTriggeredQuestProgress(base, after, today);
assert.equal(triggered.length, 3);
for (let i = 1; i < triggered.length; i++) assert.ok(Number(triggered[i - 1].newlyClaimable) >= Number(triggered[i].newlyClaimable));
assert.ok(triggered[0].delta >= triggered[1].delta);
const realAfter = new Map(getAllQuests(after, today).all.map((quest) => [quest.id, quest]));
for (const quest of triggered) for (const key of ["title", "category", "current", "target", "percentage", "diamondsReward"]) assert.equal(quest[key], realAfter.get(quest.id)[key]);
for (const [input, expression, animation] of [
    [{ isPractice: true, accuracy: 80 }, "happy", "dance"], [{ isPractice: true, accuracy: 79 }, "thinking", "float"],
    [{ isPlatinum: true }, "happy", "dance"], [{ starsEarned: 4 }, "happy", "dance"], [{ starsEarned: 3 }, "happy", "bounce"],
    [{ accuracy: 80 }, "happy", "bounce"], [{ starsEarned: 2 }, "neutral", "bounce"], [{ starsEarned: 1 }, "neutral", "bounce"], [{ starsEarned: 0 }, "warning", "float"]
]) {
    const mood = getPillyCompletionMood(input);
    assert.equal(mood.expression, expression);
    assert.equal(mood.animation, animation);
    assert.ok(mood.line);
}

// Only inject initial profile state for SSR; real award effects never execute on the server.
globalThis.phase48User = null;
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase48-completion-profile-fixture", enforce: "pre",
    transform(source, id) {
        if (id.replaceAll("\\", "/").endsWith("/LessonCompletion/LessonCompletion.jsx")) return source.replace("const [user, setUser] = useState(null);", "const [user, setUser] = useState(globalThis.phase48User);");
    }
}] });
try {
    const { default: Completion } = await vite.ssrLoadModule("/src/components/LessonCompletion/LessonCompletion.jsx");
    const { default: useCountUp } = await vite.ssrLoadModule("/src/hooks/useCountUp.js");
    const { getPillyAsset } = await vite.ssrLoadModule("/src/config/pillyAssets.js");
    for (const expression of ["happy", "neutral", "thinking", "warning"]) {
        assert.ok(getPillyAsset(expression));
        assert.equal(getPillyAsset(expression).includes("icon-energy"), false);
    }
    function Counter({ target }) { return createElement("span", null, useCountUp(target)); }
    for (const [value, expected] of [[25.6, 26], [-10, 0], [Infinity, 0], [NaN, 0], ["42", 42]]) assert.equal(renderToStaticMarkup(createElement(Counter, { target: value })), `<span>${expected}</span>`);
    const answers = [{ questionType: "dispensing_defense", subject: "Stock verification", selectedAnswer: "Drug A", correctAnswer: "Drug A", isCorrect: true, explanation: "Confirm the complete order." }];
    const session = { totalQuestions: 6, correctCount: 6, answers, startedAt: start, completedAt: "2026-12-03T00:01:12Z" };
    const render = (lesson, run = session) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Completion, { session: run, lesson })));
    const platinum = render(allUnits[0].levels[0]);
    for (let i = 1; i <= 4; i++) assert.ok(platinum.includes(`star-slot-${i}`));
    for (const text of ["PLATINUM TIER", "4 / 4 Stars", "pilly-happy.png", "Diamonds", "Accuracy", "Duration", "1m 12s", "12s / Q", "Dispensing Defense"]) assert.ok(platinum.includes(text), text);
    assert.match(platinum, /<footer class="completion-footer-actions">[\s\S]*CONTINUE[\s\S]*<\/footer>/);
    assert.match(platinum, /aria-expanded="false" aria-controls="completion-review-list"/);
    assert.match(platinum, /Session Breakdown/);
    assert.match(platinum, /Show Details/);
    assert.equal(platinum.includes("review-section-header"), false);
    assert.match(platinum, /class="completion-review-drawer" inert=""/);
    assert.equal((platinum.match(/class="completion-star-tier-badge/g) || []).length, 1);
    globalThis.phase48User = { ...base, hearts: 0, completed_lessons: allUnits[0].levels.map((level) => level.id),
        level_stars: Object.fromEntries(allUnits[0].levels.map((level) => [level.id, 3])) };
    const locked = render(allUnits[0].levels.at(-1));
    for (const text of ["Stamina Depleted (0/5 Hearts)", "RESTORE HEARTS IN PRACTICE HUB", "Unit Mastery Progress:", "18 / 24 Stars"]) assert.ok(locked.includes(text), text);
    assert.ok(locked.includes('href="/practice?mode=mistakes"'));
    assert.equal(locked.includes("CONTINUE TO NEXT LEVEL"), false);
    const practice = render({ ...allUnits[0].levels[0], id: "practice", isPractice: true });
    for (const text of ["PRACTICE COMPLETED", "Practice Stipend", "RETURN TO PRACTICE HUB"]) assert.ok(practice.includes(text));
    assert.equal(practice.includes("completion-stars-container"), false);
    assert.equal(practice.includes("RESTORE HEARTS IN PRACTICE HUB"), false);
    assert.ok(render(allUnits[0].levels[0], { ...session, answers: [{ type: "dispensing_defense", isCorrect: true }] }).includes("Dispensing Defense"));
    assert.ok(render(allUnits[0].levels[0], { ...session, correctCount: 0 }).includes("pilly-warning.png"));
    assert.equal(render(allUnits[0].levels[0], null), "");
} finally { await vite.close(); delete globalThis.phase48User; }

// Exercise the actual RAF callback with a minimal hook scheduler, without a DOM dependency.
const frames = new Map();
let frameId = 0, state, effect, reduced = false;
const previousGlobals = Object.fromEntries(["window", "performance", "requestAnimationFrame", "cancelAnimationFrame"].map((key) => [key, globalThis[key]]));
globalThis.window = { matchMedia: () => ({ matches: reduced }) };
globalThis.performance = { now: () => 0 };
globalThis.requestAnimationFrame = (callback) => { frames.set(++frameId, callback); return frameId; };
globalThis.cancelAnimationFrame = (id) => frames.delete(id);
globalThis.phase48Hooks = {
    useState: (initial) => { state ??= initial; return [state, (next) => { state = next; }]; },
    useEffect: (callback) => { effect = callback; },
    useSyncExternalStore: (_subscribe, snapshot) => snapshot()
};
try {
    const hookSource = (await read("src/hooks/useCountUp.js")).replace(/import[^\n]+from "react";/, "const { useState, useEffect, useSyncExternalStore } = globalThis.phase48Hooks;");
    const { default: count } = await import(`data:text/javascript;base64,${Buffer.from(hookSource).toString("base64")}`);
    assert.equal(count(100), 0);
    let cleanup = effect();
    const step = (time) => { const [id, callback] = frames.entries().next().value; frames.delete(id); callback(time); };
    step(210);
    assert.equal(count(100), 88);
    step(420);
    assert.equal(count(100), 100);
    assert.equal(frames.size, 0);
    cleanup();
    assert.equal(count(200), 0); // New target never displays the old target's total.
    cleanup = effect();
    assert.equal(frames.size, 1);
    cleanup();
    assert.equal(frames.size, 0);
    reduced = true;
    assert.equal(count(200), 200);
    assert.equal(effect(), undefined);
    reduced = false;
    assert.equal(count(300, { enabled: false }), 300);
    assert.equal(effect(), undefined);
    assert.equal(count(0), 0);
    assert.equal(effect(), undefined);
} finally {
    for (const [key, value] of Object.entries(previousGlobals)) {
        if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
    delete globalThis.phase48Hooks;
}

const source = await read("src/components/LessonCompletion/LessonCompletion.jsx");
assert.equal((source.match(/await updateUserProgress\(/g) || []).length, 1);
for (const invariant of ["!hasAwarded.current", "hasAwarded.current = true", "setAwardedGems(deltaGems)", "restoreHeart(1)", "levelStarsUpdate:", "levelBountiesUpdate:", "levelAttempt:", "getNewlyUnlockedBadges(prevUser, updatedUser)"]) assert.ok(source.includes(invariant));
assert.equal(source.includes("size={220}"), false);
const css = await read("src/components/LessonCompletion/LessonCompletion.css");
for (const token of [".star-slot-4 { animation-delay: .70s", "100dvh", "env(safe-area-inset-bottom", "clamp(", "@media (prefers-reduced-motion: reduce)", "max-width: 580px", "flex-shrink: 0", "grid-template-rows: 0fr", "max-height: 220px"]) assert.ok(css.includes(token), token);
console.log("Phase 4.8 duration/pace, triggered quests, Pilly moods, count-up SSR, completion rendering, zero-heart/mastery gates, award invariants, and responsive CSS checks passed.");
