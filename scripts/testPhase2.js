import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";

// Render the real Vite-transformed components without opening a browser or changing user storage.
const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
    const { default: PharmacyMap } = await server.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    const { default: NpcEncounterModal } = await server.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: PharmacyZoneBackdrop } = await server.ssrLoadModule("/src/components/PharmacyMap/PharmacyZoneBackdrop.jsx");
    const { getZoneBackdropAsset, getZoneBackdropAssets } = await server.ssrLoadModule("/src/config/zoneAssets.js");
    const { PHARMACY_ZONES, getZoneByUnitId } = await server.ssrLoadModule("/src/data/pharmacyZones.js");
    const { allUnits } = await server.ssrLoadModule("/src/data/levels/index.js");
    const { getUnitMasteryStatus } = await server.ssrLoadModule("/src/services/lessonService.js");
    const { getProgressionQuests } = await server.ssrLoadModule("/src/services/questService.js");
    const mastered = {
        completed_npcs: PHARMACY_ZONES.flatMap((zone) => zone.npcPins.map((pin) => pin.id)),
        completed_lessons: allUnits.flatMap((unit) => unit.levels.map((level) => level.id)),
        level_stars: Object.fromEntries(allUnits.flatMap((unit) => unit.levels.map((level) => [level.id, 4])))
    };
    const render = (component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component, props)));
    assert.equal(PHARMACY_ZONES.length, 4);
    assert.equal(getZoneByUnitId("missing"), null);
    assert.deepEqual(getZoneBackdropAssets("missing"), { desktop: null, mobile: null });
    const fallback = render(PharmacyZoneBackdrop, { zoneKey: "missing", isLocked: true });
    assert.ok(fallback.includes('<svg class="pharmacy-backdrop is-locked"'));
    assert.equal(fallback.includes("<picture"), false);
    for (const [index, unit] of allUnits.entries()) {
        const zone = getZoneByUnitId(unit.id);
        const { desktop, mobile } = getZoneBackdropAssets(zone.zoneKey);
        const baseName = `zone-${zone.zoneKey.replaceAll("_", "-")}`;
        assert.ok(desktop.endsWith(`/${baseName}.webp`));
        assert.ok(mobile.endsWith(`/${baseName}-mobile.webp`));
        assert.equal(getZoneBackdropAsset(zone.zoneKey), desktop);
        for (const isLocked of [false, true]) {
            const backdrop = render(PharmacyZoneBackdrop, { zoneKey: zone.zoneKey, isLocked });
            assert.ok(backdrop.includes(`<picture class="pharmacy-backdrop-picture ${isLocked ? "is-locked" : ""}" aria-hidden="true">`));
            assert.ok(backdrop.includes(`<source media="(max-width: 768px)" srcSet="${mobile}"/>`));
            assert.ok(backdrop.includes(`<img src="${desktop}" alt=""`));
            assert.equal(backdrop.includes("<svg"), false);
        }
        assert.equal(zone, PHARMACY_ZONES[index]);
        assert.equal(zone.nodePositions.length, unit.levels.length);
        for (const { x, y } of zone.nodePositions) {
            assert.ok(x >= 12 && x <= 88 && y >= 24 && y <= 80);
        }
        const props = {
            unit, unitIdx: index, zone, user: mastered, isUnitUnlocked: true,
            unitMastery: getUnitMasteryStatus(unit, mastered),
            prevUnitMastery: index > 0 ? getUnitMasteryStatus(allUnits[index - 1], mastered) : null,
            activeProgressionQuests: [],
            onAttemptLevel: () => {}, onOpenOverview: () => {}, onOpenGuidebook: () => {}, onSelectNpc: () => {}
        };
        const html = render(PharmacyMap, props);
        assert.equal((html.match(/class="pharmacy-map-node /g) || []).length, 6);
        assert.equal((html.match(/class="pharmacy-star-badge platinum"/g) || []).length, 6);
        assert.equal((html.match(/class="segment-completed"/g) || []).length, 8);
        assert.ok(html.includes(`/unit/${unit.id}/mastery`));
        for (const level of unit.levels) assert.ok(html.includes(`id="${level.id}"`));
        assert.ok(html.includes(zone.npcPin.role));

        // A locked preview must block even historical completed/replayable levels.
        const locked = render(PharmacyMap, { ...props, isUnitUnlocked: false });
        assert.equal((locked.match(/ aria-disabled="true"/g) || []).length, 9);
        assert.equal(/href="\/(lesson|unit)\//.test(locked), false);
        if (index > 0) assert.equal(locked.includes("pharmacy-gate-banner"), false);

        const activeProgressionQuests = getProgressionQuests(null).filter((quest) => zone.progressionQuestIds.includes(quest.id));
        assert.ok(activeProgressionQuests.length > 0);
        const fresh = render(PharmacyMap, { ...props, user: null, activeProgressionQuests, unitMastery: getUnitMasteryStatus(unit, null), isUnitUnlocked: index === 0 });
        assert.equal(fresh.includes('href="/quests"'), false, "The duplicate map-toolbar Quest pill stays removed; node Compass badges remain below.");
        assert.ok(fresh.includes('class="pharmacy-node-quest"'));
        assert.ok(fresh.includes('class="pharmacy-npc-node locked"'));
        for (const stage of [2, 4, 5]) assert.ok(fresh.includes(index === 0 ? `Unlocks after Stage ${stage}` : "Zone Locked"));
        assert.equal((fresh.match(/class="pharmacy-npc-node locked/g) || []).length, 3);
        const preview = render(NpcEncounterModal, { npcPin: zone.npcPin, zoneName: zone.zoneName, unit, isUnitUnlocked: false, user: null, onClose: () => {} });
        assert.ok(preview.includes("Encounter locked"));
        assert.equal(preview.includes("Start Case Challenge"), false);
        assert.ok(preview.includes(zone.npcPin.challengeMode));
        assert.equal(/href="\/(lesson|unit)\//.test(preview), false);
    }
    console.log("Phase 2 component-render checks passed for all 4 zones.");
} finally {
    await server.close();
}
