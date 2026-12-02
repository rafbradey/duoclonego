import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { ONBOARDING_STEPS, ZONE_NARRATIVE_BEATS, MILESTONE_NARRATIVE_BEATS } from "../src/data/pillyScripts.js";
import { advancePillyDialogue, shouldStartOnboarding, getPendingNarrativeBeat, getSpotlightGeometry, resolveOnboardingTarget } from "../src/services/pillyService.js";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
assert.equal(ONBOARDING_STEPS.length, 5);
assert.deepEqual(ONBOARDING_STEPS.map((step) => step.requireTargetClick), [false, true, true, false, true]);
assert.deepEqual(Object.keys(ZONE_NARRATIVE_BEATS), PHARMACY_ZONES.map((zone) => zone.zoneKey));
for (const beat of Object.values(ZONE_NARRATIVE_BEATS)) assert.ok(beat.lines.length >= 2 && beat.lines.length <= 3);
const anchorSources = await Promise.all(["src/pages/Learn/Learn.jsx", "src/components/PharmacyMap/PharmacyMap.jsx", "src/components/RightInfoBar/RightInfoBar.jsx", "src/components/Layout/AppLayout.jsx"].map(read));
for (const step of ONBOARDING_STEPS) {
    assert.ok(step.lines.every((line) => line.text && line.expression));
    for (const selector of [step.targetSelector, step.mobileTargetSelector].filter(Boolean)) {
        const anchor = selector.match(/="(.+)"/)[1];
        assert.ok(anchorSources.some((source) => source.includes(`data-onboarding-target="${anchor}"`) || source.includes(`"${anchor}"`) || (anchor.startsWith("zone-tab-") && source.includes('data-onboarding-target={`zone-tab-${entry.unitNumber}`}'))), anchor);
    }
}
const lines = [{ text: "Safety first", expression: "guide" }, { text: "Ready", expression: "proud" }];
let transition = advancePillyDialogue({ lineIndex: 0, revealed: 1 }, lines);
assert.deepEqual(transition.state, { lineIndex: 0, revealed: 12 });
transition = advancePillyDialogue(transition.state, lines);
assert.deepEqual(transition.state, { lineIndex: 1, revealed: 0 });
assert.equal(advancePillyDialogue({ lineIndex: 1, revealed: 5 }, lines).complete, true);
assert.equal(advancePillyDialogue({ lineIndex: 0, revealed: 0 }, lines, { reducedMotion: true }).state.lineIndex, 1);
assert.equal(advancePillyDialogue({ lineIndex: 0, revealed: 12 }, lines, { hideContinueButton: true }).state.lineIndex, 0);
assert.equal(advancePillyDialogue({ lineIndex: 0, revealed: 0 }, lines, { hideContinueButton: true }).state.revealed, 12);

const fresh = { id: "qa", has_completed_onboarding: false, seen_narrative_beats: [] };
for (const pathname of ["/", "/login", "/lesson/level_001", "/unit/unit_001/mastery", "/learn/other"]) assert.equal(shouldStartOnboarding({ pathname, user: fresh }), false);
assert.equal(shouldStartOnboarding({ pathname: "/learn", user: fresh }), true);
for (const flag of ["loading", "modalOpen"]) assert.equal(shouldStartOnboarding({ pathname: "/learn", user: fresh, [flag]: true }), false);
const beatArgs = { pathname: "/learn", user: fresh, units: allUnits, zone: PHARMACY_ZONES[0], isUnitUnlocked: true };
assert.equal(getPendingNarrativeBeat(beatArgs), null);
const ready = { ...fresh, has_completed_onboarding: true };
assert.equal(getPendingNarrativeBeat({ ...beatArgs, user: ready }).beatId, "zone_intro_storage");
for (const flag of ["loading", "modalOpen", "onboardingActive"]) assert.equal(getPendingNarrativeBeat({ ...beatArgs, user: ready, [flag]: true }), null);
assert.equal(getPendingNarrativeBeat({ ...beatArgs, user: ready, isUnitUnlocked: false }), null);
assert.equal(getPendingNarrativeBeat({ ...beatArgs, user: { ...ready, seen_narrative_beats: ["zone_intro_storage"] } }), null);
const mastered = { ...ready, completed_lessons: allUnits.flatMap((unit) => unit.levels.map((level) => level.id)), level_stars: Object.fromEntries(allUnits.flatMap((unit) => unit.levels.map((level) => [level.id, 4]))) };
assert.equal(getPendingNarrativeBeat({ ...beatArgs, user: mastered }), MILESTONE_NARRATIVE_BEATS.milestone_all_zones_mastered);
assert.equal(getUnitMasteryStatus(allUnits[0], ready).isUnitMastered, false);
const geometry = getSpotlightGeometry({ left: 20, top: 600, right: 80, bottom: 660, height: 60 }, 375, 700);
assert.deepEqual([geometry.left, geometry.top, geometry.width, geometry.height, geometry.dialoguePosition], [12, 592, 76, 76, "top"]);
globalThis.getComputedStyle = () => ({ visibility: "visible" });
const visible = { getClientRects: () => [1], getBoundingClientRect: () => ({ width: 100, height: 40 }) };
const hidden = { getClientRects: () => [], getBoundingClientRect: () => ({ width: 0, height: 0 }) };
const hudStep = ONBOARDING_STEPS[3];
assert.equal(resolveOnboardingTarget(hudStep, { querySelector: (selector) => selector === hudStep.targetSelector ? hidden : visible }), visible);
assert.equal(resolveOnboardingTarget(hudStep, { querySelector: () => null }), null);
delete globalThis.getComputedStyle;

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
    const { default: Dialogue } = await vite.ssrLoadModule("/src/components/PillyDialogue/PillyDialogueBox.jsx");
    const { getPillyAsset } = await vite.ssrLoadModule("/src/config/pillyAssets.js");
    for (const expression of ["default", "guide", "proud", "excited", "alert"]) {
        const html = renderToStaticMarkup(createElement(Dialogue, { lines: [{ text: "Check every label", expression }], allowSkip: true }));
        const expectedAsset = getPillyAsset(expression);
        assert.match(html, /Pharmacy Mentor/);
        assert.match(html, />Pilly</);
        assert.ok(html.includes(expectedAsset));
        assert.equal(html.includes("mascot_energy.png"), false);
        assert.equal(html.includes("icon-energy.png"), false);
        assert.match(html, /Check every label/); // SSR / reduced motion immediately reveals full text.
        assert.match(html, />Skip</);
        assert.match(html, /Next/);
    }
    const forced = renderToStaticMarkup(createElement(Dialogue, { lines, hideContinueButton: true, actionPrompt: "Click Stage 1" }));
    assert.match(forced, /Click Stage 1/);
    assert.equal(forced.includes(">Skip<"), false);
    assert.equal(forced.includes("pilly-next-button"), false);
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const props = { unit: allUnits[0], unitIdx: 0, zone: PHARMACY_ZONES[0], user: ready, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(allUnits[0], ready) };
    const renderMap = (extra) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Map, { ...props, ...extra })));
    assert.match(renderMap({}), /data-onboarding-target="first-stage-node"[^>]*href="\/lesson\/level_001"/);
    assert.match(renderMap({}), /BRIEFING/);
    assert.equal(renderMap({ isUnitUnlocked: false }).includes("BRIEFING"), false);
} finally { await vite.close(); }

// Run actual service saves across fresh module loads, with a network-only Supabase mock.
const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
window.localStorage = localStorage;
const serviceSource = await read("src/services/userService.js");
let version = 0;
async function loadUsers(cloudMode = false) {
    let source = serviceSource.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";', `const supabase = ${cloudMode ? "globalThis.phase45Cloud" : "null"}; const isSupabaseConfigured = ${cloudMode};`);
    source = source.replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
    source = source.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) => `from "${new URL(specifier, new URL("../src/services/userService.js", import.meta.url)).href}"`);
    return import(`data:text/javascript;base64,${Buffer.from(`${source}\n// instance ${version++}`).toString("base64")}`);
}
let users = await loadUsers();
let user = await users.getCurrentUser();
const demoId = user.id;
let notifications = 0;
window.addEventListener("duoclongo:user-updated", () => notifications++);
await Promise.all([users.markOnboardingComplete(), users.markNarrativeBeatSeen("zone_intro_storage"), users.markNarrativeBeatSeen("zone_intro_shelving"), users.markNarrativeBeatSeen("zone_intro_storage")]);
user = await users.getCurrentUser();
assert.equal(user.has_completed_onboarding, true);
assert.deepEqual(user.seen_narrative_beats, ["zone_intro_storage", "zone_intro_shelving"]);
assert.ok(notifications > 0);
await assert.rejects(users.markNarrativeBeatSeen("  "), /Missing/);
users = await loadUsers();
user = await users.getCurrentUser();
assert.equal(user.has_completed_onboarding, true);
assert.equal(user.seen_narrative_beats.length, 2);
users.resetDemoUserProgress();
assert.equal(storage.has(`duoclongo_onboarding_completed_${demoId}`), false);
assert.equal(storage.has(`duoclongo_seen_beats_${demoId}`), false);
users = await loadUsers();
assert.equal((await users.getCurrentUser()).has_completed_onboarding, false);
assert.deepEqual((await users.getCurrentUser()).seen_narrative_beats, []);

let serverProfile = { id: "qa-cloud", diamonds: 1200, last_active_date: new Date().toLocaleDateString("en-CA"), seen_narrative_beats: ["server_beat"] };
let missingColumns = true;
const writes = [];
globalThis.phase45Cloud = {
    auth: { getSession: async () => ({ data: { session: { user: { id: serverProfile.id, email: "qa@example.com" } } } }) },
    from: (table) => {
        let patch;
        let profileId;
        const query = { select: () => query, eq: (_column, id) => { profileId = id; return query; }, update: (value) => { patch = value; return query; },
            maybeSingle: async () => ({ data: structuredClone(serverProfile), error: null }),
            then: (resolve) => {
                if (patch) writes.push(patch);
                const error = missingColumns && patch && "has_completed_onboarding" in patch ? { code: "PGRST204", message: "Could not find the 'has_completed_onboarding' column in schema cache" } : null;
                if (patch && !error && profileId === serverProfile.id) serverProfile = { ...serverProfile, ...patch };
                return Promise.resolve({ data: table === "reward_transactions" ? [] : structuredClone(serverProfile), error }).then(resolve);
            } };
        return query;
    }
};
storage.set("duoclongo_onboarding_completed_qa-cloud", "true");
storage.set("duoclongo_seen_beats_qa-cloud", JSON.stringify(["cached_beat", "cached_beat", 123]));
users = await loadUsers(true);
user = await users.getCurrentUser();
assert.equal(user.has_completed_onboarding, true);
assert.deepEqual(user.seen_narrative_beats, ["server_beat", "cached_beat"]);
await users.markNarrativeBeatSeen("new_beat");
await users.markOnboardingComplete(); // Drains the prior queued cloud write.
assert.ok(writes.some((patch) => !("has_completed_onboarding" in patch) && "owned_avatars" in patch && "performance_stats" in patch));
users = await loadUsers(true);
user = await users.getCurrentUser();
assert.equal(user.has_completed_onboarding, true);
assert.ok(user.seen_narrative_beats.includes("new_beat"));
await users.resetUserProgress();
assert.equal((await users.getCurrentUser()).has_completed_onboarding, false);
assert.deepEqual((await users.getCurrentUser()).seen_narrative_beats, []);
assert.equal(storage.has("duoclongo_onboarding_completed_qa-cloud"), false);
assert.equal(storage.has("duoclongo_seen_beats_qa-cloud"), false);
missingColumns = false;
await users.markOnboardingComplete();
await users.markNarrativeBeatSeen("cloud_saved");
await users.markOnboardingComplete();
assert.equal(serverProfile.has_completed_onboarding, true);
assert.ok(serverProfile.seen_narrative_beats.includes("cloud_saved"));
serverProfile = { id: "other-user", diamonds: 1200 };
users = await loadUsers(true);
assert.equal((await users.getCurrentUser()).has_completed_onboarding, false);
assert.deepEqual((await users.getCurrentUser()).seen_narrative_beats, []);
storage.set("duoclongo_seen_beats_other-user", "invalid JSON");
users = await loadUsers(true);
assert.deepEqual((await users.getCurrentUser()).seen_narrative_beats, []);
const originalSet = localStorage.setItem;
localStorage.setItem = (key, value) => { if (key.startsWith("duoclongo_onboarding_") || key.startsWith("duoclongo_seen_beats_")) throw new Error("Storage unavailable"); originalSet(key, value); };
await users.markOnboardingComplete();
await users.markNarrativeBeatSeen("memory_beat");
assert.equal((await users.getCurrentUser()).has_completed_onboarding, true);
assert.ok((await users.getCurrentUser()).seen_narrative_beats.includes("memory_beat"));
localStorage.setItem = originalSet;
delete globalThis.phase45Cloud;
delete globalThis.window;
delete globalThis.localStorage;

const migration = await read("supabase/migrations/04_adviser_onboarding_narrative.sql");
const schema = await read("src/data/supabase_schema.sql");
assert.ok(schema.replace(/\r\n/g, "\n").trimEnd().includes(migration.replace(/\r\n/g, "\n").trimEnd()));
assert.match(migration, /ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false/);
assert.match(migration, /ADD COLUMN IF NOT EXISTS seen_narrative_beats JSONB NOT NULL DEFAULT '\[\]'::jsonb/);
console.log("Phase 4.5 dialogue, selectors, spotlight fallback, narrative isolation/mastery, persistence/reload/reset, cloud compatibility, and migration checks passed.");
