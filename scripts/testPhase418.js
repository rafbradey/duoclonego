import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getNpcCaseById } from "../src/services/npcService.js";
import users from "../src/data/user.json" with { type: "json" };
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const expected = { rx_pad: [960,640], inventory_clipboard: [960,640], shelf_bin_label: [960,440], counseling_sheet: [960,560], memory_vial: [256,256], quarantine_tray: [256,256], shop_pedestal: [320,160] };
for (const [key, dimensions] of Object.entries(expected)) {
    const png = await readFile(new URL(`../src/assets/props/prop-${key.replaceAll("_", "-")}.png`, import.meta.url));
    assert.deepEqual([...png.subarray(0,8)], [137,80,78,71,13,10,26,10]);
    assert.equal(png.toString("ascii",12,16), "IHDR");
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], dimensions);
    assert.equal(png[25],6,"RGBA color type");
}
globalThis.phase418User = { ...users[0], seen_guides: { practice_hub: true, shop: true }, xp: 0 };
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase418-loaded-views", enforce: "pre",
    transform(source, id) {
        const path = id.replaceAll("\\", "/");
        if (path.endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return source.replace('useState("intro")', 'useState("decision")')
            .replace('useState("inspect")', 'useState(globalThis.phase418Decision || "inspect")')
            .replace('useState(() => selectRandomNpcQuestion(npcPin.id))','useState(() => globalThis.phase418Question)');
        if (["/Practice/Practice.jsx", "/Shop/Shop.jsx"].some((suffix) => path.endsWith(suffix))) return source
            .replace('const [loading, setLoading] = useState(true);','const [loading, setLoading] = useState(false);')
            .replace('const [user, setUser] = useState(null);','const [user, setUser] = useState(globalThis.phase418User);');
    }
}] });
try {
    const { CLINICAL_PROPS, getClinicalPropAsset, getPropKeyForQuestionType } = await vite.ssrLoadModule("/src/config/propAssets.js");
    assert.deepEqual(Object.keys(CLINICAL_PROPS).sort(), Object.keys(expected).sort());
    for (const key of Object.keys(expected)) { assert.ok(getClinicalPropAsset(key)?.includes(`prop-${key.replaceAll("_", "-")}.png`)); assert.ok(!getClinicalPropAsset(key).includes("icon-energy")); }
    for (const key of ["missing","toString","constructor","__proto__",null,undefined]) assert.equal(getClinicalPropAsset(key), null);
    const mapping = { dispensing_defense: "rx_pad", multiple_choice: "inventory_clipboard", tall_man: "shelf_bin_label", sound_alike: "counseling_sheet" };
    for (const [type,key] of Object.entries(mapping)) assert.equal(getPropKeyForQuestionType(type),key);
    assert.equal(getPropKeyForQuestionType("toString"),"inventory_clipboard");
    const { default: Card } = await vite.ssrLoadModule("/src/components/ClinicalPropCard/ClinicalPropCard.jsx");
    const { default: Defense } = await vite.ssrLoadModule("/src/components/QuestionCard/DispensingDefenseQuestion.jsx");
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: Practice } = await vite.ssrLoadModule("/src/pages/Practice/Practice.jsx");
    const { default: Shop } = await vite.ssrLoadModule("/src/pages/Shop/Shop.jsx");
    const render = (component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component, props)));
    for (const key of Object.values(mapping)) for (const compact of [false,true]) {
        const html = render(Card, { propKey: key.replaceAll("_","-"), compact, headerTitle: "Clinical Sheet", badgeText: "Training", ariaLabel: "Read order", children: createElement("p",null,"Safe clinical content") });
        for (const token of ["clinical-prop-card",`clinical-prop-${key}`, "clinical-prop-content", "Clinical Sheet", "Read order", "Safe clinical content"]) assert.ok(html.includes(token),token);
        assert.equal(html.includes("is-compact"),compact);
        assert.equal(/prop-(rx-pad|inventory-clipboard|shelf-bin-label|counseling-sheet)\.png/.test(html), false, "Variable-size documents must not reference raster frames");
        assert.equal(html.includes("<img"), false);
        if (key === "shelf_bin_label") assert.ok(html.includes("clinical-prop-grommet"));
        else assert.ok(html.includes('preserveAspectRatio="xMidYMid meet"'));
        if (key === "rx_pad") assert.ok(html.includes("clinical-prop-signature"));
    }
    for (const [zoneIndex,zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[zoneIndex];
        for (const pin of zone.npcPins) for (const question of getNpcCaseById(pin.id).questions) {
            globalThis.phase418Question = question;
            globalThis.phase418Decision = "inspect";
            const inspectHtml = render(Modal, { npcPin: pin, zoneName: zone.zoneName, zoneAccent: zone.accentColor, unit, user: { ...globalThis.phase418User, completed_lessons: unit.normalLevels.map((level) => level.id) }, isUnitUnlocked: true, onClose: () => {} });
            for (const token of ["clinical-prop-card",`clinical-prop-${mapping[question.type]}`,"vn-dual-stage", "vn-inspect-button"]) assert.ok(inspectHtml.includes(token),token);
            globalThis.phase418Decision = "decide";
            const html = render(Modal, { npcPin: pin, zoneName: zone.zoneName, zoneAccent: zone.accentColor, unit, user: { ...globalThis.phase418User, completed_lessons: unit.normalLevels.map(level => level.id) }, isUnitUnlocked: true, onClose() {} });
            assert.ok(html.includes("vn-dual-stage") && html.includes("vn-inspect-button"));
            if (question.type === "tall_man") assert.ok(html.includes("tm-guided-frame") && inspectHtml.includes("npc-evidence-grid"));
            else assert.equal((html.match(/role="radio"/g)||[]).length,4);
            if (question.type === "sound_alike") assert.ok(inspectHtml.includes("is-audio") && inspectHtml.includes("audio-pronounce"));
            if (question.type === "dispensing_defense") {
                const defense = render(Defense,{ question, selectedAnswer: question.choices[0], onSelect: () => {} });
                for (const token of ["clinical-prop-card","clinical-prop-rx_pad","Simulated Prescription Order","Patient","Prescriber","Indication","Ordered medication","Dosage / formulation","Quantity",question.rxOrder.alertNote]) assert.ok(defense.includes(token),token);
                assert.equal((defense.match(/role="radio"/g)||[]).length,4);
                assert.ok(defense.includes('aria-checked="true"'));
            }
        }
    }
    const practice = render(Practice,{});
    for (const token of ["prop-memory-vial.png","prop-quarantine-tray.png",'data-guide-target="practice-modes"','data-guide-target="practice-reference-search"',"app-icon"]) assert.ok(practice.includes(token),token);
    const lockedShop = render(Shop, {});
    assert.ok(lockedShop.includes('data-testid="shop-locked-gate"'), "Shop stays gated before Stage 1 + first earned Diamond");
    globalThis.phase418User = { ...globalThis.phase418User, completed_lessons: ["level_001"], earned_diamonds: 65 };
    const shop = render(Shop,{});
    for (const token of ["prop-shop-pedestal.png","shop-costume-stage",'data-guide-target="shop-powerups"','data-guide-target="shop-balances"','data-guide-target="shop-customizations"',"Profile Avatars","Profile Emblems","Pilly Costumes","Requires Lv.","Milestone Exclusive"]) assert.ok(shop.includes(token),token);
    assert.equal((shop.match(/class="shop-pedestal-img"/g)||[]).length,5);
} finally { await vite.close(); delete globalThis.phase418User; delete globalThis.phase418Question; delete globalThis.phase418Decision; }
const css = await read("src/components/ClinicalPropCard/ClinicalPropCard.css");
for (const token of ["#241f1c","#534b45","#166d46","#1e5a9c","#5d3ea8","#f8f6f0","#1e293b","#f9fafb","#8c6239","#6b4423","#f1f5f9","#f0fdf4","aspect-ratio: 1","aspect-ratio: 3","repeating-linear-gradient","max-width: 680px","padding: 12px","max-width: 768px","max-width: 480px","prefers-reduced-motion"]) assert.ok(css.includes(token),token);
for (const token of ["border-image", "--clinical-prop-frame", "url(", "background-size: 100% 100%"]) assert.ok(!css.includes(token), `No raster frame: ${token}`);
// All regular selectors are local to the prop component; global hub/VN colors cannot leak.
for (const line of css.split("\n").filter((line) => line.includes(" {") && !line.trim().startsWith("@"))) assert.ok(line.trim().startsWith(".clinical-prop-"),line);
const luminance = (hex) => { const rgb = hex.match(/[a-f0-9]{2}/gi).map((v) => parseInt(v,16)/255).map((v) => v<=.04045?v/12.92:((v+.055)/1.055)**2.4); return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722; };
for (const paper of ["f8f6f0","f9fafb","f1f5f9","f0fdf4","ffffff"]) for (const ink of ["241f1c","1e293b","534b45"]) assert.ok((luminance(paper)+.05)/(luminance(ink)+.05)>7);
const tm = await read("src/components/QuestionCard/TallManQuestion.css");
for (const token of [".clinical-prop-shelf_bin_label .tm-compact", "background: #ffffff; color: #1a1715; border-color: #1e5a9c", "#4a433d"]) assert.ok(tm.includes(token));
assert.ok((await read("src/pages/Practice/Practice.css")).includes("prefers-reduced-motion"));
console.log("Phase 4.18 passed: seven RGBA props and safe registry mappings; four CSS/SVG stationery variants without raster frames; all 24 NPC decisions and Rx order fields/choices; scoped >7:1 paper ink, compact Tall Man, Practice props and five Shop pedestals with guide/economy anchors preserved.");
