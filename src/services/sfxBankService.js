import sfxManifest from "../data/sfxManifest.json" with { type: "json" };

/**
 * Industry-Grade Studio SFX Bank (Web Audio AudioBuffer Engine).
 *
 * - Plays pre-generated 44.1 kHz / 128 kbps ElevenLabs studio SFX stored locally
 *   under public/audio/sfx/ with <2ms latency, clean polyphony, studio gain
 *   leveling, and click-free stop fades.
 * - Toggle `STUDIO_SFX_ENABLED = false` (or restore from archive/sfx-backup-v1/)
 *   to instantly revert to the original pure Web Audio synthesizers.
 * - Gracefully returns `{ played: false }` in SSR, offline/unloaded states, or
 *   mocked Node unit-test environments so callers fall back seamlessly to the
 *   built-in Web Audio synths.
 */
export const STUDIO_SFX_ENABLED = true;

// Cues flagged during /test-audio A/B review stay on the original Web Audio synths;
// approved cues (purchase, match_success, match_complete, victory_standard, victory_platinum)
// play the ElevenLabs studio MP3s.
export const DISABLED_STUDIO_SFX_CUES = new Set([
    "nav_tap",
    "correct",
    "incorrect",
    "heart_loss",
    "diamond_launch",
    "quest_claim",
    "equip_whoosh"
]);

const MUTE_KEY = "duoclongo_completion_muted";
const SFX_MUTE_KEY = "lasa_sfx_muted";
const SFX_VOLUME_KEY = "lasa_sfx_volume";
const DEFAULT_SFX_VOLUME = 0.85;
const CUES = sfxManifest?.cues || {};
const rawArrayBuffers = new Map();
const decodedBuffers = new Map();
const fetchBlockedCues = new Set();
const pendingLoads = new Map();
const activeStops = new Set();

let sharedCtx = null;
let muteListenerAttached = false;
let gesturePreloadAttached = false;
let studioSfxTempBypass = false;

/**
 * Temporarily bypasses studio MP3 SFX while executing `fn`, allowing A/B test
 * utilities (like /test-audio) to play the exact original Web Audio synths.
 */
export function withOriginalSynthOnly(fn) {
    const prev = studioSfxTempBypass;
    studioSfxTempBypass = true;
    try {
        return fn();
    } finally {
        studioSfxTempBypass = prev;
    }
}

function resolveAssetPath(relPath) {
    if (!relPath) return null;
    const base = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";
    const cleanBase = base.endsWith("/") ? base : `${base}/`;
    const cleanRel = relPath.startsWith("/") ? relPath.slice(1) : relPath;
    return `${cleanBase}${cleanRel}`;
}

function readMutedFlag() {
    try {
        if (typeof localStorage !== "undefined") {
            const explicit = localStorage.getItem(SFX_MUTE_KEY);
            if (explicit !== null) return explicit === "true";
            return localStorage.getItem(MUTE_KEY) === "true";
        }
        return false;
    } catch {
        return false;
    }
}

function readSfxVolumeScale() {
    try {
        if (typeof localStorage !== "undefined") {
            const raw = localStorage.getItem(SFX_VOLUME_KEY);
            if (raw !== null) {
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
            }
        }
    } catch { /* ignore */ }
    return DEFAULT_SFX_VOLUME;
}

function isBrowserAudioBufferCapable() {
    if (typeof window === "undefined" || typeof window.fetch !== "function") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !AudioCtx.prototype) return false;
    return (
        typeof AudioCtx.prototype.decodeAudioData === "function" &&
        typeof AudioCtx.prototype.createBufferSource === "function"
    );
}

function ensureMuteListener() {
    if (muteListenerAttached || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    muteListenerAttached = true;
    window.addEventListener("duoclongo:sfx-mute-changed", (event) => {
        if (event?.detail?.muted) {
            stopAllStudioSfx();
        }
    });
}

function getSharedContext() {
    if (!isBrowserAudioBufferCapable()) return null;
    if (!sharedCtx || sharedCtx.state === "closed") {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        sharedCtx = new AudioCtx();
    }
    return sharedCtx;
}

export function stopAllStudioSfx() {
    activeStops.forEach((stop) => {
        try { stop(); } catch { /* Already stopped. */ }
    });
    activeStops.clear();
}

async function fetchRawCue(cueId) {
    const meta = CUES[cueId];
    if (!meta?.path || typeof window === "undefined" || typeof window.fetch !== "function") return null;
    if (rawArrayBuffers.has(cueId)) return rawArrayBuffers.get(cueId);
    const url = resolveAssetPath(meta.path);
    if (!url) return null;
    try {
        const res = await window.fetch(url);
        if (res.status !== 200) {
            // Browser download managers (e.g. IDM) can intercept fetch("*.mp3") with 204.
            // Mark cue for direct HTML5 Audio fallback so studio SFX still play cleanly.
            fetchBlockedCues.add(cueId);
            return null;
        }
        const arrayBuf = await res.arrayBuffer();
        if (!arrayBuf || arrayBuf.byteLength < 100) {
            fetchBlockedCues.add(cueId);
            return null;
        }
        fetchBlockedCues.delete(cueId);
        rawArrayBuffers.set(cueId, arrayBuf);
        return arrayBuf;
    } catch {
        return null;
    }
}

function playHtmlAudioFallback(cueId, { gain, playbackRate = 1.0 } = {}) {
    const meta = CUES[cueId];
    if (!meta?.path || typeof window === "undefined" || typeof window.Audio !== "function") {
        return { played: false, stop: () => {} };
    }
    const url = resolveAssetPath(meta.path);
    if (!url) return { played: false, stop: () => {} };
    try {
        const audio = new window.Audio(url);
        audio.preload = "auto";
        const baseGain = Number.isFinite(Number(gain))
            ? Math.max(0, Math.min(1, Number(gain)))
            : (meta.defaultGain ?? 0.55);
        audio.volume = Math.max(0, Math.min(1, baseGain * readSfxVolumeScale()));
        audio.playbackRate = Math.max(0.5, Math.min(2.0, Number(playbackRate) || 1.0));
        let stopped = false;
        const stop = () => {
            if (stopped) return;
            stopped = true;
            activeStops.delete(stop);
            try {
                audio.pause();
                audio.currentTime = 0;
            } catch { /* Already stopped. */ }
        };
        audio.addEventListener("ended", () => {
            stopped = true;
            activeStops.delete(stop);
        }, { once: true });
        audio.addEventListener("error", () => {
            stopped = true;
            activeStops.delete(stop);
        }, { once: true });
        activeStops.add(stop);
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(stop);
        }
        return { played: true, stop };
    } catch {
        return { played: false, stop: () => {} };
    }
}

async function ensureCueDecoded(cueId) {
    if (!STUDIO_SFX_ENABLED || !CUES[cueId] || !isBrowserAudioBufferCapable()) return null;
    if (decodedBuffers.has(cueId)) return decodedBuffers.get(cueId);
    if (pendingLoads.has(cueId)) return pendingLoads.get(cueId);

    const promise = (async () => {
        try {
            const raw = await fetchRawCue(cueId);
            if (!raw) return null;
            const ctx = getSharedContext();
            if (!ctx) return null;
            // Clone ArrayBuffer because decodeAudioData detaches its input buffer.
            const decoded = await ctx.decodeAudioData(raw.slice(0));
            decodedBuffers.set(cueId, decoded);
            return decoded;
        } catch {
            return null;
        } finally {
            pendingLoads.delete(cueId);
        }
    })();

    pendingLoads.set(cueId, promise);
    return promise;
}

/**
 * Fetches (and decodes when AudioContext is available) all studio SFX cues into
 * memory so button clicks, chimes, and victory fanfares fire with <2ms latency.
 */
export function preloadStudioSfx() {
    if (!STUDIO_SFX_ENABLED || !isBrowserAudioBufferCapable()) return Promise.resolve(0);
    ensureMuteListener();
    const cueIds = Object.keys(CUES).filter((id) => !DISABLED_STUDIO_SFX_CUES.has(id));
    return Promise.all(cueIds.map((id) => ensureCueDecoded(id))).then(
        (results) => results.filter(Boolean).length
    );
}

/**
 * Lazily arms one-time user-gesture preloading in real browser sessions so the
 * SFX bank warms up automatically on the very first click/tap/keypress.
 */
export function attachStudioSfxWarmup() {
    if (gesturePreloadAttached || !STUDIO_SFX_ENABLED || !isBrowserAudioBufferCapable()) return;
    gesturePreloadAttached = true;
    ensureMuteListener();
    const warmup = () => {
        window.removeEventListener("pointerdown", warmup, true);
        window.removeEventListener("keydown", warmup, true);
        const ctx = getSharedContext();
        if (ctx && ctx.state === "suspended") {
            ctx.resume().catch(() => {});
        }
        preloadStudioSfx().catch(() => {});
    };
    window.addEventListener("pointerdown", warmup, { capture: true, passive: true });
    window.addEventListener("keydown", warmup, { capture: true, passive: true });
}

// Auto-arm in browser environments without touching AudioContext during SSR/Node tests.
if (typeof window !== "undefined") {
    attachStudioSfxWarmup();
}

/**
 * Plays a pre-decoded studio SFX cue with zero latency.
 * Returns `{ played: true, stop }` if played via studio AudioBuffer, or
 * `{ played: false, stop: () => {} }` if callers should fall back to Web Audio synth.
 *
 * @param {string} cueId - Key from src/data/sfxManifest.json
 * @param {Object} [options]
 * @param {number} [options.gain] - Optional volume override (0..1)
 * @param {number} [options.playbackRate=1.0] - Optional pitch/speed multiplier
 * @param {boolean} [options.muted] - Explicit mute override
 * @param {boolean} [options.forceUnmuted=false] - Bypass stored mute flag (e.g., unmute toggle click)
 * @returns {{ played: boolean, stop: () => void }}
 */
export function playStudioSfx(
    cueId,
    { gain, playbackRate = 1.0, muted = undefined, forceUnmuted = false, allowDisabled = false } = {}
) {
    const noop = { played: false, stop: () => {} };
    if (
        !STUDIO_SFX_ENABLED ||
        studioSfxTempBypass ||
        (!allowDisabled && DISABLED_STUDIO_SFX_CUES.has(cueId)) ||
        !CUES[cueId] ||
        !isBrowserAudioBufferCapable()
    ) {
        return noop;
    }

    const isMuted = typeof muted === "boolean" ? muted : (!forceUnmuted && readMutedFlag());
    if (isMuted) return { played: true, stop: () => {} };

    ensureMuteListener();

    const buffer = decodedBuffers.get(cueId);
    if (!buffer) {
        if (fetchBlockedCues.has(cueId)) {
            return playHtmlAudioFallback(cueId, { gain, playbackRate });
        }
        // Trigger background decode for subsequent taps, and let caller use instant synth fallback now.
        ensureCueDecoded(cueId).catch(() => {});
        return noop;
    }

    const ctx = getSharedContext();
    if (!ctx) return noop;

    let source = null;
    let gainNode = null;
    let stopped = false;

    const stop = () => {
        if (stopped) return;
        stopped = true;
        activeStops.delete(stop);
        try {
            if (gainNode && ctx.state === "running") {
                const now = ctx.currentTime;
                gainNode.gain.cancelScheduledValues(now);
                gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
                gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
            }
            if (source) {
                source.stop(ctx.currentTime + 0.018);
            }
        } catch {
            try { source?.stop(); } catch { /* Already ended. */ }
        }
        try { source?.disconnect(); } catch { /* Released. */ }
        try { gainNode?.disconnect(); } catch { /* Released. */ }
    };

    const startPlayback = () => {
        if (stopped || ctx.state !== "running") return;
        if (typeof muted === "boolean" ? muted : (!forceUnmuted && readMutedFlag())) {
            stop();
            return;
        }
        try {
            source = ctx.createBufferSource();
            gainNode = ctx.createGain();
            source.buffer = buffer;
            source.playbackRate.value = Math.max(0.5, Math.min(2.0, Number(playbackRate) || 1.0));
            const baseGain = Number.isFinite(Number(gain))
                ? Math.max(0, Math.min(1, Number(gain)))
                : (CUES[cueId]?.defaultGain ?? 0.55);
            const targetGain = Math.max(0, Math.min(1, baseGain * readSfxVolumeScale()));
            gainNode.gain.setValueAtTime(targetGain, ctx.currentTime);
            source.connect(gainNode);
            gainNode.connect(ctx.destination);
            source.onended = () => {
                stopped = true;
                activeStops.delete(stop);
                try { source?.disconnect(); } catch { /* Released. */ }
                try { gainNode?.disconnect(); } catch { /* Released. */ }
            };
            activeStops.add(stop);
            source.start(ctx.currentTime);
        } catch {
            stop();
        }
    };

    if (ctx.state === "running") {
        startPlayback();
        return { played: true, stop };
    }

    if (ctx.state === "suspended") {
        Promise.resolve(ctx.resume()).then(startPlayback).catch(stop);
        return { played: true, stop };
    }

    return noop;
}

export function getStudioSfxCueIds() {
    return Object.keys(CUES);
}
