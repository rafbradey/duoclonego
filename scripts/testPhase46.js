import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { CONTEXTUAL_GUIDES } from "../src/data/pillyScripts.js";
import { hasSeenGuide, shouldShowGuide, getChallengeModeGuideId } from "../src/services/pillyService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const hubs = ["shop", "practice_hub", "quests_board", "profile_analytics"];
const modes = ["look_alike", "sound_alike", "tall_man", "matching", "dispensing_defense", "unit_mastery"];
assert.deepEqual(Object.keys(CONTEXTUAL_GUIDES), [...hubs, ...modes.map((mode) => `mode_${mode}`)]);
for (const guideId of Object.keys(CONTEXTUAL_GUIDES)) {
    assert.equal(shouldShowGuide({ user: {}, guideId }), true);
    assert.equal(shouldShowGuide({ user: null, guideId }), false);
    assert.equal(shouldShowGuide({ user: { seen_guides: { [guideId]: true } }, guideId }), false);
    for (const flag of ["loading", "modalOpen"]) assert.equal(shouldShowGuide({ user: {}, guideId, [flag]: true }), false);
    assert.equal(shouldShowGuide({ user: {}, guideId, enabled: false }), false);
}
assert.equal(hasSeenGuide({ has_completed_onboarding: true }, "learn"), true);
assert.equal(hasSeenGuide({}, "toString"), false);
assert.equal(shouldShowGuide({ user: {}, guideId: null }), false);
for (const [type, expected] of [["multiple_choice", "look_alike"], ["sound_alike", "sound_alike"], ["tall_man", "tall_man"], ["matching", "matching"], ["dispensing_defense", "dispensing_defense"]]) {
    assert.equal(getChallengeModeGuideId({ question: { type } }), `mode_${expected}`);
    assert.equal(getChallengeModeGuideId({ lesson: { isMasteryLevel: true }, question: { type } }), "mode_unit_mastery");
    assert.equal(getChallengeModeGuideId({ lesson: { type: "unit_mastery" }, question: { type }, user: { seen_guides: { mode_unit_mastery: true } } }), `mode_${expected}`);
}
assert.equal(getChallengeModeGuideId({ question: { type: "multiple_choice", subtype: "tall_man_mcq" } }), "mode_tall_man");
assert.equal(getChallengeModeGuideId(), null);
const pages = ["Shop/Shop", "Practice/Practice", "Quests/Quests", "Profile/Profile", "Profile/LearningAnalytics", "Lesson/LessonSession"];
const sources = await Promise.all(pages.map((page) => read(`src/pages/${page}.jsx`)));
const anchors = sources.join("\n");
for (const [id, steps] of Object.entries(CONTEXTUAL_GUIDES)) {
    assert.ok(steps.length >= 1 && steps.length <= 3, id);
    for (const step of steps) {
        const target = step.targetSelector.match(/="(.+)"/)[1];
        assert.ok(anchors.includes(`data-guide-target="${target}"`), target);
        assert.equal(step.requireTargetClick, false);
        assert.equal(step.allowFloatingFallback, true);
        assert.ok(step.lines.every((line) => line.text && line.expression));
    }
}
const lesson = sources.at(-1);
assert.match(lesson, /if \(modeGuideActive \|\| !selectedAnswer/);
assert.match(lesson, /if \(modeGuideActive \|\| isSubmitted/);
assert.match(lesson, /if \(!modeGuideActive\) setSelectedAnswer/);

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
    const { default: Guide } = await vite.ssrLoadModule("/src/components/ContextualGuide/ContextualGuide.jsx");
    const { default: Analytics } = await vite.ssrLoadModule("/src/pages/Profile/LearningAnalytics.jsx");
    for (const guideId of Object.keys(CONTEXTUAL_GUIDES)) {
        const html = renderToStaticMarkup(createElement(Guide, { guideId, steps: CONTEXTUAL_GUIDES[guideId] }));
        assert.match(html, />Pilly</);
        assert.match(html, /contextual-guide-backdrop/);
        assert.match(html, /pilly-position-center/);
        assert.match(html, /Next/);
        assert.equal(html.includes("icon-energy.png"), false);
        assert.equal(html.includes(">Skip<"), false);
    }
    assert.equal(renderToStaticMarkup(createElement(Guide, { guideId: "empty" })), "");
    const analytics = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Analytics, { user: {} })));
    assert.match(analytics, /data-guide-target="profile-analytics"/);
    assert.equal(analytics.includes('data-guide-target="profile-stage-matrix"'), false);
} finally { await vite.close(); }
const css = await read("src/components/ContextualGuide/ContextualGuide.css");
assert.match(css, /spotlight-transitioning/);
assert.match(css, /prefers-reduced-motion/);
const motion = await read("src/styles/animations.css");
for (const name of ["uiViewEnter", "pillyBoxEnterBottom", "pillyBoxEnterTop", "pillyPortraitPop", "dialogPopIn"]) assert.ok(motion.includes(`@keyframes ${name}`));
assert.match(motion, /animation-duration: .01ms !important/);

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
window.localStorage = localStorage;
const original = await read("src/services/userService.js");
let version = 0;
async function loadUsers(cloud = false) {
    let source = original.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";', `const supabase = ${cloud ? "globalThis.phase46Cloud" : "null"}; const isSupabaseConfigured = ${cloud};`);
    source = source.replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
    source = source.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) => `from "${new URL(specifier, new URL("../src/services/userService.js", import.meta.url)).href}"`);
    return import(`data:text/javascript;base64,${Buffer.from(`${source}\n// test instance ${version++}`).toString("base64")}`);
}
let users = await loadUsers();
assert.deepEqual(users.normalizeSeenGuides(null), {});
assert.deepEqual(users.normalizeSeenGuides(["learn"]), {});
assert.deepEqual(users.normalizeSeenGuides({ shop: 1, practice_hub: "yes", quests_board: false, " ": true }, true), { shop: true, practice_hub: true, learn: true });
await users.getCurrentUser();
users.resetDemoUserProgress();
users.setUserProfileCache({ has_completed_onboarding: true });
assert.equal((await users.getCurrentUser()).seen_guides.learn, true);
users.resetDemoUserProgress();
users.setUserProfileCache({ seen_guides: { learn: true } });
assert.equal((await users.getCurrentUser()).has_completed_onboarding, true);
users.resetDemoUserProgress();
await assert.rejects(users.markGuideSeen("  "), /Missing guide/);
await assert.rejects(users.markGuideSeen(null), /Missing guide/);
await Promise.all([...hubs, "shop"].map((id) => users.markGuideSeen(id)));
await users.markOnboardingComplete();
let user = await users.getCurrentUser();
assert.equal(Object.keys(user.seen_guides).length, 5);
assert.equal(user.has_completed_onboarding, true);
assert.deepEqual(JSON.parse(storage.get(`duoclongo_seen_guides_${user.id}`)), user.seen_guides);
users = await loadUsers();
assert.equal((await users.getCurrentUser()).seen_guides.shop, true);
const demoId = (await users.getCurrentUser()).id;
users.resetDemoUserProgress();
assert.equal(storage.has(`duoclongo_seen_guides_${demoId}`), false);
users = await loadUsers();
assert.deepEqual((await users.getCurrentUser()).seen_guides, {});
assert.equal((await users.getCurrentUser()).has_completed_onboarding, false);

let serverProfile = { id: "qa46", diamonds: 1200, seen_guides: { quests_board: true } };
let missing = true;
const successfulWrites = [];
globalThis.phase46Cloud = {
    auth: { getSession: async () => ({ data: { session: { user: { id: serverProfile.id, email: "qa@example.com" } } } }) },
    from: (table) => {
        let patch, id;
        const query = { select: () => query, eq: (_column, value) => { id = value; return query; }, update: (value) => { patch = value; return query; },
            maybeSingle: async () => ({ data: structuredClone(serverProfile), error: null }),
            then: (resolve) => {
                const column = missing && patch && ("seen_guides" in patch ? "seen_guides" : missing === true && "has_completed_onboarding" in patch ? "has_completed_onboarding" : null);
                const error = column ? { code: "PGRST204", message: `Could not find the '${column}' column in schema cache` } : null;
                if (patch && !error && id === serverProfile.id) { serverProfile = { ...serverProfile, ...patch }; successfulWrites.push(patch); }
                return Promise.resolve({ data: table === "reward_transactions" ? [] : structuredClone(serverProfile), error }).then(resolve);
            } };
        return query;
    }
};
storage.set("duoclongo_seen_guides_qa46", JSON.stringify({ shop: true }));
storage.set("duoclongo_onboarding_completed_qa46", "true");
users = await loadUsers(true);
user = await users.getCurrentUser();
assert.deepEqual(user.seen_guides, { quests_board: true, learn: true, shop: true });
await users.markGuideSeen("practice_hub");
await users.markGuideSeen("practice_hub");
assert.ok(successfulWrites.some((patch) => "performance_stats" in patch && "owned_avatars" in patch && !("seen_guides" in patch) && !("has_completed_onboarding" in patch)));
users = await loadUsers(true);
assert.equal((await users.getCurrentUser()).seen_guides.practice_hub, true);
await users.resetUserProgress();
assert.deepEqual((await users.getCurrentUser()).seen_guides, {});
assert.equal(storage.has("duoclongo_seen_guides_qa46"), false);
missing = "guides";
await users.markGuideSeen("profile_analytics");
await users.markGuideSeen("profile_analytics");
assert.ok(successfulWrites.some((patch) => "has_completed_onboarding" in patch && "performance_stats" in patch && !("seen_guides" in patch)));
missing = false;
await users.markGuideSeen("mode_matching");
await users.markOnboardingComplete();
await users.markOnboardingComplete();
assert.equal(serverProfile.seen_guides.mode_matching, true);
assert.equal(serverProfile.seen_guides.learn, true);
assert.equal(serverProfile.has_completed_onboarding, true);
await users.resetUserProgress();
users = await loadUsers(true);
assert.deepEqual((await users.getCurrentUser()).seen_guides, {});
assert.equal((await users.getCurrentUser()).has_completed_onboarding, false);
serverProfile = { id: "another-user", diamonds: 1200 };
users = await loadUsers(true);
assert.deepEqual((await users.getCurrentUser()).seen_guides, {});
storage.set("duoclongo_seen_guides_another-user", "corrupt");
users = await loadUsers(true);
assert.deepEqual((await users.getCurrentUser()).seen_guides, {});
delete globalThis.phase46Cloud;
delete globalThis.window;
delete globalThis.localStorage;
const migration = await read("supabase/migrations/05_contextual_guides_ux.sql");
assert.ok((await read("src/data/supabase_schema.sql")).replace(/\r\n/g, "\n").includes(migration.replace(/\r\n/g, "\n").trimEnd()));
assert.match(migration, /ADD COLUMN IF NOT EXISTS seen_guides JSONB NOT NULL DEFAULT '\{\}'::jsonb/);
console.log("Phase 4.6 guide normalization, compatibility, concurrency/reload/reset, cloud fallback, all hub/mode selectors, rendering, pause guards, animations, and migration checks passed.");
