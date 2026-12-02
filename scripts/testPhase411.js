import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getProgressionQuests } from "../src/services/questService.js";
import { getLocalTodayDate } from "../src/services/streakService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
globalThis.phase411User = { id: "layout-review", display_name: "Map Reviewer", username: "reviewer", streak: 7, hearts: 4, diamonds: 123,
    completed_lessons: [], completed_npcs: [], level_stars: {}, daily_activity: { [getLocalTodayDate()]: { lessonsCompleted: 1, xpEarned: 30 } } };
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase411-layout-fixtures", enforce: "pre",
    resolveId(source) { if (source.endsWith("/context/AuthContext.jsx")) return "\0phase411-auth"; },
    load(id) { if (id === "\0phase411-auth") return "export const useAuth = () => ({ user: globalThis.phase411User });"; },
    transform(source, id) {
        const path = id.replaceAll("\\", "/");
        if (path.endsWith("/Layout/AppLayout.jsx") || path.endsWith("/RightInfoBar/RightInfoBar.jsx")) return source
            .replace("const [user, setUser] = useState(null);", "const [user, setUser] = useState(globalThis.phase411User);")
            .replace("const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);", "const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(Boolean(globalThis.phase411Drawer));");
    }
}] });
try {
    const { default: Layout } = await vite.ssrLoadModule("/src/components/Layout/AppLayout.jsx");
    const renderLayout = (path) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(Layout)));
    const learn = renderLayout("/learn");
    assert.equal(learn.includes('class="app-hud-column"'), false);
    for (const token of ["desktop-learn-hud-bar", "PHARMACY LEARNING MAP", "desktop-hud-cluster", 'data-onboarding-target="hud-stats-bar"', "Current Day Streak", "Hearts Remaining", "Diamonds Available", "desktop-quests-trigger", "Quests", "ready", "4/5", "123"]) assert.ok(learn.includes(token), token);
    assert.match(learn, /aria-expanded="false" aria-controls="desktop-quests-drawer"/);
    assert.equal(learn.includes('class="desktop-quests-drawer"'), false);
    for (const path of ["/shop", "/practice", "/quests", "/profile"]) {
        const hub = renderLayout(path);
        assert.equal(hub.includes('class="app-hud-column"'), false);
        assert.equal(hub.includes("hud-quests-card"), false);
        assert.equal(hub.includes("user-profile-card"), false);
        assert.ok(hub.includes("desktop-learn-hud-bar"));
        assert.ok(hub.includes('data-onboarding-target="hud-stats-bar"'));
    }
    globalThis.phase411Drawer = true;
    const drawer = renderLayout("/learn");
    for (const token of ['id="desktop-quests-drawer"', 'role="dialog" aria-modal="true" aria-label="Active Quests"', "Close Active Quests", "Open Full Quest Board", ">Claim</button>", 'href="/quests"']) assert.ok(drawer.includes(token), token);
    assert.ok((drawer.match(/class="desktop-drawer-quest"/g) || []).length <= 5);
    for (const path of ["/shop", "/practice", "/quests", "/profile"]) assert.ok(renderLayout(path).includes('id="desktop-quests-drawer"'));
    const { default: Map } = await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        const unit = allUnits[index];
        const user = { completed_lessons: unit.normalLevels.map((level) => level.id), completed_npcs: [] };
        const quests = getProgressionQuests(user).filter((quest) => zone.progressionQuestIds.includes(quest.id));
        const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Map, { unit, unitIdx: index, zone, user, isUnitUnlocked: true, unitMastery: getUnitMasteryStatus(unit, user), activeProgressionQuests: quests })));
        assert.equal(html.includes("pharmacy-zone-quests"), false);
        assert.equal(html.includes("pharmacy-unit-subtitle"), false);
        assert.equal((html.match(/class="pharmacy-mastery-pill /g) || []).length, 1);
        assert.ok(html.includes("★ Platinum"));
        assert.ok(html.includes("pharmacy-header-quest-chip"));
        assert.ok(html.includes('href="/quests"'));
        for (const className of ["pharmacy-npc-medallion", "pharmacy-checkpoint-badge", "pharmacy-npc-name-pill", "pharmacy-npc-meta-pill"]) assert.equal((html.match(new RegExp(`class="${className}`, "g")) || []).length, 3);
        for (const badge of [">A</span>", ">B</span>", ">Sign-Off</span>"]) assert.ok(html.includes(badge));
        assert.ok(html.includes("Sign-Off Needed"));
    }
} finally { await vite.close(); delete globalThis.phase411User; delete globalThis.phase411Drawer; }
const layout = await read("src/components/Layout/AppLayout.jsx");
for (const token of ["open: isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen", "duoclongo:onboarding-started", "previousFocus", "desktop-quests-backdrop", 'event.key !== "Tab"', 'e.key === "Escape"', "handleMobileQuestClaim(quest)", "await claimQuestReward({"]) assert.ok(layout.includes(token), token);
const right = await read("src/components/RightInfoBar/RightInfoBar.jsx");
assert.equal(right.includes("UserAvatar"), false);
assert.equal(right.includes("getEmblemById"), false);
const mapCss = await read("src/components/PharmacyMap/PharmacyMap.css");
for (const token of ["max-width: 135px", "max-width: 165px", "border: none; background: transparent", "min-height: 100dvh", "height: 100%", "prefers-reduced-motion", ".pharmacy-npc-node.active .pharmacy-npc-node-portrait"]) assert.ok(mapCss.includes(token), token);
const layoutCss = await read("src/components/Layout/AppLayout.css");
for (const token of ["width: min(360px, 92vw)", "height: 100dvh", "z-index: 410", "desktopQuestsEnter", "prefers-reduced-motion", ".desktop-learn-hud-bar, .desktop-quests-overlay { display: none;"]) assert.ok(layoutCss.includes(token), token);
assert.ok((await read("src/pages/Learn/Learn.css")).includes("max-width: none"));
console.log("Phase 4.11 Learn rail suppression, compact HUD/quest drawer, app-wide floating HUD compatibility, slim zone header, NPC medallions, and responsive CSS checks passed.");
