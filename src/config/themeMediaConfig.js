import themeSfxManifest from "../data/themeSfxManifest.json" with { type: "json" };

const BASE_URL = ((typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/").replace(/\/?$/, "/");

function assetUrl(relPath) {
    if (!relPath) return null;
    return `${BASE_URL}${relPath.replace(/^\/+/, "")}`;
}

export const PILLY_THEME_PACKS = {
    cosmic: [1, 2, 3, 4].map((n) => assetUrl(`assets/pilly/themes/cosmic/frame-${n}.png`)),
    cyber: [1, 2, 3, 4].map((n) => assetUrl(`assets/pilly/themes/cyber/frame-${n}.png`)),
    royal: [1, 2, 3, 4].map((n) => assetUrl(`assets/pilly/themes/royal/frame-${n}.png`)),
    mystic: [1, 2, 3, 4].map((n) => assetUrl(`assets/pilly/themes/mystic/frame-${n}.png`)),
    ember: [1, 2, 3, 4].map((n) => assetUrl(`assets/pilly/themes/ember/frame-${n}.png`))
};

export const THEME_MEDIA_REGISTRY = {
    default: {
        ambientPreset: { type: "mint_motes", density: 14, speed: 0.55 },
        loadingScene: null,
        pillyPack: null,
        hasElevenLabsSfx: false,
        hasLegendaryBgm: false
    },
    forest_explorer: {
        ambientPreset: { type: "leaf_motes", density: 16, speed: 0.6 },
        loadingScene: null,
        pillyPack: null,
        hasElevenLabsSfx: false,
        hasLegendaryBgm: false
    },
    ocean_current: {
        ambientPreset: { type: "ocean_bubbles", density: 18, speed: 0.65 },
        loadingScene: null,
        pillyPack: null,
        hasElevenLabsSfx: false,
        hasLegendaryBgm: false
    },
    cloud_nine: {
        ambientPreset: { type: "sky_wisps", density: 16, speed: 0.5 },
        loadingScene: null,
        pillyPack: null,
        hasElevenLabsSfx: false,
        hasLegendaryBgm: false
    },
    midnight_galaxy: {
        ambientPreset: { type: "constellations", density: 38, speed: 0.7 },
        loadingScene: null,
        pillyPack: "cosmic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    neon_lab: {
        ambientPreset: { type: "cyber_grid", density: 28, speed: 1.0 },
        loadingScene: null,
        pillyPack: "cyber",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    sakura: {
        ambientPreset: { type: "sakura_petals", density: 26, speed: 0.78 },
        loadingScene: null,
        pillyPack: "mystic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    arctic: {
        ambientPreset: { type: "arctic_frost", density: 30, speed: 0.72 },
        loadingScene: null,
        pillyPack: "mystic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    sunset: {
        ambientPreset: { type: "sunset_embers", density: 24, speed: 0.65 },
        loadingScene: null,
        pillyPack: "ember",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    ember: {
        ambientPreset: { type: "molten_embers", density: 36, speed: 1.05 },
        loadingScene: assetUrl("assets/themes/loading-ember.png"),
        pillyPack: "ember",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    mystic_forest: {
        ambientPreset: { type: "bioluminescent_fireflies", density: 34, speed: 0.8 },
        loadingScene: assetUrl("assets/themes/loading-mystic_forest.png"),
        pillyPack: "mystic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    retro_terminal: {
        ambientPreset: { type: "crt_phosphor", density: 30, speed: 0.9 },
        loadingScene: assetUrl("assets/themes/loading-retro_terminal.png"),
        pillyPack: "cyber",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    biohazard_lab: {
        ambientPreset: { type: "biosafety_hex", density: 26, speed: 0.85 },
        loadingScene: assetUrl("assets/themes/loading-biohazard_lab.png"),
        pillyPack: "cyber",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    candy_pop: {
        ambientPreset: { type: "candy_sparkles", density: 30, speed: 0.88 },
        loadingScene: assetUrl("assets/themes/loading-candy_pop.png"),
        pillyPack: "mystic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: false
    },
    cosmic_nebula: {
        ambientPreset: { type: "cosmic_nebula_stars", density: 52, speed: 0.95 },
        loadingScene: assetUrl("assets/themes/loading-cosmic_nebula.png"),
        pillyPack: "cosmic",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: true
    },
    golden_scholar: {
        ambientPreset: { type: "golden_leaf_motes", density: 44, speed: 0.78 },
        loadingScene: assetUrl("assets/themes/loading-golden_scholar.png"),
        pillyPack: "royal",
        hasElevenLabsSfx: true,
        hasLegendaryBgm: true
    }
};

export function normalizeThemeId(themeId) {
    if (!themeId || themeId === "default") return "default";
    return Object.hasOwn(THEME_MEDIA_REGISTRY, themeId) ? themeId : "default";
}

export function getActiveDocumentThemeId() {
    if (typeof document === "undefined") return "default";
    const attr = document.documentElement?.getAttribute("data-theme")
        || document.body?.getAttribute?.("data-theme")
        || "";
    return normalizeThemeId(attr);
}

export function getThemeMedia(themeId) {
    const id = normalizeThemeId(themeId);
    const entry = THEME_MEDIA_REGISTRY[id] || THEME_MEDIA_REGISTRY.default;
    const sfxCues = themeSfxManifest?.themes?.[id]?.cues || null;
    return {
        id,
        ...entry,
        sfxCues,
        pillyFrames: entry.pillyPack ? (PILLY_THEME_PACKS[entry.pillyPack] || null) : null
    };
}

export function getThemeLoadingSceneUrl(themeId) {
    return getThemeMedia(themeId).loadingScene;
}

export function getThemePillyPackId(themeId) {
    return getThemeMedia(themeId).pillyPack;
}

export function getThemePillyFrames(themeId) {
    return getThemeMedia(themeId).pillyFrames;
}

export function isLegendaryBgmTheme(themeId) {
    return Boolean(getThemeMedia(themeId).hasLegendaryBgm);
}

export function getThemePerks(theme) {
    if (!theme) return [];
    const rarityId = theme?.rarity?.id || "common";
    const media = getThemeMedia(theme.id);
    const perks = [];
    if (rarityId === "rare" || rarityId === "epic" || rarityId === "legendary") {
        perks.push({ id: "ambient", label: "Ambient FX" });
    }
    if (media.loadingScene) {
        perks.push({ id: "loading", label: "Custom Loading Scene" });
    }
    if (media.hasElevenLabsSfx && media.sfxCues) {
        perks.push({ id: "sfx", label: "ElevenLabs SFX" });
    }
    if (media.pillyFrames && (rarityId === "epic" || rarityId === "legendary" || rarityId === "rare")) {
        perks.push({ id: "pilly", label: "Pilly Special Anim" });
    }
    if (media.hasLegendaryBgm) {
        perks.push({ id: "bgm", label: "Harmonic Aura" });
    }
    return perks;
}
