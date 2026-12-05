import { ZONE_BACKDROPS, ZONE_MOBILE_BACKDROPS } from "../config/zoneAssets.js";
import { NPC_PORTRAITS } from "../config/npcAssets.js";
import { PILLY_PORTRAITS, PILLY_COSTUME_PORTRAITS } from "../config/pillyAssets.js";
import { preloadStudioSfx } from "./sfxBankService.js";

const preloadedSessionKeys = new Set();
const preloadedImageCache = new Map();

/**
 * Returns whether the initial authenticated app assets have already been
 * preloaded for the given session key during this page lifetime.
 */
export function hasPreloadedInitialApp(sessionKey) {
    if (!sessionKey) return false;
    return preloadedSessionKeys.has(sessionKey);
}

/**
 * Marks initial app assets as preloaded for this session key so switching
 * tabs between Learn, Practice, Shop, and Profile stays instant.
 */
export function markInitialAppPreloaded(sessionKey) {
    if (!sessionKey) return;
    preloadedSessionKeys.add(sessionKey);
}

/**
 * Clears the initial preload state (e.g., on sign-out) so the next login
 * or registration runs the dancing Pilly preloader cleanly.
 */
export function resetInitialAppPreload() {
    preloadedSessionKeys.clear();
}

/**
 * Collects the core visual assets needed for a crisp, zero-pop-in initial
 * render of the pharmacy map and navigation shell after login/registration.
 *
 * @param {Object|null} user
 * @returns {string[]}
 */
export function collectInitialAppAssets(user = null) {
    const urls = new Set();
    const isCompactViewport = typeof window !== "undefined" && window.innerWidth <= 768;

    // Prioritize the viewport-appropriate zone backdrops first
    const primaryBackdrops = isCompactViewport ? ZONE_MOBILE_BACKDROPS : ZONE_BACKDROPS;
    for (const url of Object.values(primaryBackdrops)) {
        if (url) urls.add(url);
    }

    // NPC portraits shown on map pins and encounters
    for (const url of Object.values(NPC_PORTRAITS)) {
        if (url) urls.add(url);
    }

    // Core Pilly expressions + equipped costume if any
    for (const key of ["neutral", "happy", "thinking", "warning"]) {
        if (PILLY_PORTRAITS[key]) urls.add(PILLY_PORTRAITS[key]);
    }
    const equippedCostume = user?.equipped_pilly_costume;
    if (equippedCostume && Object.hasOwn(PILLY_COSTUME_PORTRAITS, equippedCostume) && PILLY_COSTUME_PORTRAITS[equippedCostume]) {
        urls.add(PILLY_COSTUME_PORTRAITS[equippedCostume]);
    }

    return Array.from(urls);
}

/**
 * Preloads and decodes an array of image URLs into browser cache with
 * incremental progress, a smooth minimum display duration, and a hard timeout
 * fallback so slow connections never get stuck.
 *
 * @param {string[]} urls
 * @param {Object} [options]
 * @param {Function} [options.onProgress]
 * @param {number} [options.minDurationMs=600]
 * @param {number} [options.timeoutMs=4000]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ loaded: number, total: number, timedOut: boolean, cancelled: boolean }>}
 */
export function preloadImageAssets(
    urls = [],
    { onProgress, minDurationMs = 600, timeoutMs = 4000, signal } = {}
) {
    const uniqueUrls = Array.from(new Set((urls || []).filter(Boolean)));
    const total = uniqueUrls.length;
    const startedAt = Date.now();

    const emit = (loaded, percentOverride = null) => {
        if (typeof onProgress !== "function") return;
        const percent = percentOverride !== null
            ? percentOverride
            : total > 0
                ? Math.round((loaded / total) * 100)
                : 100;
        onProgress({ loaded, total, percent: Math.max(0, Math.min(100, percent)) });
    };

    if (signal?.aborted) {
        return Promise.resolve({ loaded: 0, total, timedOut: false, cancelled: true });
    }

    if (typeof window === "undefined" || typeof window.Image !== "function") {
        emit(total, 100);
        return Promise.resolve({ loaded: total, total, timedOut: false, cancelled: false });
    }

    // Warm up the studio SFX bank in parallel so UI/reward audio plays with <2ms latency
    preloadStudioSfx().catch(() => {});

    return new Promise((resolve) => {
        let settledCount = 0;
        let finished = false;
        let minTimerId = null;
        let hardTimeoutId = null;
        let smoothRampId = null;
        const cleanups = [];

        const cleanupAll = () => {
            if (minTimerId) { clearTimeout(minTimerId); minTimerId = null; }
            if (hardTimeoutId) { clearTimeout(hardTimeoutId); hardTimeoutId = null; }
            if (smoothRampId) { clearTimeout(smoothRampId); smoothRampId = null; }
            while (cleanups.length > 0) {
                const fn = cleanups.pop();
                try { fn(); } catch { /* ignore */ }
            }
            if (signal) signal.removeEventListener("abort", handleAbort);
        };

        const complete = ({ timedOut = false, cancelled = false } = {}) => {
            if (finished) return;
            finished = true;
            cleanupAll();
            if (!cancelled) emit(total, 100);
            resolve({ loaded: settledCount, total, timedOut, cancelled });
        };

        const finishWithMinDuration = (timedOut = false) => {
            if (finished) return;
            const elapsed = Date.now() - startedAt;
            const remaining = Math.max(0, minDurationMs - elapsed);
            if (remaining === 0) {
                complete({ timedOut, cancelled: false });
            } else {
                minTimerId = setTimeout(() => complete({ timedOut, cancelled: false }), remaining);
            }
        };

        const handleAbort = () => complete({ timedOut: false, cancelled: true });
        if (signal) signal.addEventListener("abort", handleAbort, { once: true });

        hardTimeoutId = setTimeout(() => {
            complete({ timedOut: true, cancelled: false });
        }, Math.max(timeoutMs, minDurationMs));

        if (total === 0) {
            emit(0, 40);
            smoothRampId = setTimeout(() => emit(0, 85), Math.round(minDurationMs * 0.45));
            finishWithMinDuration(false);
            return;
        }

        const markOneSettled = () => {
            if (finished) return;
            settledCount += 1;
            emit(settledCount);
            if (settledCount >= total) {
                finishWithMinDuration(false);
            }
        };

        emit(0, 12);

        for (const url of uniqueUrls) {
            const cached = preloadedImageCache.get(url);
            if (cached && cached.complete && cached.naturalWidth > 0) {
                markOneSettled();
                continue;
            }

            try {
                const img = new window.Image();
                img.decoding = "async";

                let done = false;
                const onDone = (ok) => {
                    if (done) return;
                    done = true;
                    img.onload = null;
                    img.onerror = null;
                    if (ok) preloadedImageCache.set(url, img);
                    markOneSettled();
                };

                img.onload = () => {
                    if (typeof img.decode === "function") {
                        img.decode().then(() => onDone(true)).catch(() => onDone(true));
                    } else {
                        onDone(true);
                    }
                };
                img.onerror = () => onDone(false);

                cleanups.push(() => {
                    img.onload = null;
                    img.onerror = null;
                });

                img.src = url;
                if (img.complete && img.naturalWidth > 0) {
                    onDone(true);
                }
            } catch {
                markOneSettled();
            }
        }
    });
}
