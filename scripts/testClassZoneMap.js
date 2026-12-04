import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
    const service = await vite.ssrLoadModule("/src/services/classZoneService.js");
    const cms = await vite.ssrLoadModule("/src/services/cmsService.js");
    const { PHARMACY_ZONES } = await vite.ssrLoadModule("/src/data/pharmacyZones.js");
    const { default: ClassMap, ClassZoneBriefing } = await vite.ssrLoadModule("/src/pages/Learn/ClassZoneView.jsx");
    const before = cms.exportCurriculumJson();
    const pairs = cms.getEffectiveLasaPairRecords().slice(0, 12);
    const render = (Component, props) => renderToStaticMarkup(createElement(MemoryRouter, {}, createElement(Component, props)));
    for (const room of PHARMACY_ZONES) {
        for (const count of [1, 2, 3]) {
            const published = service.publishCustomZone({ title: "Class map regression", backdropKey: room.zoneKey, drillMode: "mixed", pairRefs: pairs.slice(0, count === 1 ? 1 : count === 2 ? 8 : 12).map(pair => pair.id) });
            assert.ok(published.ok, published.error);
            const manifest = published.manifest;
            assert.equal(service.getClassZoneMapState(manifest).stages.length, count);
            let html = render(ClassMap, { manifest });
            assert.equal((html.match(/class="pharmacy-map-node /g) || []).length, count);
            assert.equal((html.match(/class="pharmacy-map-node active/g) || []).length, 1);
            assert.equal((html.match(/class="pharmacy-map-node locked/g) || []).length, count - 1);
            assert.equal((html.match(/<path class="segment-/g) || []).length, (count - 1) * 2);
            assert.ok(!html.includes("pharmacy-npc-node"));
            assert.ok(!html.includes("class-stage-grid"));
            assert.ok(!html.includes("pharmacy-star-badge"));
            assert.ok(html.includes(`/class/${manifest.code}/stage/stage_1`));
            const lastAnchor = count === 1 ? 0 : room.nodePositions.length - 2;
            assert.ok(html.includes(`--node-x:${room.nodePositions[lastAnchor].x}%`));
            assert.ok(html.includes(`--mobile-y:${room.mobileNodePositions[lastAnchor].y}%`));
            assert.ok(html.includes(`zone-${room.zoneKey.replaceAll("_", "-")}`));
            const briefing = render(ClassZoneBriefing, { manifest });
            const briefingText = briefing.replace(/<[^>]+>/g, "");
            for (const pair of manifest.frozenSnapshot.pairs) { assert.ok(briefingText.includes(pair.drugA.tallManName)); assert.ok(briefingText.includes(pair.drugB.tallManName)); }
            const other = service.publishCustomZone({ title: "Other class", backdropKey: room.zoneKey, drillMode: "spotter", pairRefs: [pairs[0].id] }).manifest;
            for (const stage of manifest.frozenSnapshot.stages) {
                assert.ok(service.recordClassStageResult({ code: manifest.code, revision: manifest.revision, stageId: stage.id, correctCount: 4, totalQuestions: 5 }).ok);
                const state = service.getClassZoneMapState(manifest);
                assert.equal(state.currentStage.index, Math.min(stage.index + 1, count));
                assert.ok(state.currentStage.unlocked);
                assert.equal(state.stages.filter(s => !s.unlocked).length, Math.max(0, count - stage.index - 1));
            }
            const complete = service.getClassZoneMapState(manifest);
            assert.ok(complete.stages.every(stage => stage.completed && stage.unlocked));
            assert.equal(complete.currentStage.id, `stage_${count}`);
            assert.deepEqual(service.getClassStageProgress(other.code, other.revision), {});
            assert.deepEqual(service.getClassStageProgress(manifest.code, manifest.revision + 1), {});
            html = render(ClassMap, { manifest });
            assert.equal((html.match(/class="pharmacy-map-node completed/g) || []).length, count);
            assert.equal((html.match(/class="segment-completed/g) || []).length, (count - 1) * 2);
            service.deleteCustomZone(manifest.code); service.deleteCustomZone(other.code);
        }
    }
    // Ignore the export timestamp when checking that class map reads/results did not alter core data.
    assert.deepEqual(JSON.parse(cms.exportCurriculumJson()).overrides, JSON.parse(before).overrides);
    console.log("Class Zone maps passed: four rooms, 1–3 stages, shared canvas/paths/nodes, locks, completion, briefing and code/revision progress isolation.");
} finally { await vite.close(); }
