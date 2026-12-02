import legacyMascotMain from "../assets/mascot/mascot_main.png";
import legacyMascotFill from "../assets/mascot/mascot_fill.png";

/**
 * Centralized Pilly Mascot Asset Registry.
 *
 * Automatically resolves generated Pilly PNGs placed in `src/assets/pilly/`
 * (see `docs/thesis-plan/ASSET_MANIFEST.md`) and falls back cleanly to the
 * temporary `mascot_main.png` / `mascot_fill.png` placeholders until the final
 * artwork is dropped into place.
 *
 * NOTE: Never map `icon-energy.png` (lightning bolt UI icon) as a Pilly pose.
 */
const generatedPillyModules = import.meta.glob("../assets/pilly/*.png", {
    eager: true,
    import: "default"
});

function resolvePillyFile(filename, fallback) {
    return generatedPillyModules[`../assets/pilly/${filename}`] || fallback;
}

export const PILLY_ASSET_PATHS = {
    neutral: "src/assets/pilly/pilly-neutral.png",
    happy: "src/assets/pilly/pilly-happy.png",
    thinking: "src/assets/pilly/pilly-thinking.png",
    warning: "src/assets/pilly/pilly-warning.png",
    silhouette: "src/assets/pilly/pilly-silhouette.png"
};

export const PILLY_PORTRAITS = {
    neutral: resolvePillyFile("pilly-neutral.png", legacyMascotMain),
    happy: resolvePillyFile("pilly-happy.png", legacyMascotMain),
    thinking: resolvePillyFile("pilly-thinking.png", legacyMascotMain),
    warning: resolvePillyFile("pilly-warning.png", legacyMascotMain),
    silhouette: resolvePillyFile("pilly-silhouette.png", legacyMascotFill)
};

const EXPRESSION_TO_POSE = {
    default: "neutral",
    neutral: "neutral",
    normal: "neutral",
    main: "neutral",
    happy: "happy",
    excited: "happy",
    proud: "happy",
    maracas: "happy",
    party: "happy",
    thinking: "thinking",
    guide: "thinking",
    grad: "thinking",
    doctor: "thinking",
    warning: "warning",
    alert: "warning",
    silhouette: "silhouette",
    fill: "silhouette",
    shadow: "silhouette"
};

/**
 * Resolves the canonical Pilly expression/mascot image URL.
 * @param {string} [expression="default"]
 * @returns {string}
 */
const generatedCostumeModules = import.meta.glob("../assets/pilly/costumes/*.png", { eager: true, import: "default" });
export const PILLY_COSTUME_PORTRAITS = Object.fromEntries(["intern", "doctor", "apothecary", "platinum"].map((key) => [
    `costume_${key}`, generatedCostumeModules[`../assets/pilly/costumes/pilly-costume-${key}.png`] || PILLY_PORTRAITS.neutral
]));
export function getPillyCostumeAsset(costumeId) {
    return Object.hasOwn(PILLY_COSTUME_PORTRAITS, costumeId) ? PILLY_COSTUME_PORTRAITS[costumeId] : PILLY_PORTRAITS.neutral;
}

export function getPillyAsset(expression = "default", costumeId = null) {
    const pose = EXPRESSION_TO_POSE[expression] || "neutral";
    if (pose === "silhouette") return PILLY_PORTRAITS.silhouette;
    if (costumeId && Object.hasOwn(PILLY_COSTUME_PORTRAITS, costumeId)) return PILLY_COSTUME_PORTRAITS[costumeId];
    return PILLY_PORTRAITS[pose] || PILLY_PORTRAITS.neutral;
}

/**
 * Returns the canonical pose key for a given UI expression name.
 * @param {string} [expression="default"]
 * @returns {"neutral"|"happy"|"thinking"|"warning"|"silhouette"}
 */
export function getPillyPoseKey(expression = "default") {
    return EXPRESSION_TO_POSE[expression] || "neutral";
}
