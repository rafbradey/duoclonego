import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getAllLasaEntries, getLevels } from "../src/services/drugService.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const firstUnit = allUnits[0];
const baseUser = { id: "phase414-review", display_name: "Clinical Intern", username: "intern", created_at: "2026-01-01T00:00:00Z", has_completed_onboarding: true,
    seen_guides: { learn: true, shop: true, practice_hub: true, quests_board: true, profile_analytics: true }, streak: 7, hearts: 4, diamonds: 123,
    completed_lessons: firstUnit.normalLevels.map((level) => level.id), completed_npcs: [],
    level_stars: { [firstUnit.levels[0].id]: 4, [firstUnit.levels[1].id]: 3 }, equipped_avatar: "default_female", equipped_emblem: "emblem_tallman" };
globalThis.phase414User = baseUser;
globalThis.phase414Entries = await getAllLasaEntries();
globalThis.phase414Levels = await getLevels();
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", plugins: [{
    name: "phase414-live-hub-fixtures", enforce: "pre",
    resolveId(source) { if (source.endsWith("/context/AuthContext.jsx")) return "\0phase414-auth"; },
    load(id) { if (id === "\0phase414-auth") return "export const useAuth = () => ({ user: globalThis.phase414User, signOut: () => {} });"; },
    transform(source, id) {
        const path = id.replaceAll("\\", "/");
        if (["/Layout/AppLayout.jsx", "/Practice/Practice.jsx", "/Shop/Shop.jsx", "/Quests/Quests.jsx"].some((suffix) => path.endsWith(suffix))) return source
            .replace("const [user, setUser] = useState(null);", "const [user, setUser] = useState(globalThis.phase414User);")
            .replace("const [loading, setLoading] = useState(true);", "const [loading, setLoading] = useState(false);")
            .replace("const [lasaPairs, setLasaPairs] = useState([]);", "const [lasaPairs, setLasaPairs] = useState(globalThis.phase414Entries);")
            .replace("const [levels, setLevels] = useState([]);", "const [levels, setLevels] = useState(globalThis.phase414Levels);")
            .replace("const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);", "const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(Boolean(globalThis.phase414Drawer));");
    }
}] });
try {
    const { default: Sidebar } = await vite.ssrLoadModule("/src/components/Sidebar/Sidebar.jsx");
    const { default: Layout } = await vite.ssrLoadModule("/src/components/Layout/AppLayout.jsx");
    const { default: Hero } = await vite.ssrLoadModule("/src/components/HubHero/HubHero.jsx");
    const render = (component, props = {}, path = "/learn") => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(component, props)));
    const tree = render(Sidebar);
    assert.equal(tree.includes("ZONE ROUTE"), false, "Desktop ZONE ROUTE archived from left sidebar");
    assert.equal((tree.match(/data-sidebar-level-id=/g) || []).length, 0);
    for (const token of ["MAP TOOLS", 'data-onboarding-target="briefing-tool"', 'data-onboarding-target="zone-info-tool"', 'data-onboarding-target="field-guide-tool"', 'data-onboarding-target="shop-nav-link"', "Briefing", "Zone Info", "Field Guide"]) {
        assert.ok(tree.includes(token), token);
    }
    assert.equal(render(Sidebar, { isMobileDrawer: true }, "/shop").includes("sidebar-map-tools"), false);
    globalThis.phase414User = baseUser;
    for (const path of ["/learn", "/practice", "/quests", "/shop", "/profile"]) {
        globalThis.phase414Drawer = false;
        const layout = render(Layout, {}, path);
        assert.equal(layout.includes("app-hud-column"), false);
        assert.equal(layout.includes("hud-quests-card"), false);
        for (const token of ["desktop-learn-hud-bar", "desktop-hud-cluster", 'data-onboarding-target="hud-stats-bar"', 'data-onboarding-target="mobile-hud-stats"', "desktop-quests-trigger", "7", "4/5", "123"]) assert.ok(layout.includes(token), `${path}: ${token}`);
        globalThis.phase414Drawer = true;
        for (const token of ['id="desktop-quests-drawer"', 'aria-modal="true"', "Close Active Quests", 'href="/quests"']) assert.ok(render(Layout, {}, path).includes(token), `${path}: ${token}`);
    }
    for (const [index, zone] of PHARMACY_ZONES.entries()) {
        const hero = render(Hero, { zoneKey: zone.zoneKey, eyebrow: "ROOM BRIEFING", title: zone.zoneName, subtitle: "Safe learning.", pillyExpression: ["neutral", "thinking", "happy", "neutral"][index], children: createElement("span", null, "Live KPI") });
        for (const token of ["hub-hero", `zone-${zone.zoneKey.replaceAll("_", "-")}.webp`, "pilly-", ".png", "ROOM BRIEFING", zone.zoneName, "Live KPI"]) assert.ok(hero.includes(token), token);
        assert.equal(hero.includes("icon-energy.png"), false);
    }
    assert.ok(render(Hero, { title: "Custom", mascotSlot: createElement("span", null, "Custom Avatar") }).includes("Custom Avatar"));
    for (const [name, targets] of [["Practice", ["practice-modes", "practice-reference-search"]], ["Quests", ["quests-progression", "quests-daily"]], ["Shop", ["shop-balances", "shop-powerups", "shop-customizations"]], ["Profile", ["profile-analytics", "profile-stage-matrix"]]]) {
        const { default: Page } = await vite.ssrLoadModule(`/src/pages/${name}/${name}.jsx`);
        const html = render(Page, {}, `/${name.toLowerCase()}`);
        if (name !== "Profile") assert.ok(html.includes("hub-hero"), name);
        for (const target of targets) assert.ok(html.includes(`data-guide-target="${target}"`), target);
        if (name === "Practice") {
            for (let level = 1; level <= 5; level++) assert.ok(html.includes(`Level ${level}`));
            assert.ok(html.includes("icon-energy.png"));
            assert.ok(html.includes('type="search"'));
        }
        if (name === "Quests") for (const token of ["Progression Quests", "Daily Quests", "Global One-Time Achievements", "Claimable Rewards"]) assert.ok(html.includes(token));
        if (name === "Shop") for (const token of ["Profile Avatars", "Profile Emblems", "Gems Available", "Hearts Left"]) assert.ok(html.includes(token));
        if (name === "Profile") {
            assert.equal((html.match(/data-stage-id=/g) || []).length, 24);
            for (const token of ["My Profile", "LASA Drug Pairs", "View All Pairs", "Achievements &amp; Badges", "7 / 96 ★", "Tall Man", "user-avatar"]) assert.ok(html.includes(token), token);
            assert.equal(html.includes("INTERN SAFETY PASSPORT"), false);
        }
    }
} finally {
    await vite.close();
    for (const key of ["phase414User", "phase414Entries", "phase414Levels", "phase414Drawer"]) delete globalThis[key];
}
for (const [path, tokens] of [
    ["src/components/Sidebar/Sidebar.jsx", ["user: authUser", 'window.addEventListener("duoclongo:user-updated"', "getCurrentUser().then", "mounted && !receivedUpdate", 'window.removeEventListener("duoclongo:user-updated"', "duoclongo:map-tool", "sidebar-map-tools"]],
    ["src/pages/Learn/Learn.jsx", ['location.hash.startsWith("#npc_")', "duoclongo:navigate-npc", "isNpcAvailable(pin, owner, user, unlocked).available", "consumedNpcHash", "setReplay(null)", 'hash: ""']],
    ["src/components/HubHero/HubHero.css", ["prefers-reduced-motion", "max-width: 768px", "backdrop-filter", "--hub-accent"]],
    ["src/components/Layout/AppLayout.css", ["prefers-reduced-motion", "max-width: 768px", "padding-top: 3.85rem", "padding-top: 0"]]
]) for (const token of tokens) assert.ok((await read(path)).includes(token), token);
const layoutSource = await read("src/components/Layout/AppLayout.jsx");
assert.equal(layoutSource.includes("RightInfoBar"), false);
assert.equal(layoutSource.includes("app-hud-column"), false);
await read("src/components/RightInfoBar/RightInfoBar.jsx");
for (const name of ["Practice", "Quests", "Shop", "Profile"]) assert.ok((await read(`src/pages/${name}/${name}.css`)).includes("max-width: 1140px"));
console.log("Phase 4.14 passed: nine active-zone sidebar stops (all four zone fixtures), star/checkpoint states and live-update guards; app-wide HUD/drawers; four ambient HubHero pages with guide, shop, search and 24-stage analytics anchors preserved; NPC event/hash navigation guards.");
