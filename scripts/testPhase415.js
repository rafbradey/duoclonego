import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { xpForLevel, getLevelProgress, getLevelTitle, detectLevelUp, getMilestoneUnlocksForLevel } from "../src/services/levelingService.js";
import { calculateLessonXP, calculateBalancedLessonRewards } from "../src/services/lessonEngine.js";
import { PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../src/data/customizations.js";
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const protectedFiles = ["src/services/mapObjectiveService.js"];
assert.equal(execFileSync("git", ["-c", "safe.directory=D:/3/duoclonego", "diff", "--exit-code", "--", ...protectedFiles], { encoding: "utf8" }), "");
for (let level = 1; level <= 50; level++) {
    assert.equal(xpForLevel(level), 100 * (level - 1) + 25 * (level - 1) ** 2);
    assert.equal(getLevelProgress(xpForLevel(level)).level, level);
    if (level > 1) assert.equal(getLevelProgress(xpForLevel(level) - 1).level, level - 1);
}
for (const [xp, level] of [[0, 1], [124, 1], [125, 2], [299, 2], [300, 3], [2925, 10], [10925, 20]]) assert.equal(getLevelProgress(xp).level, level);
for (const value of [Infinity, NaN, -1, -100, "invalid", null]) assert.equal(getLevelProgress(value).level, 1);
assert.deepEqual([1, 3, 6, 10, 15].map(getLevelTitle), ["Pharmacy Intern", "Junior Dispenser", "Clinical Verifier", "Platinum Chief Pharmacist", "LASA Safety Master"]);
assert.equal(xpForLevel(Infinity), 0);
for (const [xp, ids] of [[125, ["border_emerald_pulse"]], [800, ["border_platinum_shimmer"]], [2925, ["costume_platinum", "border_clinical_halo"]]]) {
    const result = detectLevelUp(xp - 1, xp);
    assert.equal(result.leveledUp, true);
    assert.deepEqual(result.unlockedMilestones.map((item) => item.id).sort(), ids.sort());
}
assert.equal(detectLevelUp(300, 0).leveledUp, false);
assert.equal(detectLevelUp(0, 2925).unlockedMilestones.length, 4);
assert.equal(getMilestoneUnlocksForLevel(10).length, 4);
const lesson = { id: "level_001", xp_reward: 20 };
const reward = (overrides = {}) => calculateBalancedLessonRewards({ lesson, correctCount: 6, totalQuestions: 6, ...overrides });
assert.equal(calculateLessonXP(lesson, 6, 6), 25);
assert.equal(reward().xpEarned, 25);
assert.equal(reward({ alreadyCompleted: true, prevBestStars: 3, newStars: 4 }).xpEarned, 25);
assert.equal(reward({ alreadyCompleted: true, prevBestStars: 4, newStars: 4 }).rewardTier, "platinum_replay");
assert.equal(reward({ alreadyCompleted: true, prevBestStars: 4, newStars: 4 }).xpEarned, 5);
assert.equal(reward({ alreadyCompleted: true, prevBestStars: 4, newStars: 3, correctCount: 3 }).xpEarned, 3);
assert.equal(reward({ alreadyCompleted: true, prevBestStars: 3, newStars: 3 }).xpEarned, 13);
for (let count = 0; count < 7; count++) {
    const result = reward({ lesson: { ...lesson, isPractice: true }, todayPracticeCount: count });
    assert.equal(result.xpEarned, count < 5 ? 25 : 5);
    assert.equal(result.practiceDiamonds, count < 5 ? 10 : 0);
    if (count >= 5) assert.ok(result.capNote.includes("+1 Heart stay unlimited"));
}
const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget(); window.localStorage = localStorage;
const users = await import("../src/services/userService.js");
await users.getCurrentUser(); users.resetDemoUserProgress();
for (const [category, id] of [["pilly_costume", "costume_doctor"], ["border", "border_apothecary_gold"]]) await assert.rejects(users.purchaseCosmeticItem(category, id), /Requires Level 3/);
users.setUserProfileCache({ xp: 300 });
assert.equal((await users.getCurrentUser()).level, 3);
await users.purchaseCosmeticItem("pilly_costume", "costume_doctor");
await users.purchaseCosmeticItem("border", "border_apothecary_gold");
assert.equal((await users.getCurrentUser()).diamonds, 620);
await assert.rejects(users.purchaseCosmeticItem("pilly_costume", "costume_apothecary"), /Requires Level 6/);
users.setUserProfileCache({ xp: 1125 });
await users.purchaseCosmeticItem("pilly_costume", "costume_apothecary");
assert.equal((await users.getCurrentUser()).diamonds, 70);
await users.equipPillyCostume(null); await users.equipProfileBorder("border_none");
assert.equal((await users.getCurrentUser()).equipped_pilly_costume, null);
assert.equal((await users.getCurrentUser()).equipped_border, null);
for (const item of [...PILLY_COSTUMES_CATALOG, ...PROFILE_BORDERS_CATALOG].filter((item) => item.milestoneOnly)) {
    await assert.rejects(users.purchaseCosmeticItem(item.id.startsWith("costume") ? "pilly_costume" : "border", item.id), /exclusive reward/);
}
await assert.rejects(users.equipPillyCostume("costume_platinum"), /Purchase/);
users.setUserProfileCache({ xp: 2924 }); await users.updateUserProgress({ xpToAdd: 1 });
let user = await users.getCurrentUser();
assert.ok(user.owned_pilly_costumes.includes("costume_platinum"));
for (const id of ["border_emerald_pulse", "border_platinum_shimmer", "border_clinical_halo"]) assert.ok(user.owned_borders.includes(id));
await users.equipPillyCostume("costume_platinum"); await users.equipProfileBorder("border_clinical_halo");
const saved = JSON.parse(storage.get("duoclongo_user_progress"));
assert.equal(saved.equipped_pilly_costume, "costume_platinum"); assert.equal(saved.equipped_border, "border_clinical_halo");
let source = await read("src/services/userService.js");
const absoluteImports = (code, path) => code.replace(/from "(\.{1,2}\/[^"\n]+)"/g, (_match, specifier) => `from "${new URL(specifier, new URL(`../${path}`, import.meta.url)).href}"`);
const reload = await import(`data:text/javascript;base64,${Buffer.from(absoluteImports(source, "src/services/userService.js") + "\n// reload phase415").toString("base64")}`);
assert.equal((await reload.getCurrentUser()).equipped_pilly_costume, "costume_platinum");
assert.equal((await reload.getCurrentUser()).equipped_border, "border_clinical_halo");
users.setUserProfileCache({ hearts: 0 });
for (let index = 0; index < 7; index++) {
    const result = reward({ lesson: { ...lesson, isPractice: true }, todayPracticeCount: index });
    await users.updateUserProgress({ xpToAdd: result.xpEarned, diamondsToAdd: result.practiceDiamonds, practiceSessionCompleted: true });
    if (index >= 5) users.setUserProfileCache({ hearts: 0 });
    await users.restoreHeart(1);
    assert.ok((await users.getCurrentUser()).hearts >= 1);
}
users.resetDemoUserProgress(); user = await users.getCurrentUser();
assert.deepEqual(user.owned_pilly_costumes, ["costume_intern"]); assert.deepEqual(user.owned_borders, ["border_none"]);
assert.equal(user.equipped_border, null); assert.equal(user.equipped_pilly_costume, null); assert.equal(user.level, 1);

let serverProfile = { ...user, id: "phase415-cloud", is_cloud: true, xp: 300 };
let rpcError = "RPC unavailable", calls = 0, release, started;
let hold = false;
const began = new Promise((resolve) => { started = resolve; });
const gate = new Promise((resolve) => { release = resolve; });
globalThis.phase415Transport = {
    auth: { getSession: async () => ({ data: { session: { user: { id: serverProfile.id, email: "qa@example.com" } } } }) },
    from: (table) => {
        let patch;
        const query = { select: () => query, eq: () => query, update: (value) => { patch = value; return query; }, maybeSingle: async () => ({ data: structuredClone(serverProfile), error: null }),
            then: (resolve) => { if (patch) serverProfile = { ...serverProfile, ...patch }; return Promise.resolve({ data: table === "reward_transactions" ? [] : structuredClone(serverProfile), error: null }).then(resolve); } };
        return query;
    },
    rpc: async (name, args) => {
        calls++; assert.equal(name, "purchase_cosmetic_item");
        if (rpcError) return { error: { message: rpcError } };
        if (hold) { started(); await gate; hold = false; }
        const owned = args.p_category === "pilly_costume" ? "owned_pilly_costumes" : "owned_borders";
        const equipped = args.p_category === "pilly_costume" ? "equipped_pilly_costume" : "equipped_border";
        serverProfile = { ...serverProfile, diamonds: serverProfile.diamonds - args.p_cost, [owned]: [...serverProfile[owned], args.p_item_id], [equipped]: args.p_item_id };
        return { data: { diamonds: serverProfile.diamonds, [owned]: serverProfile[owned], [equipped]: serverProfile[equipped] }, error: null };
    }
};
source = source.replace('import { supabase, isSupabaseConfigured } from "./supabaseClient.js";', 'const supabase = globalThis.phase415Transport; const isSupabaseConfigured = true;')
    .replace('import { onAuthStateChange } from "./authService.js";', 'const onAuthStateChange = () => {};');
const cloud = await import(`data:text/javascript;base64,${Buffer.from(absoluteImports(source, "src/services/userService.js")).toString("base64")}`);
await cloud.getCurrentUser(); cloud.setUserProfileCache({ xp: 0 });
await assert.rejects(cloud.purchaseCosmeticItem("pilly_costume", "costume_doctor"), /Requires Level 3/); assert.equal(calls, 0);
cloud.setUserProfileCache({ xp: 300 });
for (const [category, id] of [["pilly_costume", "costume_doctor"], ["border", "border_apothecary_gold"]]) {
    await assert.rejects(cloud.purchaseCosmeticItem(category, id), /RPC unavailable/);
    assert.equal((await cloud.getCurrentUser()).diamonds, 1200);
}
rpcError = null; hold = true;
const pending = cloud.purchaseCosmeticItem("pilly_costume", "costume_doctor"); await began;
await cloud.updateUserProgress({ xpToAdd: 25, diamondsToAdd: 25 }); release(); await pending;
assert.equal((await cloud.getCurrentUser()).diamonds, 925);
assert.equal((await cloud.getCurrentUser()).xp, 325);
await cloud.purchaseCosmeticItem("border", "border_apothecary_gold");
assert.equal((await cloud.getCurrentUser()).diamonds, 645);
await cloud.equipPillyCostume(null); await cloud.equipProfileBorder(null);
cloud.setUserProfileCache({ xp: 2925 });
for (const item of [...PILLY_COSTUMES_CATALOG, ...PROFILE_BORDERS_CATALOG].filter((item) => item.milestoneOnly)) await assert.rejects(cloud.purchaseCosmeticItem(item.id.startsWith("costume") ? "pilly_costume" : "border", item.id), /exclusive reward/);
await cloud.equipPillyCostume("costume_platinum"); await cloud.equipProfileBorder("border_clinical_halo");
assert.equal((await cloud.getCurrentUser()).equipped_pilly_costume, "costume_platinum");
await cloud.resetUserProgress();
assert.deepEqual((await cloud.getCurrentUser()).owned_borders, ["border_none"]);
assert.equal((await cloud.getCurrentUser()).equipped_pilly_costume, null);
delete globalThis.phase415Transport;
delete globalThis.window;

const migration = await read("supabase/migrations/06_phase415_leveling_cosmetics.sql");
const schema = await read("src/data/supabase_schema.sql");
assert.ok(schema.indexOf("-- Phase 4.15:") > schema.indexOf("ADD COLUMN IF NOT EXISTS seen_guides"), "Migration 06 follows the existing guide migration");
for (const token of ["owned_pilly_costumes", "equipped_pilly_costume", "owned_borders", "equipped_border", "SECURITY INVOKER", "FOR UPDATE", "REVOKE ALL", "GRANT EXECUTE", "learner.xp, 0) < 300", "learner.xp, 0) < 1125", "Milestone exclusive item cannot be purchased"]) assert.ok(migration.includes(token), token);
assert.ok(schema.replaceAll("\r\n", "\n").includes(migration.replaceAll("\r\n", "\n")));
assert.ok(schema.replaceAll("\r\n", "\n").includes((await read("supabase/migrations/03_phase4_customizations_analytics.sql")).replaceAll("\r\n", "\n")));
for (const pose of ["intern", "doctor", "apothecary", "platinum"]) {
    const png = await readFile(new URL(`../src/assets/pilly/costumes/pilly-costume-${pose}.png`, import.meta.url));
    assert.equal(png.readUInt32BE(16), 512); assert.equal(png.readUInt32BE(20), 512); assert.ok([4, 6].includes(png[25]), "PNG includes alpha channel");
}
globalThis.phase415User = { ...user, xp: 2925, owned_pilly_costumes: ["costume_intern", "costume_doctor", "costume_platinum"], owned_borders: ["border_none", "border_clinical_halo"], equipped_border: "border_clinical_halo", has_completed_onboarding: true };
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase415-ui-fixture", enforce: "pre",
    resolveId(path) { if (path.endsWith("/context/AuthContext.jsx")) return "\0phase415-auth"; },
    load(id) { if (id === "\0phase415-auth") return 'export const useAuth = () => ({ user: globalThis.phase415User, signOut: () => {} });'; },
    transform(code, id) {
        const path = id.replaceAll("\\", "/");
        if (path.includes("phase415-harness")) return code.replace(/import \{[^}]+\} from "react";/, 'const { useEffect, useState, useRef } = globalThis.phase415Hooks;');
        if (path.endsWith("/Layout/AppLayout.jsx") || path.endsWith("/Shop/Shop.jsx")) return code.replace('const [user, setUser] = useState(null);', 'const [user, setUser] = useState(globalThis.phase415User);');
    }
}] });
try {
    const assets = await vite.ssrLoadModule("/src/config/pillyAssets.js");
    for (const item of PILLY_COSTUMES_CATALOG) {
        assert.ok(assets.getPillyCostumeAsset(item.id).includes(`pilly-costume-${item.assetKey}.png`));
        assert.equal(assets.getPillyAsset("happy", item.id), assets.getPillyCostumeAsset(item.id));
        for (const silhouette of ["silhouette", "shadow", "fill"]) assert.equal(assets.getPillyAsset(silhouette, item.id), assets.PILLY_PORTRAITS.silhouette);
        assert.equal(assets.getPillyCostumeAsset(item.id).includes("icon-energy"), false);
    }
    assert.ok(assets.PILLY_PORTRAITS.silhouette.includes("pilly-silhouette.png"));
    assert.equal(assets.getPillyAsset("happy"), assets.PILLY_PORTRAITS.happy);
    assert.equal(assets.getPillyCostumeAsset("toString"), assets.PILLY_PORTRAITS.neutral);
    const render = (Component, props = {}) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Component, props)));
    const { default: Avatar } = await vite.ssrLoadModule("/src/components/UserAvatar/UserAvatar.jsx");
    assert.ok(render(Avatar, { borderId: "border_clinical_halo" }).includes("border-border_clinical_halo"));
    const { default: Toast } = await vite.ssrLoadModule("/src/components/LevelUpToast/LevelUpToast.jsx");
    assert.equal(render(Toast), "");
    for (const [path, tokens] of [
        ["/src/components/Layout/AppLayout.jsx", ["Lv. 10", "desktop-hud-level-pill", "hud-xp-track"]],
        ["/src/pages/Shop/Shop.jsx", ["Pilly Costumes", "Animated Profile Borders", "Requires Lv. 3", "Milestone Exclusive", "Classic Pilly (Expressions)"]],
        ["/src/pages/Profile/Profile.jsx", ["profile-level-track", "Wardrobe Quick-Equip", "border-border_clinical_halo", "Platinum Chief Pharmacist"]]
    ]) { const { default: Component } = await vite.ssrLoadModule(path); const html = render(Component); for (const token of tokens) assert.ok(html.includes(token), token); }
    const { getPillyCostumeShopCatalog, getProfileBorderShopCatalog } = await vite.ssrLoadModule("/src/services/shopService.js");
    assert.equal(getPillyCostumeShopCatalog({ xp: 0, diamonds: 1200 }).find((item) => item.id === "costume_doctor").canBuy, false);
    assert.equal(getPillyCostumeShopCatalog({ xp: 300, diamonds: 1200 }).find((item) => item.id === "costume_doctor").canBuy, true);
    assert.equal(getPillyCostumeShopCatalog({ xp: 1124, diamonds: 1200 }).find((item) => item.id === "costume_apothecary").canBuy, false);
    assert.equal(getPillyCostumeShopCatalog({ xp: 1125, diamonds: 1200 }).find((item) => item.id === "costume_apothecary").canBuy, true);
    assert.ok(getProfileBorderShopCatalog({ xp: 800 }).find((item) => item.id === "border_platinum_shimmer").isOwned);
    assert.ok(getPillyCostumeShopCatalog({ xp: 2925 }).find((item) => item.id === "costume_platinum").isOwned);
    assert.equal(getPillyCostumeShopCatalog(null).every((item) => !item.canBuy), true);
    // Execute real toast/hook effects with a minimal hook scheduler and an event target.
    let cursor = 0; const slots = [], effects = [], cleanups = [];
    globalThis.phase415Hooks = {
        useState(initial) { const index = cursor++; if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial; return [slots[index], (value) => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }]; },
        useRef(initial) { const index = cursor++; return slots[index] ||= { current: initial }; },
        useEffect(effect, deps) { const index = cursor++; const old = slots[index]; if (!old || deps.some((value, i) => value !== old[i])) { slots[index] = deps; effects.push(() => { cleanups[index]?.(); cleanups[index] = effect(); }); } }
    };
    globalThis.window = new EventTarget();
    const { default: LiveToast } = await vite.ssrLoadModule("/src/components/LevelUpToast/LevelUpToast.jsx?phase415-harness");
    const runToast = (xp, id = "toast-user") => { cursor = 0; const element = LiveToast({ user: { id, xp } }); while (effects.length) effects.shift()(); return element; };
    assert.equal(runToast(300), null, "Mounting an existing account never triggers a level-up");
    window.dispatchEvent(new CustomEvent("duoclongo:user-updated", { detail: { user: { id: "toast-user", xp: 800 } } }));
    const toastHtml = renderToStaticMarkup(createElement(MemoryRouter, null, runToast(800)));
    for (const token of ['role="status"', "LEVEL UP! Lv. 5", "Platinum Shimmer", "View Wardrobe"]) assert.ok(toastHtml.includes(token));
    window.dispatchEvent(new CustomEvent("duoclongo:user-updated", { detail: { user: { id: "other-user", xp: 2925 } } }));
    assert.equal(runToast(2925, "other-user"), null, "Account changes never inherit another account’s XP baseline");
    cleanups.forEach((cleanup) => cleanup?.()); slots.length = 0; cleanups.length = 0;
    const { default: CostumeHook } = await vite.ssrLoadModule("/src/hooks/useEquippedPillyCostume.js?phase415-harness");
    const runHook = () => { cursor = 0; const result = CostumeHook(); while (effects.length) effects.shift()(); return result; };
    assert.equal(runHook(), null);
    window.dispatchEvent(new CustomEvent("duoclongo:user-updated", { detail: { user: { equipped_pilly_costume: "costume_doctor" } } })); assert.equal(runHook(), "costume_doctor");
    window.dispatchEvent(new CustomEvent("duoclongo:user-updated", { detail: { user: { equipped_pilly_costume: null } } })); assert.equal(runHook(), null);
    cleanups.forEach((cleanup) => cleanup?.());
} finally { await vite.close(); delete globalThis.phase415User; delete globalThis.phase415Hooks; delete globalThis.window; delete globalThis.localStorage; }
const completion = await read("src/components/LessonCompletion/LessonCompletion.jsx");
for (const token of ["hasAwarded.current = true", "const prevUser = await getCurrentUser()", "xpToAdd: balancedRewards.xpEarned", "balancedRewards.practiceDiamonds", "restoreHeart(1)", "setAwardedXp", "rewardCapNote", "levelStarsUpdate:", "levelBountiesUpdate:"]) assert.ok(completion.includes(token));
const borderCss = await read("src/components/UserAvatar/UserAvatar.css");
for (const token of ["borderEmeraldPulse", "borderOrbitSpin", "borderPlatinumSweep", "borderHaloGlow", "conic-gradient", "prefers-reduced-motion"]) assert.ok(borderCss.includes(token));
console.log("Phase 4.15 leveling boundaries/milestones, balanced rewards/unlimited hearts, demo reload/reset, dual-gate and cloud failure/concurrency safety, Migration 06/03 alignment, four costume assets, border/HUD/shop/profile SSR, live costume updates and level-up baseline guards passed.");
