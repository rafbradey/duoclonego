const keyFor = route => `lasa_quest_pair_preview:${route}`;

export function getPairPreviewEnabled(route) {
    try { return globalThis.localStorage?.getItem(keyFor(route)) !== "off"; }
    catch { return true; }
}

export function savePairPreviewEnabled(route, enabled) {
    try { globalThis.localStorage?.setItem(keyFor(route), enabled ? "on" : "off"); }
    catch { /* The launch URL still carries the choice when storage is unavailable. */ }
}

export function pairPreviewLaunchRoute(route, enabled) {
    const [pathname, search = ""] = route.split("?");
    const params = new URLSearchParams(search);
    params.set("pairPreview", enabled ? "1" : "0");
    return `${pathname}?${params}`;
}
