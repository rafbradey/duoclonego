import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES, getZoneHotspots } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getCurrentZoneObjective, buildSmoothFloorSegmentPath } from "../src/services/mapObjectiveService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
for (const selector of [(zone) => zone.nodePositions, (zone) => zone.mobileNodePositions, (zone) => zone.npcPins.map(({ x, y }) => ({ x, y })), (zone) => zone.npcPins.map((pin) => pin.mobilePos)]) {
    assert.equal(new Set(PHARMACY_ZONES.map((zone) => JSON.stringify(selector(zone)))).size, 4);
}
assert.deepEqual(getZoneHotspots(null), []);
assert.deepEqual(getZoneHotspots({ roomHotspots: {} }), []);
const hotspotIds = new Set();
for (const zone of PHARMACY_ZONES) {
    assert.equal(zone.nodePositions.length, 6);
    assert.equal(zone.mobileNodePositions.length, 6);
    assert.ok(zone.routeStyle);
    for (const { x, y } of [...zone.nodePositions, ...zone.npcPins]) assert.ok(x >= 12 && x <= 88 && y >= 24 && y <= 80);
    for (const { x, y } of [...zone.mobileNodePositions, ...zone.npcPins.map((pin) => pin.mobilePos)]) assert.ok(x >= 20 && x <= 80 && y >= 10 && y <= 92);
    assert.equal(getZoneHotspots(zone).length, 3);
    for (const hotspot of getZoneHotspots(zone)) {
        assert.ok(!hotspotIds.has(hotspot.id)); hotspotIds.add(hotspot.id);
        assert.ok(hotspot.label && hotspot.observation.trim().length > 0 && hotspot.observation.length <= 120);
        assert.ok(hotspot.x > 0 && hotspot.x < 100 && hotspot.y > 0 && hotspot.y < 100);
    }
    assert.deepEqual(zone.npcPins.map((pin) => pin.unlockAfterLevelIndex), [2, 4, 5]);
    assert.deepEqual(zone.npcPins.map((pin) => pin.gatesMastery), [false, false, true]);
}
assert.equal(hotspotIds.size, 12);
const unit = allUnits[0];
const zone = PHARMACY_ZONES[0];
const objective = (user, overrides = {}) => getCurrentZoneObjective({ unit, unitIdx: 0, zone, user, isUnitUnlocked: true, allUnits, ...overrides });
const cleared = (count, completed_npcs = []) => ({ completed_lessons: unit.levels.slice(0, count).map((level) => level.id), completed_npcs });
assert.equal(getCurrentZoneObjective({}), null);
assert.deepEqual(objective({}, { unitIdx: 2, isUnitUnlocked: false }), { kind: "locked_zone", badge: "ZONE LOCKED", title: "Earn 24/24 ★ Platinum in Zone 2", ctaLabel: "Go to Zone 2", targetZoneIdx: 1 });
assert.equal(objective({}).level.id, unit.levels[0].id);
assert.equal(objective({}).route, `/lesson/${unit.levels[0].id}`);
assert.equal(objective({}).badge, "STAGE 1");
assert.equal(objective(cleared(2)).pin.id, zone.npcPins[0].id);
assert.equal(objective(cleared(2)).ctaLabel, "Assist Alex");
assert.equal(objective(cleared(2, [zone.npcPins[0].id])).level.id, unit.levels[2].id);
assert.equal(objective(cleared(3)).level.id, unit.levels[3].id, "A is optional after Stage 3 was cleared");
assert.equal(objective(cleared(4)).pin.id, zone.npcPins[1].id);
assert.equal(objective(cleared(5)).pin.id, zone.npcPins[2].id);
assert.equal(objective(cleared(5)).badge, "PRE-MASTERY SIGN-OFF");
assert.equal(objective(cleared(5, [zone.npcPins[2].id])).route, `/unit/${unit.id}/mastery`);
const replayUser = { ...cleared(6, [zone.npcPins[2].id]), level_stars: Object.fromEntries(unit.levels.map((level, index) => [level.id, index === 1 ? 3 : 4])) };
const before = structuredClone(replayUser);
assert.equal(objective(replayUser).badge, "STAGE 2 · 3/4 ★");
assert.equal(objective(replayUser).ctaLabel, "Continue: Stage 2");
assert.equal(objective(replayUser).stars, 3);
assert.deepEqual(replayUser, before, "Objective calculation never mutates progress");
const mastered = { ...replayUser, level_stars: Object.fromEntries(unit.levels.map((level) => [level.id, 4])) };
assert.equal(objective(mastered).kind, "next_zone");
assert.equal(objective(mastered).targetZoneIdx, 1);
assert.equal(objective(mastered).title, "Ready for Zone 2: Shelving");
const allMastered = { completed_lessons: allUnits.flatMap((entry) => entry.levels.map((level) => level.id)), completed_npcs: PHARMACY_ZONES.flatMap((entry) => entry.npcPins.map((pin) => pin.id)), level_stars: Object.fromEntries(allUnits.flatMap((entry) => entry.levels.map((level) => [level.id, 4]))) };
assert.equal(objective(allMastered, { unit: allUnits[3], unitIdx: 3, zone: PHARMACY_ZONES[3] }).badge, "96/96 ★ CLEARANCE");
assert.equal(objective(allMastered, { unit: allUnits[3], unitIdx: 3, zone: PHARMACY_ZONES[3] }).route, "/practice");
assert.equal(objective({ ...cleared(2), completed_lessons: cleared(2).completed_lessons.map((id) => id.replace("level_", "lesson_")) }).pin.id, zone.npcPins[0].id);
assert.equal(objective({ ...cleared(2), hearts: 0 }).kind, "npc", "Objectives do not change heart rules");
const from = { x: 10, y: 20 }, to = { x: 50, y: 60 };
assert.equal(buildSmoothFloorSegmentPath(from, to, { x: 0, y: 10 }, { x: 80, y: 70 }), "M 10 20 C 21 31, 34.6 49, 50 60");
for (const points of PHARMACY_ZONES.flatMap((entry) => [entry.nodePositions, entry.mobileNodePositions])) {
    for (let index = 0; index < points.length - 1; index++) {
        const path = buildSmoothFloorSegmentPath(points[index], points[index + 1], points[index - 1], points[index + 2]);
        assert.match(path, /^M [-\d.]+ [-\d.]+ C [-\d.]+ [-\d.]+, [-\d.]+ [-\d.]+, [-\d.]+ [-\d.]+$/);
        assert.ok(path.match(/-?\d+(?:\.\d+)?/g).map(Number).every(Number.isFinite));
    }
}
assert.equal(buildSmoothFloorSegmentPath(from, from), "M 10 20 C 10 20, 10 20, 10 20");
globalThis.phase413Units = allUnits;
globalThis.phase413User = { id: "phase413-onboarding", completed_lessons: [], completed_npcs: [], level_stars: {}, has_completed_onboarding: false };
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase413-map-fixture", enforce: "pre",
    transform(source, id) {
        const path = id.replaceAll("\\", "/");
        if (path.endsWith("/Learn/Learn.jsx")) return source
            .replace("const [units, setUnits] = useState([]);", "const [units, setUnits] = useState(globalThis.phase413Units);")
            .replace("const [user, setUser] = useState(null);", "const [user, setUser] = useState(globalThis.phase413User);")
            .replace("const [loading, setLoading] = useState(true);", "const [loading, setLoading] = useState(false);");
        if (path.endsWith("/PharmacyMap/PharmacyMap.jsx")) return source.replace("const [observation, setObservation] = useState(null);", "const [observation, setObservation] = useState(globalThis.phase413Observation || null);");
    }
}] });
try {
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { default: Learn } = await vite.ssrLoadModule("/src/pages/Learn/Learn.jsx");
    const render = (component, props = {}) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/learn"] }, createElement(component, props)));
    const props = { unit, unitIdx: 0, zone, user: cleared(2), isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, cleared(2)) };
    const html = render(Map, props);
    for (const token of ["segment-active", "segment-completed", "segment-locked", "pharmacy-station-shadow", "pharmacy-room-hotspot", "pharmacy-path-overlay mobile-path", 'data-onboarding-target="first-stage-node"', "--mobile-x", "--mobile-y"]) assert.ok(html.includes(token), token);
    assert.equal((html.match(/<path class="segment-/g) || []).length, 16, "8 paths per responsive room route");
    assert.equal((html.match(/class="pharmacy-room-hotspot"/g) || []).length, 3);
    for (const path of html.matchAll(/<path class="segment-[^>]+d="([^"]+)"/g)) assert.ok(path[1].startsWith("M ") && path[1].includes(" C "));
    const locked = render(Map, { ...props, isUnitUnlocked: false });
    assert.equal(locked.includes("pharmacy-room-hotspot"), false);
    assert.equal(locked.includes("segment-active"), false);
    assert.equal(/href="\/(lesson|unit)\//.test(locked), false);
    globalThis.phase413Observation = { ...zone.roomHotspots[0], zoneKey: zone.zoneKey };
    const observation = render(Map, props);
    assert.ok(observation.includes("pharmacy-hotspot-bubble"));
    assert.ok(observation.includes(zone.roomHotspots[0].observation));
    assert.equal(render(Map, { ...props, hotspotsDisabled: true }).includes("pharmacy-hotspot-bubble"), false);
    assert.equal(render(Map, { ...props, zone: PHARMACY_ZONES[1] }).includes("pharmacy-hotspot-bubble"), false);
    delete globalThis.phase413Observation;
    const learn = render(Learn);
    for (const token of ["learn-adventure", "learn-objective-bar", 'aria-label="Current Objective"', 'data-onboarding-target="zone-selector"', 'data-onboarding-target="zone-tab-1"', 'data-onboarding-target="zone-tab-2"', 'aria-haspopup="menu"', 'aria-expanded="true"', "learn-zone-menu", "Start Stage 1"]) assert.ok(learn.includes(token), token);
    assert.equal(learn.includes("learn-zone-footer"), false);
    assert.equal(learn.includes("pharmacy-room-hotspot"), false, "Onboarding suppresses room observations");
} finally {
    await vite.close();
    for (const key of ["phase413Units", "phase413User", "phase413Observation"]) delete globalThis[key];
}
for (const [path, tokens] of [
    ["src/components/PharmacyMap/PharmacyMap.css", ["floorPathFlow", "stroke-dasharray: 7 7", "stroke-dasharray: 2 7", "backdrop-filter", "prefers-reduced-motion", "left: var(--mobile-x); top: var(--mobile-y)", "pharmacy-station-shadow"]],
    ["src/pages/Learn/Learn.css", ["height: 100dvh", "max-width: none", "safe-area-inset-bottom", "learn-floating-top-left", "learn-objective-bar"]],
    ["src/components/Layout/AppLayout.css", [".app-main-viewport.is-learn-map", "pointer-events: none", "pointer-events: auto", "backdrop-filter"]],
    ["src/pages/Learn/Learn.jsx", ["onboardingActive || isZoneMenuOpen", "if (!isZoneMenuOpen || onboardingActive) return", "zoneMenuRef.current?.contains", "handleAttemptLevel(event, objective.level)", "hotspotsDisabled={Boolean(modalOpen || onboardingActive || narrativeBeat)}"]],
    ["src/components/PharmacyMap/PharmacyMap.jsx", ["setTimeout(() => setObservation(null), 9000)", "clearTimeout(timer)", 'event.key === "Escape"', "otherModalOpen", "onAttemptLevel?.(event, level)", "onSelectNpc?.(pin)"]]
]) for (const token of tokens) assert.ok((await read(path)).includes(token), token);
console.log("Phase 4.13 bespoke desktop/mobile routes, 12 observations, objective priorities/replays/clearance, Bezier geometry, responsive floor paths, diegetic stations, onboarding selectors, hotspot isolation, and full-bleed HUD checks passed.");
