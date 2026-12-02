/**
 * Centralized Pharmacy Zone 2D Map Backdrop Registry.
 *
 * Automatically resolves illustrated backdrops in `src/assets/zones/`
 * (supporting `.webp`, `.png`, or `.jpg`) and returns `null` when absent so
 * `<PharmacyZoneBackdrop />` falls back gracefully to its inline SVG floor plan.
 */
const zoneModules = import.meta.glob("../assets/zones/*.{webp,png,jpg}", {
    eager: true,
    import: "default"
});

const ZONE_BASE_NAMES = {
    storage: "zone-storage",
    shelving: "zone-shelving",
    prescription_counter: "zone-prescription-counter",
    counseling_booth: "zone-counseling-booth"
};

function resolveZoneFile(baseName) {
    for (const ext of ["webp", "png", "jpg"]) {
        const hit = zoneModules[`../assets/zones/${baseName}.${ext}`];
        if (hit) return hit;
    }
    return null;
}

export const ZONE_BACKDROPS = {
    storage: resolveZoneFile(ZONE_BASE_NAMES.storage),
    shelving: resolveZoneFile(ZONE_BASE_NAMES.shelving),
    prescription_counter: resolveZoneFile(ZONE_BASE_NAMES.prescription_counter),
    counseling_booth: resolveZoneFile(ZONE_BASE_NAMES.counseling_booth)
};

export function getZoneBackdropAsset(zoneKey) {
    return ZONE_BACKDROPS[zoneKey] || null;
}

export const ZONE_MOBILE_BACKDROPS = Object.fromEntries(
    Object.entries(ZONE_BASE_NAMES).map(([key, baseName]) => [key, resolveZoneFile(`${baseName}-mobile`)])
);

export function getZoneBackdropAssets(zoneKey) {
    return {
        desktop: ZONE_BACKDROPS[zoneKey] || null,
        mobile: ZONE_MOBILE_BACKDROPS[zoneKey] || null
    };
}
