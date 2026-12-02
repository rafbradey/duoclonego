import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const storage = new Map();
globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key)
};
globalThis.window = new EventTarget();
window.localStorage = localStorage;

const { allUnits } = await import("../src/data/levels/index.js");
const { isLevelUnlocked, getUnitMasteryStatus } = await import("../src/services/lessonService.js");
const quests = await import("../src/services/questService.js");
const users = await import("../src/services/userService.js");
const { getLocalTodayDate } = await import("../src/services/streakService.js");
await users.getCurrentUser();
const today = getLocalTodayDate();
const unit = allUnits[0];
assert.deepEqual(allUnits.map((u) => u.levels.length), [6, 6, 6, 6]);
const mastered = { completed_lessons: unit.levels.map((l) => l.id), level_stars: Object.fromEntries(unit.levels.map((l) => [l.id, 4])) };
assert.equal(getUnitMasteryStatus(unit, mastered).earnedStars, 24);
assert.equal(isLevelUnlocked(allUnits[1].normalLevels[0], mastered), true);
for (const level of unit.levels) {
    const partial = { ...mastered, level_stars: { ...mastered.level_stars, [level.id]: 3 } };
    assert.equal(getUnitMasteryStatus(unit, partial).earnedStars, 23);
    assert.equal(isLevelUnlocked({ ...allUnits[1].normalLevels[0], unlocked: true }, partial), false);
    assert.equal(isLevelUnlocked(level, partial), true);
}
assert.equal(isLevelUnlocked("lesson_001", null), true);
assert.equal(isLevelUnlocked("missing", null), false);
assert.equal(isLevelUnlocked(unit.masteryLevel, { completed_lessons: unit.normalLevels.map((l) => l.id) }), false);
assert.equal(isLevelUnlocked(unit.masteryLevel, { completed_lessons: unit.normalLevels.map((l) => l.id), completed_npcs: ["npc_storage_assistant_c"] }), true);
assert.equal(isLevelUnlocked(unit.masteryLevel, null), false);
assert.equal(Number.isFinite(getUnitMasteryStatus(unit, { level_stars: { level_001: "invalid" } }).earnedStars), true);

assert.deepEqual(quests.getDailyQuests({ xp: 9999, completed_lessons: mastered.completed_lessons, daily_activity: { "2000-01-01": { lessonsCompleted: 5, xpEarned: 999 } } }, today).map((q) => q.current), [0, 0, 0]);
assert.deepEqual(quests.getDailyQuests({ daily_activity: { [today]: { lessonsCompleted: 1, practiceSessions: 1, xpEarned: 30 } } }, today).map((q) => q.canClaim), [true, true, true]);
assert.equal(quests.getGlobalQuests({ level_stars: { fake: 999 } })[0].current, 0);
assert.equal(quests.getAllQuests(mastered).all.length, 14);
assert.equal(quests.getHudActiveQuests(mastered, 3)[0].canClaim, true);
const awards = [[25, 20], [75, 50], [30, 25], [80, 50], [90, 60], [100, 75], [10, 15], [15, 20], [20, 25], [50, 30], [75, 50], [60, 40], [60, 40], [100, 60]];
assert.deepEqual(quests.getAllQuests(null).all.map((q) => [q.diamondsReward, q.xpReward]), awards);

users.resetDemoUserProgress();
let events = 0;
window.addEventListener("duoclongo:user-updated", () => events++);
await users.updateUserProgress({ completedLessonId: unit.levels[0].id, xpToAdd: 15 });
await users.updateUserProgress({ practiceSessionCompleted: true, xpToAdd: 15 });
let profile = await users.getCurrentUser();
assert.deepEqual(profile.daily_activity[today], { lessonsCompleted: 1, practiceSessions: 1, xpEarned: 30, npcsAssisted: 0 });
for (const category of ["progression", "daily", "global"]) {
    const key = category === "daily" ? `${today}:test` : `${category}:test`;
    const before = await users.getCurrentUser();
    const claim = { rewardKey: key, sourceType: `quest_${category}`, diamondsReward: 25, xpReward: 20 };
    const results = await Promise.allSettled([users.claimQuestReward(claim), users.claimQuestReward(claim)]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    profile = await users.getCurrentUser();
    assert.equal(profile.xp, before.xp + 20);
    assert.equal(profile.diamonds, before.diamonds + 25);
    assert.equal(profile.daily_activity[today].xpEarned, before.daily_activity[today].xpEarned + 20);
    assert.equal(quests.isRewardClaimed(profile, key), true);
}
assert.ok(events >= 5);
await assert.rejects(users.claimQuestReward({ rewardKey: "2000-01-01:daily_lesson", sourceType: "quest_daily" }), /expired/);
await assert.rejects(users.claimQuestReward({ rewardKey: "bad", xpReward: Infinity }), /Invalid/);
// Reload the module against persisted storage, rather than reusing its memory cache.
const reloaded = await import(`../src/services/userService.js?reload=${Date.now()}`);
assert.equal((await reloaded.getCurrentUser()).reward_transactions.length, 3);
await assert.rejects(reloaded.claimQuestReward({ rewardKey: "progression:test" }), /already claimed/);
const days = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, "0")}`, { xpEarned: 1 }]));
users.setUserProfileCache({ daily_activity: days });
await users.updateUserProgress({ xpToAdd: 1 });
assert.equal(Object.keys((await users.getCurrentUser()).daily_activity).length, 14);

// Ensure both SQL entry points include the transaction function and required RLS.
for (const file of ["../supabase/migrations/01_phase1_mastery_quests.sql", "../src/data/supabase_schema.sql"]) {
    const sql = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.claim_quest_reward/);
    assert.match(sql, /FOR UPDATE/);
    assert.match(sql, /UNIQUE \(user_id, reward_key\)/);
    assert.match(sql, /WITH CHECK \(auth\.uid\(\) = user_id\)/);
}
// Exercise the cloud client with a deterministic transport (no live account writes).
let server = { id: "cloud-test", xp: 0, diamonds: 1200, claimed_quests: [], daily_activity: {}, last_active_date: today };
const ledger = new Set();
let releaseRpc;
let startedRpc;
const rpcStarted = new Promise((resolve) => { startedRpc = resolve; });
const rpcGate = new Promise((resolve) => { releaseRpc = resolve; });
let rpcError = null;
globalThis.phase1CloudMock = {
    auth: { getSession: async () => ({ data: { session: { user: { id: server.id, email: "test@example.com" } } } }) },
    from: (table) => {
        let update;
        const query = {
            select: () => query, eq: () => query,
            update: (value) => { update = value; return query; },
            maybeSingle: async () => ({ data: { ...server }, error: null }),
            then: (resolve) => {
                if (update) server = { ...server, ...update };
                return Promise.resolve({ data: table === "reward_transactions" ? [] : { ...server }, error: null }).then(resolve);
            }
        };
        return query;
    },
    rpc: async (_name, args) => {
        startedRpc();
        await rpcGate;
        if (rpcError) return { error: rpcError };
        if (ledger.has(args.p_reward_key)) return { error: { code: "23505" } };
        ledger.add(args.p_reward_key);
        server = { ...server, xp: server.xp + args.p_xp, diamonds: server.diamonds + args.p_diamonds,
            claimed_quests: [...server.claimed_quests, args.p_reward_key],
            daily_activity: { ...server.daily_activity, [today]: { ...(server.daily_activity[today] || {}),
                xpEarned: (server.daily_activity[today]?.xpEarned || 0) + args.p_xp } } };
        return { data: structuredClone(server), error: null };
    }
};
let cloudSource = await readFile(new URL("../src/services/userService.js", import.meta.url), "utf8");
cloudSource = cloudSource.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";',
    'const supabase = globalThis.phase1CloudMock; const isSupabaseConfigured = true;');
cloudSource = cloudSource.replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
cloudSource = cloudSource.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) =>
    `from "${new URL(specifier, new URL("../src/services/userService.js", import.meta.url)).href}"`);
const cloud = await import(`data:text/javascript;base64,${Buffer.from(cloudSource).toString("base64")}`);
await cloud.getCurrentUser();
const cloudClaim = cloud.claimQuestReward({ rewardKey: "global:test", sourceType: "quest_global", xpReward: 30, diamondsReward: 50 });
await rpcStarted;
await cloud.updateUserProgress({ xpToAdd: 15, completedLessonId: "level_001" });
releaseRpc();
await cloudClaim;
profile = await cloud.getCurrentUser();
assert.equal(profile.xp, 45);
assert.equal(profile.diamonds, 1250);
assert.equal(profile.daily_activity[today].xpEarned, 45);
assert.equal(profile.daily_activity[today].lessonsCompleted, 1);
await assert.rejects(cloud.claimQuestReward({ rewardKey: "global:test" }), /already claimed/);
rpcError = { message: "Connection failed" };
await assert.rejects(cloud.claimQuestReward({ rewardKey: "global:failure", sourceType: "quest_global", xpReward: 40 }), /Connection failed/);
assert.equal((await cloud.getCurrentUser()).xp, 45);
assert.equal((await cloud.getCurrentUser()).claimed_quests.includes("global:failure"), false);
delete globalThis.phase1CloudMock;
console.log("Phase 1 regression assertions passed (demo persistence and mocked cloud transport).");
