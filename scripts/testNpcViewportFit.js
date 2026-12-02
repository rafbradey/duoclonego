import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getNpcCaseById } from "../src/services/npcService.js";

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "npc-layout-case-fixtures", enforce: "pre",
    transform(source, id) {
        if (id.replaceAll("\\", "/").endsWith("/VNDialogue/VNDialogueBox.jsx")) return source.replace('useState({ lineIndex: 0, revealed: 0 })', 'useState({ lineIndex: globalThis.npcLayoutBeat || 0, revealed: 0 })');
        if (!id.replaceAll("\\", "/").endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return;
        return source.replace('useState("intro")', 'useState(globalThis.npcLayoutStage || "decision")')
            .replace('useState(() => selectRandomNpcQuestion(npcPin.id))', 'useState(() => globalThis.npcLayoutQuestion)');
    }
}] });
const fixtures = [];
try {
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const text = (value) => renderToStaticMarkup(createElement("span", null, value)).slice(6, -7);
    for (const [zoneIndex, zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[zoneIndex];
        for (const pin of zone.npcPins) for (const question of getNpcCaseById(pin.id).questions) {
            globalThis.npcLayoutQuestion = question;
            const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Modal, {
                npcPin: pin, zoneName: zone.zoneName, zoneAccent: zone.accentColor, unit, isUnitUnlocked: true,
                user: { completed_lessons: unit.normalLevels.map((level) => level.id), completed_npcs: [] }, onClose: () => {}
            })));
            assert.ok(html.includes("npc-encounter-overlay npc-encounter-decision"));
            for (const value of Object.values(question.orderContext || question.rxOrder || {})) assert.ok(html.includes(text(value)), value);
            assert.ok(html.includes("vn-dual-stage") && html.includes("vn-scene-footer"));
            if (question.type === "tall_man") assert.ok(html.includes("tm-guided-frame") && html.includes("tm-preview-deck"));
            else assert.equal((html.match(/role="radio"/g) || []).length, question.choices.length);
            const definition = getNpcCaseById(pin.id);
            for (const beat of [0, 1, 2]) {
                globalThis.npcLayoutStage = "intro";
                globalThis.npcLayoutBeat = beat;
                const props = { npcPin: pin, zoneName: zone.zoneName, zoneAccent: zone.accentColor, unit, isUnitUnlocked: true,
                    user: { completed_lessons: unit.normalLevels.map((level) => level.id), completed_npcs: [] }, onClose: () => {} };
                const briefing = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Modal, props)));
                for (const value of ["npc-briefing-card", text(question.scenario), text(pin.sceneTitle), `Beat ${beat + 1} of 3`, `+${definition.diamondsReward}`, `+${definition.xpReward} XP`]) assert.ok(briefing.includes(value), value);
                assert.equal((briefing.match(/npc-beat-dot is-current/g) || []).length, 1);
                assert.equal((briefing.match(/npc-beat-dot is-read/g) || []).length, beat);
                assert.equal(briefing.includes('role="radio"'), false);
                if (beat === 0) {
                    const replay = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Modal, { ...props, user: { ...props.user, completed_npcs: [pin.id] } })));
                    assert.ok(replay.includes("Practice Replay · Claimed"));
                    assert.equal(replay.includes(`+${definition.diamondsReward}`), false);
                }
            }
            globalThis.npcLayoutStage = "decision";
            globalThis.npcLayoutBeat = 0;
            fixtures.push({ title: `${zone.zoneName} / ${pin.checkpointLabel} / ${question.id}`, html });
        }
    }
    assert.equal(fixtures.length, 24);
    const css = await readFile(new URL("../src/components/PharmacyMap/NpcEncounterModal.css", import.meta.url), "utf8");
    for (const token of ["@media (min-width: 769px)", "max-height: 100dvh", "overflow: hidden", "padding: 12px 20px", "max-height: 135px", "min-height: 96px", "padding: 12px 18px", "overflow: visible", "padding: 10px 14px", "@media (max-width: 768px)"]) assert.ok(css.includes(token), token);
    for (const token of ["max-width: 680px", "max-height: 175px", "npcSceneCardEnter 200ms ease-out", "prefers-reduced-motion", "npc-encounter-intro .vn-cast-slot"]) assert.ok(css.includes(token), token);
    console.log("NPC briefing checks passed: all 24 scenarios, three live dialogue beats, reward/replay stakes, shared card anchor, responsive framing and reduced-motion guards.");
    console.log("NPC viewport-fit presentation checks passed: all 24 decision cases retain full clinical metadata, controls, Tall Man preview, dual cast and CTA; desktop-only sizing and mobile fallback verified.");
    if (process.env.NPC_VIEWPORT_PREVIEW === "1") {
        const { createServer: createHttpServer } = await import("node:http");
        const styles = ["/src/index.css", "/src/components/PillyDialogue/PillyDialogueBox.css", "/src/components/VNDialogue/VNDialogueBox.css", "/src/components/QuestionCard/QuestionRenderer.css", "/src/components/QuestionCard/TallManQuestion.css", "/src/components/TallManText/TallManText.css", "/src/components/AudioPronounceButton/AudioPronounceButton.css", "/src/components/PharmacyMap/NpcEncounterModal.css"];
        const http = createHttpServer((request, response) => {
            if (!request.url.startsWith("/__npc-fit")) return vite.middlewares(request, response, () => { response.statusCode = 404; response.end(); });
            const index = Number(new URL(request.url, "http://localhost").searchParams.get("case")) || 0;
            const fixture = fixtures[index] || fixtures[0];
            response.setHeader("Content-Type", "text/html");
            response.end(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${fixture.title}</title>${styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("")}</head><body>${fixture.html}</body></html>`);
        });
        await new Promise((resolve) => http.listen(5187, "127.0.0.1", resolve));
        console.log("Read-only NPC layout fixtures: http://127.0.0.1:5187/__npc-fit?case=0 (cases 0-23)");
        await new Promise((resolve) => { process.once("SIGINT", () => http.close(resolve)); process.once("SIGTERM", () => http.close(resolve)); });
    }
} finally { delete globalThis.npcLayoutQuestion; delete globalThis.npcLayoutStage; delete globalThis.npcLayoutBeat; await vite.close(); }
