import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { getAllLasaEntries, getLevels, searchLasaEntries, filterLasaEntries } from "../src/services/drugService.js";
import { AVATARS_CATALOG, EMBLEMS_CATALOG } from "../src/data/customizations.js";
import { classifyQuestionDriver, getPerformanceOverview, normalizePerformanceStats } from "../src/services/analyticsService.js";

const entries = await getAllLasaEntries();
assert.equal(entries.length, 50);
assert.deepEqual((await getLevels()).map((level) => level.id), [1, 2, 3, 4, 5]);
for (const level of await getLevels()) {
    assert.ok(filterLasaEntries(entries, "", String(level.id)).length > 0);
    assert.ok(filterLasaEntries(entries, "", String(level.id)).every((entry) => entry.level === level.id));
}
for (const entry of entries) {
    assert.ok((await searchLasaEntries(entry.drugName.toUpperCase())).includes(entry));
    assert.ok((await searchLasaEntries(` ${entry.confusedDrugName.toLowerCase()} `)).includes(entry));
    assert.ok((await searchLasaEntries(entry.id)).includes(entry));
}
assert.ok((await searchLasaEntries("FDA")).length > 0);
assert.ok((await searchLasaEntries("ISMP")).length > 0);
assert.ok((await searchLasaEntries("seizure")).length > 0);
assert.equal(filterLasaEntries(entries, "no-such-medicine").length, 0);
assert.equal(filterLasaEntries(entries, entries.find((entry) => entry.level === 5).drugName, "4").length, 0);
assert.deepEqual(await searchLasaEntries(null), []);
assert.equal(filterLasaEntries([null, { drugName: null }], "drug").length, 0);
assert.equal(AVATARS_CATALOG.length, 7);
assert.equal(AVATARS_CATALOG.filter((item) => item.isDefault).length, 2);
assert.equal(EMBLEMS_CATALOG.length, 5);

const questions = [{ type: "multiple_choice" }, { type: "sound_alike" }, { type: "tall_man" }, { type: "dispensing_defense" }, { type: "matching" }, { type: "multiple_choice", subtype: "tall_man_mcq" }, { isTallManChoice: true }];
assert.deepEqual(questions.map(classifyQuestionDriver), ["look_alike", "sound_alike", "tall_man", "dispensing_defense", "matching", "tall_man", "tall_man"]);
assert.equal(classifyQuestionDriver(null), "look_alike");
assert.equal(getPerformanceOverview(null).accuracy, null);
assert.equal(getPerformanceOverview(null).primaryVulnerability, null);
assert.equal(normalizePerformanceStats({ totalAnswered: -1, totalCorrect: Infinity }).totalCorrect, 0);
const ranking = getPerformanceOverview({ totalAnswered: 10, totalCorrect: 5, byDriver: {
    look_alike: { answered: 6, correct: 4 }, sound_alike: { answered: 4, correct: 1 }
} });
assert.equal(ranking.accuracy, 50);
assert.equal(ranking.primaryVulnerability.id, "sound_alike");

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
window.localStorage = localStorage;
globalThis.phase4ProfileAuth = null;
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", plugins: [{
    name: "phase4-profile-auth-fixture", enforce: "pre",
    resolveId(source) { if (source.endsWith("/context/AuthContext.jsx")) return "\0phase4-auth"; },
    load(id) { if (id === "\0phase4-auth") return "export const useAuth = () => globalThis.phase4ProfileAuth;"; }
}] });
try {
    const users = await vite.ssrLoadModule("/src/services/userService.js");
    const shop = await vite.ssrLoadModule("/src/services/shopService.js");
    await users.getCurrentUser();
    users.resetDemoUserProgress();
    assert.equal(shop.getAvatarShopCatalog(null).filter((item) => item.canBuy).length, 0);
    assert.equal(shop.getAvatarShopCatalog(await users.getCurrentUser()).filter((item) => item.isOwned).length, 2);
    assert.equal(shop.getEmblemShopCatalog({ diamonds: 0 }).every((item) => !item.canBuy), true);
    await assert.rejects(users.equipAvatar("avatar_shield"), /Purchase/);
    await assert.rejects(users.equipEmblem("emblem_dispense"), /Purchase/);
    await assert.rejects(shop.purchaseAvatar("unknown"), /Unknown/);
    await assert.rejects(shop.purchaseAvatar("default_male"), /already own/);
    const purchases = await Promise.allSettled([shop.purchaseAvatar("avatar_rx_coat"), shop.purchaseAvatar("avatar_rx_coat")]);
    assert.equal(purchases.filter((result) => result.status === "fulfilled").length, 1);
    let user = await users.getCurrentUser();
    assert.equal(user.diamonds, 1050);
    assert.equal(user.equipped_avatar, "avatar_rx_coat");
    assert.equal(shop.getAvatarShopCatalog(user).find((item) => item.id === "avatar_rx_coat").isEquipped, true);
    await shop.purchaseEmblem("emblem_tallman");
    user = await users.getCurrentUser();
    assert.equal(user.diamonds, 950);
    assert.equal(user.equipped_emblem, "emblem_tallman");
    await users.equipAvatar("default_female");
    await users.equipEmblem(null);
    user = await users.getCurrentUser();
    assert.equal(user.equipped_avatar, "default_female");
    assert.equal(user.equipped_emblem, null);
    const saved = JSON.parse(storage.get("duoclongo_user_progress"));
    assert.ok(saved.owned_avatars.includes("avatar_rx_coat"));
    assert.ok(saved.owned_emblems.includes("emblem_tallman"));
    assert.equal(saved.equipped_avatar, "default_female");
    users.setUserProfileCache({ diamonds: 200 });
    const overdraw = await Promise.allSettled([shop.purchaseAvatar("avatar_mortar"), shop.purchaseEmblem("emblem_acoustic")]);
    assert.equal(overdraw.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal((await users.getCurrentUser()).diamonds, 0);

    for (const question of questions.slice(0, 5)) {
        users.recordAnswerAnalytics({ driver: users.classifyQuestionDriver(question), isCorrect: true });
        users.recordAnswerAnalytics({ driver: users.classifyQuestionDriver(question), isCorrect: false });
    }
    for (let i = 0; i < 25; i++) await users.updateUserProgress({ levelAttempt: { level_id: `test_${i}`, title: `Session ${i}`, accuracy: i * 4, score: i, totalQuestions: 25, isPractice: Boolean(i % 2) } });
    user = await users.getCurrentUser();
    assert.equal(user.performance_stats.totalAnswered, 10);
    assert.equal(user.performance_stats.totalCorrect, 5);
    assert.equal(user.performance_stats.recentAttempts.length, 20);
    assert.equal(user.performance_stats.recentAttempts[0].levelId, "test_5");
    assert.equal(user.performance_stats.recentAttempts.at(-1).levelId, "test_24");
    assert.equal(getPerformanceOverview(user.performance_stats).accuracy, 50);
    assert.equal(user.performance_stats.byDriver.dispensing_defense.errors, 1);
    assert.deepEqual(user.level_stars, {});
    assert.equal(user.hearts, 5);
    const reloaded = await import(`../src/services/userService.js?phase4=${Date.now()}`);
    const restored = await reloaded.getCurrentUser();
    assert.equal(restored.performance_stats.totalAnswered, 10);
    assert.equal(restored.owned_avatars.includes("avatar_rx_coat"), true);
    assert.equal(restored.equipped_avatar, "default_female");

    const { default: Avatar } = await vite.ssrLoadModule("/src/components/UserAvatar/UserAvatar.jsx");
    for (const item of AVATARS_CATALOG) {
        const html = renderToStaticMarkup(createElement(Avatar, { avatarId: item.id, emblemId: "emblem_tallman", displayName: "Tester" }));
        assert.ok(html.includes(item.name));
        assert.ok(html.includes("TALLman Guardian"));
        assert.ok(html.includes(item.isDefault ? "<img" : "<svg"));
    }
    const { default: Profile } = await vite.ssrLoadModule("/src/pages/Profile/Profile.jsx");
    globalThis.phase4ProfileAuth = { user: { ...user, performance_stats: { ...user.performance_stats, byDriver: ranking.byDriver },
        completed_lessons: ["level_001", "level_002"], level_stars: { level_001: 4, level_002: 2 }, equipped_emblem: "emblem_tallman" }, signOut: () => {} };
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Profile)));
    assert.equal((html.match(/data-stage-id=/g) || []).length, 24);
    for (const zone of ["Storage", "Shelving", "Prescription Counter", "Counseling Booth"]) assert.ok(html.includes(zone));
    for (const driver of ["Look-Alike Visual", "Sound-Alike Acoustic", "Tall Man Lettering", "Dispensing Defense", "Paired Matching"]) assert.ok(html.includes(driver));
    assert.ok(html.includes("Primary Vulnerability: Sound-Alike Acoustic"));
    assert.ok(html.includes("/lesson/practice?mode=audio"));
    assert.ok(html.includes("4★ Platinum"));
    assert.ok(html.includes("6 / 24 Stars"));
    assert.ok(html.includes("LASA Memory &amp; Retention"));
    assert.ok(html.includes("Achievements &amp; Badges"));
    assert.equal((html.match(/class="analytics-session-column"/g) || []).length, 10);
    const { default: Shop } = await vite.ssrLoadModule("/src/pages/Shop/Shop.jsx");
    const shopHtml = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Shop)));
    assert.ok(shopHtml.includes("Profile Avatars") && shopHtml.includes("Profile Emblems"));
    users.resetDemoUserProgress();
    const reset = await users.getCurrentUser();
    assert.deepEqual(reset.owned_avatars, ["default_male", "default_female"]);
    assert.deepEqual(reset.owned_emblems, []);
    assert.equal(reset.equipped_avatar, "default_male");
    assert.equal(reset.equipped_emblem, null);
    assert.equal(reset.performance_stats.totalAnswered, 0);
    assert.equal(reset.performance_stats.recentAttempts.length, 0);
} finally {
    await vite.close();
}

// Mock only the network transport; run real profile purchase/equip/analytics code.
let serverProfile = { id: "phase4-cloud", diamonds: 1200, xp: 0, last_active_date: new Date().toLocaleDateString("en-CA"),
    owned_avatars: ["default_male", "default_female"], owned_emblems: [], equipped_avatar: "default_male", equipped_emblem: null, performance_stats: normalizePerformanceStats(null) };
let rpcError = { message: "RPC unavailable" };
let profileError = null;
let releaseRpc;
let signalStarted;
const gate = new Promise((resolve) => { releaseRpc = resolve; });
const started = new Promise((resolve) => { signalStarted = resolve; });
globalThis.phase4CloudMock = {
    auth: { getSession: async () => ({ data: { session: { user: { id: serverProfile.id, email: "test@example.com" } } } }) },
    from: (table) => {
        let patch;
        const query = { select: () => query, eq: () => query, update: (value) => { patch = value; return query; },
            maybeSingle: async () => ({ data: structuredClone(serverProfile), error: null }),
            then: (resolve) => {
                if (patch && !profileError) serverProfile = { ...serverProfile, ...patch };
                return Promise.resolve({ data: table === "reward_transactions" ? [] : structuredClone(serverProfile), error: profileError }).then(resolve);
            } };
        return query;
    },
    rpc: async (name, args) => {
        assert.equal(name, "purchase_cosmetic_item");
        if (rpcError) return { error: rpcError };
        signalStarted();
        await gate;
        const ownedKey = args.p_category === "avatar" ? "owned_avatars" : "owned_emblems";
        const equippedKey = args.p_category === "avatar" ? "equipped_avatar" : "equipped_emblem";
        if (serverProfile[ownedKey].includes(args.p_item_id)) return { error: { message: "Already owned" } };
        if (serverProfile.diamonds < args.p_cost) return { error: { message: "Insufficient diamonds" } };
        serverProfile = { ...serverProfile, diamonds: serverProfile.diamonds - args.p_cost,
            [ownedKey]: [...serverProfile[ownedKey], args.p_item_id], [equippedKey]: args.p_item_id };
        return { data: { diamonds: serverProfile.diamonds, owned_avatars: [...serverProfile.owned_avatars], owned_emblems: [...serverProfile.owned_emblems], equipped_avatar: serverProfile.equipped_avatar, equipped_emblem: serverProfile.equipped_emblem }, error: null };
    }
};
let source = await readFile(new URL("../src/services/userService.js", import.meta.url), "utf8");
source = source.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";', 'const supabase = globalThis.phase4CloudMock; const isSupabaseConfigured = true;');
source = source.replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
source = source.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) => `from "${new URL(specifier, new URL("../src/services/userService.js", import.meta.url)).href}"`);
const cloud = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
await cloud.getCurrentUser();
// Reuse the actual shop wrappers with only asset metadata/network imports replaced.
globalThis.phase4CloudUser = cloud;
let shopSource = await readFile(new URL("../src/services/shopService.js", import.meta.url), "utf8");
shopSource = shopSource.replace('import { supabase } from "./supabaseClient.js";', 'const supabase = globalThis.phase4CloudMock;');
shopSource = shopSource.replace('import { getCurrentUser, setUserProfileCache, applyThemeToDocument, purchaseCosmeticItem } from "./userService.js";',
    'const { getCurrentUser, setUserProfileCache, applyThemeToDocument, purchaseCosmeticItem } = globalThis.phase4CloudUser;');
shopSource = shopSource.replace(/import (heartIcon|streakIcon) from "[^"\n]+";/g, (_match, name) => `const ${name} = "test-icon";`);
shopSource = shopSource.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) => `from "${new URL(specifier, new URL("../src/services/shopService.js", import.meta.url)).href}"`);
const cloudShop = await import(`data:text/javascript;base64,${Buffer.from(shopSource).toString("base64")}`);
for (const category of ["avatar", "emblem"]) {
    const id = category === "avatar" ? "avatar_rx_coat" : "emblem_tallman";
    await assert.rejects(category === "avatar" ? cloudShop.purchaseAvatar(id) : cloudShop.purchaseEmblem(id), /RPC unavailable/);
    assert.equal((await cloud.getCurrentUser()).diamonds, 1200);
    assert.equal((await cloud.getCurrentUser())[category === "avatar" ? "owned_avatars" : "owned_emblems"].includes(id), false);
}
rpcError = null;
const pending = cloud.purchaseCosmeticItem("avatar", "avatar_rx_coat");
await started;
cloud.recordAnswerAnalytics({ driver: "sound_alike", isCorrect: false });
await cloud.updateUserProgress({ diamondsToAdd: 25 });
const pendingEquip = cloud.equipAvatar("default_female");
releaseRpc();
await pending;
await pendingEquip;
await cloud.purchaseCosmeticItem("emblem", "emblem_tallman");
let cloudUser = await cloud.getCurrentUser();
assert.equal(cloudUser.diamonds, 975);
assert.equal(cloudUser.equipped_avatar, "default_female");
assert.equal(cloudUser.equipped_emblem, "emblem_tallman");
assert.equal(cloudUser.performance_stats.totalAnswered, 1);
assert.equal(cloudUser.performance_stats.byDriver.sound_alike.errors, 1);
assert.equal(serverProfile.equipped_avatar, "default_female");
assert.equal(serverProfile.performance_stats.totalAnswered, 1);
await assert.rejects(cloud.purchaseCosmeticItem("avatar", "avatar_rx_coat"), /already own/);
await cloud.resetUserProgress();
cloudUser = await cloud.getCurrentUser();
assert.equal(cloudUser.is_cloud, true);
assert.equal(cloudUser.diamonds, 1200);
assert.deepEqual(cloudUser.owned_emblems, []);
assert.equal(cloudUser.performance_stats.totalAnswered, 0);
await cloud.equipAvatar("default_female");
cloud.recordAnswerAnalytics({ driver: "matching", isCorrect: true });
await cloud.purchaseCosmeticItem("avatar", "avatar_mortar");
profileError = { message: "Reset failed" };
await assert.rejects(cloud.resetUserProgress(), /Reset failed/);
assert.equal((await cloud.getCurrentUser()).diamonds, 950);
assert.equal((await cloud.getCurrentUser()).performance_stats.totalAnswered, 1);
assert.ok((await cloud.getCurrentUser()).owned_avatars.includes("avatar_mortar"));
const affordableTheme = cloudShop.getThemeShopCatalog(await cloud.getCurrentUser()).find((item) => !item.isOwned && item.cost <= 950);
assert.ok(affordableTheme);
await assert.rejects(cloudShop.purchaseTheme(affordableTheme.id), /Reset failed/);
assert.equal((await cloud.getCurrentUser()).diamonds, 950);
assert.equal((await cloud.getCurrentUser()).owned_themes.includes(affordableTheme.id), false);
delete globalThis.phase4CloudMock;
delete globalThis.phase4CloudUser;
delete globalThis.phase4ProfileAuth;

const migration = await readFile(new URL("../supabase/migrations/03_phase4_customizations_analytics.sql", import.meta.url), "utf8");
assert.match(migration, /SECURITY INVOKER/);
assert.match(migration, /FOR UPDATE/);
assert.match(migration, /REVOKE ALL[\s\S]*FROM PUBLIC/);
for (const [category, catalog] of [["avatar", AVATARS_CATALOG], ["emblem", EMBLEMS_CATALOG]]) for (const item of catalog) assert.ok(migration.includes(`WHEN '${category}:${item.id}' THEN ${item.cost}`));
const schema = await readFile(new URL("../src/data/supabase_schema.sql", import.meta.url), "utf8");
assert.ok(schema.replace(/\r\n/g, "\n").includes(migration.replace(/\r\n/g, "\n")));
const lessonSource = await readFile(new URL("../src/pages/Lesson/LessonSession.jsx", import.meta.url), "utf8");
assert.equal((lessonSource.match(/recordAnswerAnalytics\(\{ driver: classifyQuestionDriver\(currentQuestion\)/g) || []).length, 2);
console.log("Phase 4 search, cosmetics, cloud failure/concurrency, analytics, reset, and Profile matrix checks passed.");
