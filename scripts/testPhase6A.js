import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: key => storage.delete(key) };
globalThis.window = new EventTarget();
window.localStorage = localStorage;
const users = await import("../src/services/userService.js");
const primer = await import("../src/services/termPrimerService.js");
const cms = await import("../src/services/cmsService.js");
const { allLevels } = await import("../src/data/levels/index.js");
const { prepareSessionLesson } = await import("../src/services/lessonEngine.js");
await users.getCurrentUser();
const original = await users.getCurrentUser();
const overrides = cms.loadCmsOverrides();
const ids = Array.from({ length: 11 }, (_, i) => `lasa_${String(i + 1).padStart(3, "0")}`);
const run = { lasaPairIds: [...ids, "lasa_050"], questions: [
    ...ids.slice(0, 7).map(lasaId => ({ lasaId })),
    { type: "matching", lasaId: ids[0], pairs: ids.slice(7).map(lasaId => ({ lasaId })) }
] };
try {
    users.activateDemoAccount({ id: "phase6-a", role: "student" });
    users.setUserProfileCache({ seen_lasa_pairs: [null, 8, " ", " lasa_050 ", "lasa_050"], srs_records: {} });
    assert.deepEqual((await users.getCurrentUser()).seen_lasa_pairs, ["lasa_050"]);
    assert.deepEqual(primer.extractLessonPairIds(run), ids);
    assert.equal(primer.getNewTermsForLesson(run, await users.getCurrentUser()).length, 11);
    assert.deepEqual(primer.extractLessonPairIds({ questions: [{ pairId: " lasa_001 " }, { lasaId: "lasa_001" }] }), ["lasa_001"]);
    assert.deepEqual(primer.extractLessonPairIds({ lasaPairIds: ["lasa_002"], questions: [{}] }), ["lasa_002"]);
    for (const flag of ["isPractice", "isTrial", "isClassZone"]) assert.deepEqual(primer.getNewTermsForLesson({ ...run, [flag]: true }, {}), []);
    const known = primer.getKnownLasaPairIds({ seen_lasa_pairs: [" lasa_001 "], srs_records: { lasa_002: {}, legacy: { lasaId: "lasa_003" } } });
    assert.ok(["lasa_001", "lasa_002", "lasa_003"].every(id => known.has(id)));
    assert.equal(primer.getNewTermsForLesson(run, { srs_records: { lasa_001: {} } }).length, 10);
    const baseline = await users.getCurrentUser();
    await users.markLasaPairsSeen([...ids, ids[0], null]);
    const seen = await users.getCurrentUser();
    for (const key of ["hearts", "xp", "srs_records", "level_stars", "performance_stats", "completed_lessons"]) assert.deepEqual(seen[key], baseline[key]);
    assert.deepEqual(primer.getNewTermsForLesson(run, seen), []);
    assert.equal(primer.getNewTermsForLesson(run, seen, { includeKnown: true }).length, 11);
    let events = 0; const onUpdate = () => events++;
    window.addEventListener("duoclongo:user-updated", onUpdate);
    await users.markLasaPairsSeen(ids);
    window.removeEventListener("duoclongo:user-updated", onUpdate);
    assert.equal(events, 0, "Already-seen IDs are a no-op");
    for (const level of allLevels.slice(0, 2)) for (let i = 0; i < 15; i++) {
        assert.ok(primer.getNewTermsForLesson(prepareSessionLesson(level), seen).every(pair => !seen.seen_lasa_pairs.includes(pair.id)));
    }
    users.activateDemoAccount({ id: "phase6-b", role: "student" });
    assert.deepEqual((await users.getCurrentUser()).seen_lasa_pairs, []);
    users.activateDemoAccount({ id: "phase6-a", role: "student" });
    assert.deepEqual((await users.getCurrentUser()).seen_lasa_pairs, seen.seen_lasa_pairs);
    assert.deepEqual(JSON.parse(localStorage.getItem("duoclongo_seen_terms_phase6-a")), seen.seen_lasa_pairs);
    localStorage.setItem("duoclongo_seen_terms_phase6-b", JSON.stringify(["lasa_049"]));
    users.activateDemoAccount({ id: "phase6-b", role: "student" });
    assert.deepEqual((await users.getCurrentUser()).seen_lasa_pairs, ["lasa_049"], "Hydrate only the selected account's cache");
    const queued = users.markLasaPairsSeen(["lasa_048"]);
    await Promise.resolve();
    users.activateDemoAccount({ id: "phase6-a", role: "student" });
    await assert.rejects(queued, /account changed/);
    users.resetDemoUserProgress();
    assert.deepEqual((await users.getCurrentUser()).seen_lasa_pairs, []);
    assert.equal(localStorage.getItem("duoclongo_seen_terms_phase6-a"), null);
    const pair = cms.getEffectiveLasaPairRecords()[0];
    assert.ok(cms.upsertCustomLasaPair({ id: pair.id, drugA: pair.drugA.genericName, drugB: pair.drugB.genericName,
        tallManA: pair.drugA.tallManName, tallManB: pair.drugB.tallManName, classA: "Updated class A", classB: "Updated class B",
        riskSummary: "Updated workshop safety anchor.", level: pair.level, confusionType: "lookalike_only", highAlert: true }).ok);
    const card = primer.buildTermBriefingCard(primer.getNewTermsForLesson({ questions: [{ lasaId: pair.id }] }, {})[0]);
    assert.equal(card.drugA.classOrIndication, "Updated class A");
    assert.equal(card.clinicalAnchor, "Updated workshop safety anchor.");
    assert.equal(card.drugA.canonicalAudioId, `${pair.id}_a`);
} finally { cms.saveCmsOverrides(overrides); users.setUserProfileCache(original); }

const writes = [];
let missing = ["seen_lasa_pairs"];
globalThis.phase6Cloud = {
    auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    from: () => ({ update: payload => ({ eq: async (_key, id) => {
        writes.push({ id, payload: structuredClone(payload) });
        const column = missing.find(key => key in payload);
        return column ? { error: { code: column === "seen_lasa_pairs" ? "PGRST204" : "42703", message: `column ${column} missing from schema cache` } } : { error: null };
    } }) })
};
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase6-fixtures", enforce: "pre",
    resolveId(source) { if (source === "./supabaseClient.js") return "\0phase6-cloud"; },
    load(id) { if (id === "\0phase6-cloud") return "export const supabase=globalThis.phase6Cloud;export const isSupabaseConfigured=true;export const IS_DEMO_MODE=false;"; },
    transform(source, id) {
        if (id.replaceAll("\\", "/").endsWith("/services/userService.js")) return source + '\nexport {updateCompatibleProfile as testCompatible, syncToCloud as testSync};export function testBind(){currentAuthUser={id:"cloud-6"};currentUser=normalizeUserData({id:"cloud-6",is_cloud:true,seen_lasa_pairs:[]});}';
    }
}] });
try {
    const cloudUsers = await vite.ssrLoadModule("/src/services/userService.js");
    await cloudUsers.getCurrentUser(); cloudUsers.testBind();
    assert.equal((await cloudUsers.testCompatible({ seen_lasa_pairs: ids, hearts: 5 }, "cloud-6")).error, null);
    assert.equal(writes.length, 2); assert.ok(!("seen_lasa_pairs" in writes[1].payload)); assert.equal(writes[1].payload.hearts, 5);
    missing = ["seen_lasa_pairs", "seen_guides", "has_completed_onboarding"];
    writes.length = 0;
    await cloudUsers.testSync(await cloudUsers.getCurrentUser());
    assert.equal(writes.length, 4); assert.ok(writes.every(w => w.payload.srs_records !== undefined), "Full payload is preserved, not downgraded to core fallback");
    assert.ok(!("seen_lasa_pairs" in writes.at(-1).payload));
    missing = []; writes.length = 0;
    await cloudUsers.markLasaPairsSeen(ids);
    await cloudUsers.testSync(await cloudUsers.getCurrentUser());
    assert.deepEqual(writes.at(-1).payload.seen_lasa_pairs, ids);
    const { default: Briefing } = await vite.ssrLoadModule("/src/components/NewTermBriefing/NewTermBriefing.jsx");
    const cards = cms.getEffectiveLasaPairRecords().slice(0, 2).map(primer.buildTermBriefingCard);
    const render = list => renderToStaticMarkup(createElement(Briefing, { cards: list, zoneName: "Storage", stageLabel: "Stage 1" }));
    const html = render(cards);
    for (const token of ['role="dialog"', 'aria-modal="true"', 'role="progressbar"', "1 OF 2", "tallman-highlight", "Exit to Map", "Skip Briefing", "Next Pair", cards[0].clinicalAnchor, cards[0].drugA.classOrIndication]) assert.ok(html.includes(token), token);
    assert.match(render(cards.slice(0, 1)), /START STAGE/);
    const source = await readFile(new URL("../src/pages/Lesson/LessonSession.jsx", import.meta.url), "utf8");
    assert.match(source, /stageIntroActive \|\| termBriefingActive/);
    assert.match(source, /captureBriefing\(prepared, userData\)/);
    const sql = await readFile(new URL("../supabase/migrations/08_phase6_seen_lasa_terms.sql", import.meta.url), "utf8");
    assert.match(sql, /ADD COLUMN IF NOT EXISTS seen_lasa_pairs JSONB NOT NULL DEFAULT '\[\]'::jsonb/);
} finally { await vite.close(); delete globalThis.phase6Cloud; }
console.log("Phase 6A passed: all sampled terms, replay/SRS exclusion, workshop metadata, per-account persistence/reset/queue guards, cloud compatibility, SSR and migration.");
