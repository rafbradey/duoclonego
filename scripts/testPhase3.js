import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { NPC_CASES } from "../src/data/npcCases.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getNpcCaseById, isNpcAvailable, selectRandomNpcQuestion } from "../src/services/npcService.js";
import { allUnits } from "../src/data/levels/index.js";
import { evaluateAnswer, createSession, recordSessionAnswer } from "../src/services/lessonEngine.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getGlobalQuests } from "../src/services/questService.js";
import lasaData from "../src/data/lasaData.json" with { type: "json" };
import audioMapping from "../src/data/audioMapping.json" with { type: "json" };

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
window.localStorage = localStorage;
// userService may already be imported by questService before window exists.
const users = await import("../src/services/userService.js");
await users.initializeUserAuth();
const { getLocalTodayDate } = await import("../src/services/streakService.js");
const today = getLocalTodayDate();
const knownNames = new Set(lasaData.entries.flatMap((pair) => [pair.tallManName, pair.confusedTallManName]));
const expectedTypes = ["multiple_choice", "tall_man", "dispensing_defense", "sound_alike"];
assert.equal(Object.keys(NPC_CASES).length, 12);
assert.equal(getNpcCaseById("unknown"), null);
assert.equal(getNpcCaseById("toString"), null);
assert.equal(selectRandomNpcQuestion("unknown"), null);
for (const [index, zone] of PHARMACY_ZONES.entries()) {
  for (const pin of zone.npcPins) {
    const npc = getNpcCaseById(pin.id);
    assert.ok(npc.questions.length >= 2);
    assert.equal(npc.unitId, zone.unitId);
    assert.equal(new Set(npc.questions.map((q) => q.id)).size, npc.questions.length);
    assert.equal(isNpcAvailable(pin, allUnits[index], null, true).available, false);
    const introductory = { completed_lessons: allUnits[index].normalLevels.slice(0, pin.unlockAfterLevelIndex).map((level) => level.id.replace(/^level_/, "lesson_")) };
    assert.equal(isNpcAvailable(pin, allUnits[index], introductory, true).available, true);
    assert.equal(isNpcAvailable(pin, allUnits[index], introductory, false).available, false);
    for (const question of npc.questions) {
        const pair = lasaData.entries.find((entry) => entry.id === question.lasaId);
        assert.ok(pair);
        assert.ok([pair.tallManName, pair.confusedTallManName].includes(question.correctAnswer));
        assert.equal(question.type, expectedTypes[index]);
        assert.ok(question.scenario && question.explanation && question.sourceUrl);
        if (question.choices) {
            assert.equal(question.choices.length, 4);
            assert.equal(new Set(question.choices).size, 4);
            question.choices.forEach((name) => assert.ok(knownNames.has(name), name));
            assert.ok(question.choices.includes(question.correctAnswer));
        }
        if (question.type === "tall_man") {
            assert.equal(question.prefix + question.expectedSegment + question.suffix, question.tallManName);
            assert.equal(evaluateAnswer(question, question.expectedSegment).isCorrect, true);
            const wrongCaseSeg = evaluateAnswer(question, question.expectedSegment.toLowerCase());
            assert.equal(wrongCaseSeg.isCorrect, false);
            assert.equal(wrongCaseSeg.isCaseMismatch, true);
            assert.equal(evaluateAnswer(question, "WRONG").isCorrect, false);
            assert.equal(evaluateAnswer({ ...question, isFinalTask: true }, question.tallManName).isCorrect, true);
            const wrongCaseFull = evaluateAnswer({ ...question, isFinalTask: true }, question.tallManName.toLowerCase());
            assert.equal(wrongCaseFull.isCorrect, false);
            assert.equal(wrongCaseFull.isCaseMismatch, true);
            const mixedAlt = question.tallManName.replace(/[A-Z]/g, (ch, i) => (i % 2 === 0 ? ch.toLowerCase() : ch));
            const mixedFlip = mixedAlt === question.tallManName
                ? question.tallManName.slice(0, 1).toUpperCase() + question.tallManName.slice(1).toLowerCase()
                : mixedAlt;
            const mixedCaseEval = evaluateAnswer({ ...question, isFinalTask: true }, mixedFlip);
            assert.equal(mixedCaseEval.isCorrect, false);
            assert.equal(mixedCaseEval.isCaseMismatch, true);
            const wrongDrugEval = evaluateAnswer({ ...question, isFinalTask: true }, "wrongdrug");
            assert.equal(wrongDrugEval.isCorrect, false);
            assert.equal(wrongDrugEval.isCaseMismatch, false);
            assert.ok(question.orderContext.dosage && question.orderContext.quantity && question.orderContext.indication);
        }
        if (question.type === "sound_alike") {
            assert.equal(question.subtype, "acoustic_mcq");
            assert.equal(question.audioDrugId, question.medicationId);
            assert.equal(question.audioDrugId, question.canonicalDrugId);
            assert.ok(audioMapping[question.audioDrugId]);
            await access(new URL(`../public${audioMapping[question.audioDrugId]}`, import.meta.url));
        }
        assert.equal(evaluateAnswer(question, question.correctAnswer).isCorrect, true);
        assert.equal(evaluateAnswer(question, "incorrect drug").isCorrect, false);
        const retry = selectRandomNpcQuestion(npc.id, { excludeQuestionId: question.id, rng: () => 0 });
        assert.notEqual(retry.id, question.id);
    }
    const original = JSON.stringify(npc.questions);
    const selectedIds = new Set();
    for (let i = 0; i < npc.questions.length; i++) selectedIds.add(selectRandomNpcQuestion(npc.id, { rng: () => (i + 0.1) / npc.questions.length }).id);
    assert.equal(selectedIds.size, npc.questions.length);
    if (npc.questions[0].choices) {
        const a = selectRandomNpcQuestion(npc.id, { rng: () => 0 });
        let calls = 0;
        const b = selectRandomNpcQuestion(npc.id, { rng: () => calls++ === 0 ? 0 : 0.999 });
        assert.equal(a.id, b.id);
        assert.notDeepEqual(a.choices, b.choices);
        assert.deepEqual([...a.choices].sort(), [...b.choices].sort());
    }
    assert.equal(JSON.stringify(npc.questions), original, "Randomization must not mutate the bank");
  }
}
assert.equal(Object.values(NPC_CASES).flatMap((npc) => npc.questions).length, 24);
const defense = getNpcCaseById("npc_counter_pharmacist").questions[0];
assert.equal(evaluateAnswer(defense, ` ${defense.correctAnswer.toLowerCase()} `).isCorrect, true);
assert.equal(evaluateAnswer({ ...defense, isTallManChoice: true }, defense.correctAnswer.toLowerCase()).isCorrect, false);
const fallback = { ...defense, relatedDrug: null };
assert.equal(recordSessionAnswer(createSession({ questions: [fallback] }), fallback, fallback.correctAnswer).nextSession.answers[0].subject, fallback.correctAnswer);

users.resetDemoUserProgress();
users.setUserProfileCache({ hearts: 0 });
let events = 0;
window.addEventListener("duoclongo:user-updated", (event) => {
    if (event.detail.user?.claimed_quests.some((key) => key.startsWith("npc:"))) {
        // NPC completion and ledger become visible in the same notification.
        for (const id of event.detail.user.completed_npcs) assert.ok(event.detail.user.claimed_quests.includes(`npc:${id}`));
        events++;
    }
});
let totalDiamonds = 0;
let totalXp = 0;
for (const npc of Object.values(NPC_CASES)) {
    const args = { npcId: npc.id, npcName: npc.name, diamondsReward: npc.diamondsReward, xpReward: npc.xpReward };
    const results = await Promise.all([users.completeNpcEncounter(args), users.completeNpcEncounter(args)]);
    assert.equal(results.filter((result) => !result.alreadyCompleted).length, 1);
    assert.equal(results.filter((result) => result.alreadyCompleted).length, 1);
    const replay = await users.completeNpcEncounter(args);
    assert.equal(replay.diamondsAwarded, 0);
    assert.equal(replay.xpAwarded, 0);
    const progress = await users.getCurrentUser();
    const globalNpcQuest = getGlobalQuests(progress).find((quest) => quest.id === "global_npc_3");
    assert.equal(globalNpcQuest.current, Math.min(3, progress.completed_npcs.length));
    assert.equal(globalNpcQuest.canClaim, progress.completed_npcs.length >= 3);
    totalDiamonds += npc.diamondsReward;
    totalXp += npc.xpReward;
}
let profile = await users.getCurrentUser();
assert.equal(profile.diamonds, 1200 + totalDiamonds);
assert.equal(profile.xp, totalXp);
assert.equal(profile.hearts, 0);
assert.equal(profile.completed_npcs.length, 12);
assert.equal(profile.reward_transactions.filter((tx) => tx.sourceType === "npc_encounter").length, 12);
assert.equal(profile.daily_activity[today].npcsAssisted, 12);
assert.equal(profile.daily_activity[today].xpEarned, totalXp);
assert.equal(profile.daily_activity[today].lessonsCompleted, 0);
assert.deepEqual(profile.completed_lessons, []);
assert.deepEqual(profile.level_stars, {});
assert.equal(getUnitMasteryStatus(allUnits[0], profile).earnedStars, 0);
assert.equal(isLevelUnlocked(allUnits[1].normalLevels[0], profile), false);
assert.equal(getGlobalQuests(profile).find((quest) => quest.id === "global_npc_3").canClaim, true);
assert.equal(events, 12);
const reload = await import(`../src/services/userService.js?phase3-reload=${Date.now()}`);
assert.equal((await reload.completeNpcEncounter({ npcId: PHARMACY_ZONES[0].npcPin.id })).alreadyCompleted, true);
assert.equal((await reload.getCurrentUser()).daily_activity[today].npcsAssisted, 12);
await assert.rejects(users.completeNpcEncounter({ npcId: "unknown" }), /Unknown/);
// Both independent replay guards also work if only one legacy field survives.
for (const partial of [
    { completed_npcs: [PHARMACY_ZONES[0].npcPin.id], claimed_quests: [], reward_transactions: [] },
    { completed_npcs: [], claimed_quests: [`npc:${PHARMACY_ZONES[0].npcPin.id}`], reward_transactions: [] },
    { completed_npcs: [], claimed_quests: [], reward_transactions: [{ rewardKey: `npc:${PHARMACY_ZONES[0].npcPin.id}` }] }
]) {
    users.setUserProfileCache(partial);
    assert.equal((await users.completeNpcEncounter({ npcId: PHARMACY_ZONES[0].npcPin.id })).alreadyCompleted, true);
}

// Markup checks use the actual component/renderer, rather than a mirrored implementation.
delete globalThis.window;
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
    const { default: Renderer } = await vite.ssrLoadModule("/src/components/QuestionCard/QuestionRenderer.jsx");
    const html = renderToStaticMarkup(createElement(Renderer, { question: defense, selectedAnswer: defense.choices[1], onSelect: () => {}, isSubmitted: true }));
    assert.ok(html.includes("Simulated Prescription Order"));
    assert.ok(html.includes("defense-choice selected  incorrect"));
    assert.ok(html.includes("Verified answer"));
    assert.equal((html.match(/role="radio"/g) || []).length, 4);
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const zone = PHARMACY_ZONES[0];
    const intro = renderToStaticMarkup(createElement(Modal, { npcPin: zone.npcPin, zoneName: zone.zoneName, unit: allUnits[0], isUnitUnlocked: true,
        user: { completed_lessons: allUnits[0].levels.slice(0, 3).map((level) => level.id) }, onClose: () => {} }));
    assert.ok(intro.includes("data-vn-scene"));
    assert.ok(intro.includes("pilly-nameplate"));
    assert.ok(intro.includes("Alex"));
    assert.ok(intro.includes(NPC_CASES[zone.npcPin.id].introDialogue));
    assert.ok(intro.includes("npc-scene-status-bar"));
    assert.equal((intro.match(/class="npc-phase-dot[ "]/g) || []).length, 3);
} finally {
    await vite.close();
}
for (const name of ["../src/App.jsx", "../src/components/Sidebar/Sidebar.jsx", "../src/components/MobileNav/MobileNav.jsx", "../src/components/RightInfoBar/RightInfoBar.jsx"]) {
    const source = await readFile(new URL(name, import.meta.url), "utf8");
    assert.equal(source.includes("/storyboard"), false);
    assert.equal(source.includes("Clapperboard"), false);
}
// Deterministic cloud transport: failures, pending gameplay, remote duplicates, and reload.
globalThis.window = new EventTarget();
window.localStorage = localStorage;
let cloudServer = { id: "phase3-cloud", xp: 0, diamonds: 1200, hearts: 3,
    claimed_quests: [], completed_npcs: [], completed_lessons: ["level_001"], level_stars: {},
    daily_activity: {}, last_active_date: today };
const cloudLedger = new Map();
let rpcError = null;
let signalStarted;
let releaseRpc;
const rpcStarted = new Promise((resolve) => { signalStarted = resolve; });
const rpcGate = new Promise((resolve) => { releaseRpc = resolve; });
globalThis.phase3CloudMock = {
    auth: { getSession: async () => ({ data: { session: { user: { id: cloudServer.id, email: "test@example.com" } } } }) },
    from: (table) => {
        let update;
        const query = { select: () => query, eq: () => query,
            update: (value) => { update = value; return query; },
            maybeSingle: async () => ({ data: structuredClone(cloudServer), error: null }),
            then: (resolve) => {
                if (update) cloudServer = { ...cloudServer, ...update };
                return Promise.resolve({ data: table === "reward_transactions" ? [...cloudLedger.values()] : structuredClone(cloudServer), error: null }).then(resolve);
            } };
        return query;
    },
    rpc: async (name, args) => {
        assert.equal(name, "claim_quest_reward");
        signalStarted();
        await rpcGate;
        if (rpcError) return { error: rpcError };
        if (cloudLedger.has(args.p_reward_key)) return { error: { code: "23505" } };
        const npcId = args.p_source_type === "npc_encounter" ? args.p_reward_key.slice(4) : null;
        const stats = cloudServer.daily_activity[today] || {};
        cloudServer = { ...cloudServer, xp: cloudServer.xp + args.p_xp, diamonds: cloudServer.diamonds + args.p_diamonds,
            completed_npcs: npcId ? [...cloudServer.completed_npcs, npcId] : cloudServer.completed_npcs,
            claimed_quests: [...cloudServer.claimed_quests, args.p_reward_key],
            daily_activity: { ...cloudServer.daily_activity, [today]: { ...stats,
                xpEarned: (stats.xpEarned || 0) + args.p_xp, npcsAssisted: (stats.npcsAssisted || 0) + (npcId ? 1 : 0) } } };
        cloudLedger.set(args.p_reward_key, { reward_key: args.p_reward_key, source_type: args.p_source_type,
            diamonds_awarded: args.p_diamonds, xp_awarded: args.p_xp, created_at: new Date().toISOString() });
        return { data: structuredClone(cloudServer), error: null };
    }
};
let cloudSource = await readFile(new URL("../src/services/userService.js", import.meta.url), "utf8");
cloudSource = cloudSource.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";',
    'const supabase = globalThis.phase3CloudMock; const isSupabaseConfigured = true;');
cloudSource = cloudSource.replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
cloudSource = cloudSource.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) =>
    `from "${new URL(specifier, new URL("../src/services/userService.js", import.meta.url)).href}"`);
const loadCloud = (suffix) => import(`data:text/javascript;base64,${Buffer.from(cloudSource + suffix).toString("base64")}`);
const cloud = await loadCloud("");
await cloud.getCurrentUser();
const assistant = getNpcCaseById("npc_storage_assistant");
const args = { npcId: assistant.id, xpReward: assistant.xpReward, diamondsReward: assistant.diamondsReward };
const first = cloud.completeNpcEncounter(args);
const duplicate = cloud.completeNpcEncounter(args);
await rpcStarted;
await cloud.updateUserProgress({ xpToAdd: 7, completedLessonId: "level_002" });
releaseRpc();
const results = await Promise.all([first, duplicate]);
assert.equal(results.filter((result) => result.alreadyCompleted).length, 1);
profile = await cloud.getCurrentUser();
assert.equal(profile.xp, assistant.xpReward + 7);
assert.equal(profile.diamonds, 1200 + assistant.diamondsReward);
assert.equal(profile.daily_activity[today].npcsAssisted, 1);
assert.equal(profile.daily_activity[today].lessonsCompleted, 1);
assert.equal(profile.daily_activity[today].xpEarned, assistant.xpReward + 7);
assert.equal(profile.hearts, 3);
assert.equal(profile.completed_npcs.length, 1);
assert.equal(isLevelUnlocked(allUnits[1].normalLevels[0], profile), false);
const nurse = getNpcCaseById("npc_shelving_nurse");
rpcError = { message: "Network unavailable" };
await assert.rejects(cloud.completeNpcEncounter({ npcId: nurse.id, xpReward: nurse.xpReward, diamondsReward: nurse.diamondsReward }), /Network unavailable/);
assert.equal((await cloud.getCurrentUser()).completed_npcs.length, 1);
assert.equal((await cloud.getCurrentUser()).xp, assistant.xpReward + 7);
rpcError = null;
await cloud.completeNpcEncounter({ npcId: nurse.id, xpReward: nurse.xpReward, diamondsReward: nurse.diamondsReward });
assert.equal((await cloud.getCurrentUser()).daily_activity[today].npcsAssisted, 2);
// Simulate a third encounter being committed on another device before this client refreshes.
const pharmacist = getNpcCaseById("npc_counter_pharmacist");
const remoteKey = `npc:${pharmacist.id}`;
cloudServer.completed_npcs.push(pharmacist.id);
cloudServer.claimed_quests.push(remoteKey);
cloudServer.xp += pharmacist.xpReward;
cloudServer.diamonds += pharmacist.diamondsReward;
cloudServer.daily_activity[today].npcsAssisted++;
cloudServer.daily_activity[today].xpEarned += pharmacist.xpReward;
cloudLedger.set(remoteKey, { reward_key: remoteKey, source_type: "npc_encounter", diamonds_awarded: pharmacist.diamondsReward, xp_awarded: pharmacist.xpReward, created_at: new Date().toISOString() });
assert.equal((await cloud.completeNpcEncounter({ npcId: pharmacist.id })).alreadyCompleted, true);
profile = await cloud.getCurrentUser();
assert.equal(profile.completed_npcs.length, 3);
assert.equal(getGlobalQuests(profile).find((quest) => quest.id === "global_npc_3").canClaim, true);
assert.equal(profile.xp, assistant.xpReward + nurse.xpReward + pharmacist.xpReward + 7);
const cloudReload = await loadCloud("\n// Reload cloud profile");
await cloudReload.getCurrentUser();
assert.equal((await cloudReload.completeNpcEncounter(args)).diamondsAwarded, 0);
assert.equal((await cloudReload.getCurrentUser()).daily_activity[today].npcsAssisted, 3);
delete globalThis.phase3CloudMock;

const migration = await readFile(new URL("../supabase/migrations/02_phase3_npc_completion.sql", import.meta.url), "utf8");
assert.ok(migration.includes("FOR UPDATE"));
assert.ok(migration.includes("'npcsAssisted'"));
assert.ok(migration.includes("completed_npcs = CASE"));
console.log("Phase 3 NPC pools, rendering, randomization, rewards, replay, and mastery regression checks passed.");
