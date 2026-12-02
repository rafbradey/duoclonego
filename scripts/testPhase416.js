import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const expected = {
    storage_crates: [9, 80, 20, 81], storage_bay: [34, 20, 22, 46], storage_fridge: [88, 23, 83, 15],
    shelving_bins: [21, 17, 72, 15], shelving_stool: [13, 80, 29, 50], shelving_cart: [92, 82, 82, 82],
    counter_window: [27, 13, 68, 14], counter_terminal: [69, 13, 27, 45], counter_tray: [89, 87, 15, 86],
    booth_desk: [50, 12, 65, 13], booth_glass: [11, 24, 35, 50], booth_tablet: [90, 84, 17, 83]
};
// User explicitly selected exact authored coordinates over the conflicting >=12-unit audit.
// Keep exceptions specific and measured; all other landmarks must still meet the threshold.
const approvedSpacingExceptions = { shelving_bins: 7, shelving_stool: Math.sqrt(65), counter_terminal: Math.sqrt(130), booth_glass: Math.sqrt(37) };
const baselineSource = execFileSync("git", ["-c", "safe.directory=D:/3/duoclonego", "show", "HEAD:src/data/pharmacyZones.js"], { encoding: "utf8" });
const baseline = await import(`data:text/javascript;base64,${Buffer.from(baselineSource).toString("base64")}`);
// HEAD may already contain Phase 4.16; compare the legacy projection on both sides.
const withoutNewCoords = (zones) => zones.map((zone) => ({ ...zone, roomHotspots: zone.roomHotspots.map((hotspot) => {
    const legacy = { ...hotspot }; delete legacy.desktopCoords; delete legacy.mobileCoords; return legacy;
}) }));
assert.deepEqual(withoutNewCoords(PHARMACY_ZONES), withoutNewCoords(baseline.PHARMACY_ZONES), "All stage/checkpoint routes, hotspot legacy fields, text and progression metadata stay unchanged");
let count = 0;
for (const zone of PHARMACY_ZONES) {
    const waypoints = [...zone.mobileNodePositions, ...zone.npcPins.map((pin) => pin.mobilePos)];
    assert.equal(waypoints.length, 9);
    for (const hotspot of zone.roomHotspots) {
        count++;
        assert.deepEqual([hotspot.desktopCoords.x, hotspot.desktopCoords.y, hotspot.mobileCoords.x, hotspot.mobileCoords.y], expected[hotspot.id]);
        assert.deepEqual(hotspot.desktopCoords, { x: hotspot.x, y: hotspot.y });
        assert.ok(hotspot.mobileCoords.x >= 12 && hotspot.mobileCoords.x <= 88 && hotspot.mobileCoords.y >= 10 && hotspot.mobileCoords.y <= 90);
        const distance = Math.min(...waypoints.map((point) => Math.hypot(point.x - hotspot.mobileCoords.x, point.y - hotspot.mobileCoords.y)));
        if (Object.hasOwn(approvedSpacingExceptions, hotspot.id)) assert.ok(Math.abs(distance - approvedSpacingExceptions[hotspot.id]) < 1e-9);
        else assert.ok(distance >= 12, `${hotspot.id}: ${distance}`);
    }
    const webp = await readFile(new URL(`../src/assets/zones/zone-${zone.zoneKey.replaceAll("_", "-")}-mobile.webp`, import.meta.url));
    assert.equal(webp.toString("ascii", 0, 4), "RIFF"); assert.equal(webp.toString("ascii", 8, 12), "WEBP");
    let dimensions = null;
    for (let offset = 12; offset + 8 < webp.length;) {
        const type = webp.toString("ascii", offset, offset + 4), length = webp.readUInt32LE(offset + 4), start = offset + 8;
        if (type === "VP8X") dimensions = [1 + webp.readUIntLE(start + 4, 3), 1 + webp.readUIntLE(start + 7, 3)];
        if (type === "VP8 ") dimensions ||= [webp.readUInt16LE(start + 6) & 0x3fff, webp.readUInt16LE(start + 8) & 0x3fff];
        if (type === "VP8L") { const bits = webp.readUInt32LE(start + 1); dimensions ||= [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)]; }
        offset += 8 + length + (length % 2);
    }
    assert.deepEqual(dimensions, [900, 1600]);
}
assert.equal(count, 12);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase416-hotspot-interactions", enforce: "pre",
    transform(source, id) {
        if (!id.includes("phase416-harness")) return;
        return source.replace('import { Fragment, useEffect, useState } from "react";', 'import { Fragment } from "react"; const { useEffect, useState } = globalThis.phase416Hooks;')
            .replace('import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";', 'const useGuideModalOpen = () => false;');
    }
}] });
try {
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { getZoneBackdropAssets } = await vite.ssrLoadModule("/src/config/zoneAssets.js");
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        assert.ok(getZoneBackdropAssets(zone.zoneKey).mobile.endsWith(`zone-${zone.zoneKey.replaceAll("_", "-")}-mobile.webp`));
        const props = { unit: allUnits[index], unitIdx: index, zone, user: {}, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(allUnits[index], {}) };
        const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Map, props)));
        assert.equal((html.match(/class="pharmacy-room-hotspot"/g) || []).length, 3);
        for (const hotspot of zone.roomHotspots) {
            for (const [name, value] of [["x", hotspot.x], ["y", hotspot.y], ["mobile-x", hotspot.mobileCoords.x], ["mobile-y", hotspot.mobileCoords.y]]) assert.ok(html.includes(`--hotspot-${name}:${value}%`));
        }
        assert.equal((html.match(/aria-pressed="false"/g) || []).length, 3);
        assert.equal(renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Map, { ...props, isUnitUnlocked: false }))).includes("pharmacy-room-hotspot"), false);
        // Backward-compatible coordinate fallback for legacy/custom room definitions.
        const legacyZone = { ...zone, roomHotspots: zone.roomHotspots.map((entry) => ({ id: entry.id, label: entry.label, observation: entry.observation, x: entry.x, y: entry.y })) };
        const legacyHtml = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Map, { ...props, zone: legacyZone })));
        for (const hotspot of zone.roomHotspots) assert.ok(legacyHtml.includes(`--hotspot-mobile-x:${hotspot.x}%`));
    }
    let cursor = 0, dirty = false; const slots = [], effects = [], cleanups = [];
    globalThis.phase416Hooks = {
        useState(initial) { const index = cursor++; if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial; return [slots[index], (value) => { const next = typeof value === "function" ? value(slots[index]) : value; if (next !== slots[index]) dirty = true; slots[index] = next; }]; },
        useEffect(effect, deps) { const index = cursor++; const previous = slots[index]; if (!previous || deps.some((value, i) => previous[i] !== value)) { slots[index] = deps; effects.push(() => { cleanups[index]?.(); cleanups[index] = effect(); }); } }
    };
    globalThis.window = new EventTarget();
    const { default: LiveMap } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx?phase416-harness");
    const zone = PHARMACY_ZONES[0];
    const props = { unit: allUnits[0], unitIdx: 0, zone, user: {}, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(allUnits[0], {}) };
    const renderMap = (overrides = {}) => {
        let element;
        do { dirty = false; cursor = 0; element = LiveMap({ ...props, ...overrides }); } while (dirty);
        while (effects.length) effects.shift()();
        return element;
    };
    const find = (node, predicate) => {
        if (Array.isArray(node)) return node.flatMap((child) => find(child, predicate));
        if (!isValidElement(node)) return [];
        return [...(predicate(node) ? [node] : []), ...find(node.props.children, predicate)];
    };
    const hotspotButton = (node, index = 0) => find(node, (entry) => entry.props["aria-label"] === `Inspect ${zone.roomHotspots[index].label}`)[0];
    const bubbles = (node) => find(node, (entry) => entry.props.className === "pharmacy-hotspot-bubble");
    let tree = renderMap();
    hotspotButton(tree).props.onClick(); tree = renderMap();
    assert.equal(hotspotButton(tree).props["aria-pressed"], true); assert.ok(hotspotButton(tree).props.className.includes("is-selected")); assert.equal(bubbles(tree).length, 1);
    hotspotButton(tree).props.onClick(); tree = renderMap();
    assert.equal(hotspotButton(tree).props["aria-pressed"], false); assert.equal(bubbles(tree).length, 0);
    hotspotButton(tree).props.onClick(); tree = renderMap(); hotspotButton(tree, 1).props.onClick(); tree = renderMap();
    assert.equal(find(tree, (entry) => entry.props["aria-pressed"] === true).length, 1); assert.equal(hotspotButton(tree, 1).props["aria-pressed"], true);
    window.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })); tree = renderMap(); assert.equal(bubbles(tree).length, 0);
    hotspotButton(tree).props.onClick(); tree = renderMap();
    assert.equal(bubbles(renderMap({ hotspotsDisabled: true })).length, 0); assert.equal(bubbles(renderMap()).length, 0, "A dismissed modal observation does not reappear");
    hotspotButton(renderMap()).props.onClick(); tree = renderMap();
    find(tree, (entry) => entry.props["aria-label"] === "Close observation")[0].props.onClick(); assert.equal(bubbles(renderMap()).length, 0);
    cleanups.forEach((cleanup) => cleanup?.());
} finally { await vite.close(); delete globalThis.phase416Hooks; delete globalThis.window; }
const css = await read("src/components/PharmacyMap/PharmacyMap.css");
for (const token of ["left: var(--hotspot-x)", "top: var(--hotspot-y)", "left: var(--hotspot-mobile-x)", "top: var(--hotspot-mobile-y)", "aspect-ratio: 9 / 16", "height: auto; min-height: 760px; margin-top: 0", "width: 34px; height: 34px", ".pharmacy-room-hotspot.is-selected", "right: 0.75rem", "max-width: 420px", "safe-area-inset-bottom", "overflow-wrap: anywhere", "prefers-reduced-motion", ".pharmacy-room-hotspot > span { display: none; }", "width: 46px; height: 46px", "pointer-events: none", "pointer-events: auto"]) assert.ok(css.includes(token), token);
for (const obsolete of ["translate: 0 -70px", "1500px", "margin-top: -86px"]) assert.equal(css.includes(obsolete), false);
console.log("Phase 4.16 exact responsive landmark coordinates, unchanged routes/legacy fields, 12 bounds audits with 4 approved spacing exceptions, four 900×1600 backdrops, SSR variables/fallbacks, live toggle/selection/Escape/modal/close behavior and mobile CSS guards passed.");
