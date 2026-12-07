import { isCelebrationMuted, setCelebrationMuted, getSfxVolume, setSfxVolume } from "../utils/celebrationEffects.js";
export { isCelebrationMuted as isSfxMuted, setCelebrationMuted as setSfxMuted, getSfxVolume, setSfxVolume };
import { playStudioSfx } from "./sfxBankService.js";
import { duckLegendaryBgm } from "./bgmService.js";
import { getActiveDocumentThemeId, getThemeMedia } from "../config/themeMediaConfig.js";
import audioMapping from "../data/audioMapping.json" with { type: "json" };
import audioVoicesConfig from "../data/audioVoices.json" with { type: "json" };

/**
 * Audio Feedback & Medication Pronunciation Service.
 *
 * 1. Web Audio API for gamified learner response feedback:
 *    - Correct: Upbeat, pleasant two-tone confirmation chime.
 *    - Incorrect: Low-pitched, dissonant descending error buzzer.
 *
 * 2. Static Pre-generated Audio for Medication Pronunciations:
 *    - All 50 canonical LASA pairs (100 medications), with four pre-generated
 *      ElevenLabs voices in public/audio/lasa/{bella,eric,matilda,brian}/.
 *    - Zero runtime Azure API calls, zero credential exposure in client builds.
 *    - Uses standard HTML5 Audio with speed control and fallback to Web Speech API.
 */

let audioCtx = null;
let activeAudioInstance = null;
let activeAudioCancel = null;
let lastDiamondHitAt = 0;

function getAudioContext() {
    if (typeof window === "undefined") return null;
    if (!audioCtx || audioCtx.state === "closed") {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function withRunningAudioContext(callback) {
    if (isCelebrationMuted() || typeof window === "undefined") return false;
    const requestedAt = Date.now();
    try {
        const ctx = getAudioContext();
        if (!ctx) return false;
        const run = () => {
            if (ctx.state !== "running" || isCelebrationMuted()) return;
            if (Date.now() - requestedAt > 200) return;
            try {
                callback(ctx);
            } catch {
                // Ignore Web Audio scheduling errors
            }
        };
        if (ctx.state === "running") {
            run();
            return true;
        }
        if (ctx.state === "suspended") {
            Promise.resolve(ctx.resume()).then(run).catch(() => {});
            return true;
        }
    } catch {
        // Silently ignore browser audio restrictions
    }
    return false;
}

/**
 * Plays an affirmative, pleasant two-tone confirmation chime.
 */
export function playCorrectSound() {
    if (isCelebrationMuted()) return;
    if (playStudioSfx("correct").played) return;
    try {
        const ctx = getAudioContext();
        if (!ctx || ctx.state !== "running") return;

        const now = ctx.currentTime;

        const volScale = getSfxVolume();
        if (volScale <= 0) return;

        // Note 1: C5 (523.25 Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(523.25, now);

        gain1.gain.setValueAtTime(0.18 * volScale, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc1.connect(gain1);
        gain1.connect(ctx.destination);

        osc1.onended = () => { try { osc1.disconnect(); gain1.disconnect(); } catch { /* Released. */ } };
        osc1.start(now);
        osc1.stop(now + 0.12);

        // Note 2: E5 (659.25 Hz) - Ascending harmony
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(659.25, now + 0.1);

        gain2.gain.setValueAtTime(0.22 * volScale, now + 0.1);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        osc2.connect(gain2);
        gain2.connect(ctx.destination);

        osc2.onended = () => { try { osc2.disconnect(); gain2.disconnect(); } catch { /* Released. */ } };
        osc2.start(now + 0.1);
        osc2.stop(now + 0.35);
    } catch {
        // Silently ignore browser audio restrictions
    }
}

/**
 * Plays a low, dissonant, descending error buzzer.
 * Strictly sounds like a mistake / error, NOT an achievement fanfare.
 */
export function playIncorrectSound() {
    if (isCelebrationMuted()) return;
    if (playStudioSfx("incorrect").played) return;
    try {
        const ctx = getAudioContext();
        if (!ctx || ctx.state !== "running") return;

        const now = ctx.currentTime;

        // Primary buzzer: Sawtooth wave descending from 160Hz to 110Hz
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(160, now);
        osc1.frequency.linearRampToValueAtTime(110, now + 0.28);

        gain1.gain.setValueAtTime(0.25, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc1.connect(gain1);
        gain1.connect(ctx.destination);

        osc1.onended = () => { try { osc1.disconnect(); gain1.disconnect(); } catch { /* Released. */ } };
        osc1.start(now);
        osc1.stop(now + 0.3);

        // Secondary dissonant tone: Square wave at 120Hz descending to 85Hz
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "square";
        osc2.frequency.setValueAtTime(124, now);
        osc2.frequency.linearRampToValueAtTime(88, now + 0.28);

        gain2.gain.setValueAtTime(0.18, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc2.connect(gain2);
        gain2.connect(ctx.destination);

        osc2.onended = () => { try { osc2.disconnect(); gain2.disconnect(); } catch { /* Released. */ } };
        osc2.start(now);
        osc2.stop(now + 0.28);
    } catch {
        // Silently ignore browser audio restrictions
    }
}

const DIAMOND_HIT_NOTES = [1046.5, 1318.5, 1568.0, 2093.0];
const DIAMOND_HIT_MIN_GAP_MS = 45;

/**
 * Plays a soft, airy crystalline shimmer (sine + triangle harmonic sweep
 * around 880Hz -> 1320Hz, ~120ms) when a flying-diamond burst launches.
 */
export function playDiamondLaunch() {
    if (isCelebrationMuted()) return false;
    if (playThemeSfx("diamond").played) return true;
    if (playStudioSfx("diamond_launch").played) return true;
    return withRunningAudioContext((ctx) => {
        const now = ctx.currentTime;

        // Primary crystalline sine sweep: 880Hz -> 1320Hz over 120ms
        const sineOsc = ctx.createOscillator();
        const sineGain = ctx.createGain();
        sineOsc.type = "sine";
        sineOsc.frequency.setValueAtTime(880, now);
        sineOsc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
        sineGain.gain.setValueAtTime(0.0001, now);
        sineGain.gain.exponentialRampToValueAtTime(0.085, now + 0.01);
        sineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
        sineOsc.connect(sineGain);
        sineGain.connect(ctx.destination);
        sineOsc.onended = () => {
            try { sineOsc.disconnect(); sineGain.disconnect(); } catch { /* Released. */ }
        };
        sineOsc.start(now);
        sineOsc.stop(now + 0.135);

        // Airy upper triangle harmonic shimmer: 1320Hz -> 1980Hz
        const shimmerStart = now + 0.012;
        const triOsc = ctx.createOscillator();
        const triGain = ctx.createGain();
        triOsc.type = "triangle";
        triOsc.frequency.setValueAtTime(1320, shimmerStart);
        triOsc.frequency.exponentialRampToValueAtTime(1980, shimmerStart + 0.11);
        triGain.gain.setValueAtTime(0.0001, shimmerStart);
        triGain.gain.exponentialRampToValueAtTime(0.032, shimmerStart + 0.012);
        triGain.gain.exponentialRampToValueAtTime(0.0001, shimmerStart + 0.115);
        triOsc.connect(triGain);
        triGain.connect(ctx.destination);
        triOsc.onended = () => {
            try { triOsc.disconnect(); triGain.disconnect(); } catch { /* Released. */ }
        };
        triOsc.start(shimmerStart);
        triOsc.stop(shimmerStart + 0.125);
    });
}

/**
 * Plays a bright, bell-like ascending sparkle ping (C6 -> E6 -> G6 -> C7)
 * with fast attack and 180ms exponential decay as flying diamonds land on the HUD.
 * Throttled so rapid cascades never clip.
 *
 * @param {number} [index=0] - Arrival index in the current burst
 */
export function playDiamondHit(index = 0) {
    if (isCelebrationMuted() || typeof window === "undefined") return false;
    const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (nowMs - lastDiamondHitAt < DIAMOND_HIT_MIN_GAP_MS) return false;
    lastDiamondHitAt = nowMs;

    const safeIdx = Math.max(0, Math.trunc(Number(index) || 0));
    const freq = DIAMOND_HIT_NOTES[safeIdx % DIAMOND_HIT_NOTES.length];

    return withRunningAudioContext((ctx) => {
        const now = ctx.currentTime;

        // Fundamental bell-like sine tone (fast attack, 180ms smooth exponential decay)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.09, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.185);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
            try { osc.disconnect(); gain.disconnect(); } catch { /* Released. */ }
        };
        osc.start(now);
        osc.stop(now + 0.195);

        // Subtle crystalline overtone (triangle harmonic) for bright gem sparkle
        const overtoneOsc = ctx.createOscillator();
        const overtoneGain = ctx.createGain();
        overtoneOsc.type = "triangle";
        overtoneOsc.frequency.setValueAtTime(freq * 2, now);
        overtoneGain.gain.setValueAtTime(0.0001, now);
        overtoneGain.gain.exponentialRampToValueAtTime(0.022, now + 0.005);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        overtoneOsc.connect(overtoneGain);
        overtoneGain.connect(ctx.destination);
        overtoneOsc.onended = () => {
            try { overtoneOsc.disconnect(); overtoneGain.disconnect(); } catch { /* Released. */ }
        };
        overtoneOsc.start(now);
        overtoneOsc.stop(now + 0.12);
    });
}

export const playDiamondSparkle = playDiamondLaunch;
export const playDiamondCollect = playDiamondHit;

const MAX_THEME_AUDIO = 36;
const themeRawBuffers = new Map();
const themeDecodedBuffers = new Map();
const themePendingLoads = new Map();
const themeFetchBlocked = new Set();
const activeThemeStops = new Set();

function isThemeAudioBufferCapable() {
    if (typeof window === "undefined" || typeof window.fetch !== "function") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    return Boolean(
        AudioCtx &&
        AudioCtx.prototype &&
        typeof AudioCtx.prototype.decodeAudioData === "function" &&
        typeof AudioCtx.prototype.createBufferSource === "function"
    );
}

function resolveThemeCueMeta(themeId, cueName) {
    const resolvedTheme = themeId || getActiveDocumentThemeId();
    const media = getThemeMedia(resolvedTheme);
    const meta = media?.sfxCues?.[cueName];
    if (!meta?.path) return null;
    return { themeId: media.id, cueName, meta, cacheKey: `${media.id}:${cueName}` };
}

async function decodeThemeCue(resolved) {
    if (!resolved || !isThemeAudioBufferCapable()) return null;
    const { cacheKey, meta } = resolved;
    if (themeDecodedBuffers.has(cacheKey)) return themeDecodedBuffers.get(cacheKey);
    if (themePendingLoads.has(cacheKey)) return themePendingLoads.get(cacheKey);

    const promise = (async () => {
        try {
            let raw = themeRawBuffers.get(cacheKey);
            if (!raw) {
                const url = resolveAssetPath(meta.path);
                if (!url) return null;
                const res = await window.fetch(url);
                if (res.status !== 200) {
                    themeFetchBlocked.add(cacheKey);
                    return null;
                }
                const buf = await res.arrayBuffer();
                if (!buf || buf.byteLength <= 1024) {
                    themeFetchBlocked.add(cacheKey);
                    return null;
                }
                themeFetchBlocked.delete(cacheKey);
                raw = buf;
                themeRawBuffers.set(cacheKey, raw);
            }
            const ctx = getAudioContext();
            if (!ctx) return null;
            const decoded = await ctx.decodeAudioData(raw.slice(0));
            if (themeDecodedBuffers.size >= MAX_THEME_AUDIO) {
                const oldest = themeDecodedBuffers.keys().next().value;
                if (oldest) themeDecodedBuffers.delete(oldest);
            }
            themeDecodedBuffers.set(cacheKey, decoded);
            return decoded;
        } catch {
            return null;
        } finally {
            themePendingLoads.delete(cacheKey);
        }
    })();

    themePendingLoads.set(cacheKey, promise);
    return promise;
}

function playThemeHtmlFallback(resolved, { gain, playbackRate = 1.0 } = {}) {
    if (typeof window === "undefined" || typeof window.Audio !== "function") {
        return { played: false, stop: () => {} };
    }
    const url = resolveAssetPath(resolved.meta.path);
    if (!url) return { played: false, stop: () => {} };
    try {
        const audio = new window.Audio(url);
        audio.preload = "auto";
        const baseVol = Number.isFinite(Number(gain))
            ? Math.max(0, Math.min(1, Number(gain)))
            : (resolved.meta.defaultGain ?? 0.58);
        audio.volume = Math.max(0, Math.min(1, baseVol * getSfxVolume()));
        audio.playbackRate = Math.max(0.5, Math.min(2.0, Number(playbackRate) || 1.0));
        let stopped = false;
        const stop = () => {
            if (stopped) return;
            stopped = true;
            activeThemeStops.delete(stop);
            try { audio.pause(); audio.currentTime = 0; } catch { /* ignore */ }
        };
        audio.addEventListener("ended", () => { stopped = true; activeThemeStops.delete(stop); }, { once: true });
        audio.addEventListener("error", () => { stopped = true; activeThemeStops.delete(stop); }, { once: true });
        activeThemeStops.add(stop);
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(stop);
        return { played: true, stop };
    } catch {
        return { played: false, stop: () => {} };
    }
}

export function hasThemeSfx(themeId = null, cueName = "tap") {
    return Boolean(resolveThemeCueMeta(themeId, cueName));
}

export function stopAllThemeSfx() {
    activeThemeStops.forEach((stop) => {
        try { stop(); } catch { /* ignore */ }
    });
    activeThemeStops.clear();
}

export function preloadThemeSfx(themeId = null) {
    if (!isThemeAudioBufferCapable()) return Promise.resolve(0);
    const resolvedTheme = themeId || getActiveDocumentThemeId();
    const cues = ["tap", "diamond", "victory"].map((cue) => resolveThemeCueMeta(resolvedTheme, cue)).filter(Boolean);
    if (cues.length === 0) return Promise.resolve(0);
    return Promise.all(cues.map((c) => decodeThemeCue(c))).then((res) => res.filter(Boolean).length);
}

export function playThemeSfx(
    cueName,
    { themeId = null, gain, playbackRate = 1.0, muted = undefined, forceUnmuted = false } = {}
) {
    const noop = { played: false, stop: () => {} };
    if (!isThemeAudioBufferCapable()) return noop;

    const isMuted = typeof muted === "boolean" ? muted : (!forceUnmuted && isCelebrationMuted());
    if (isMuted) return noop;

    const resolved = resolveThemeCueMeta(themeId, cueName);
    if (!resolved) return noop;

    const decoded = themeDecodedBuffers.get(resolved.cacheKey);
    if (!decoded) {
        if (themeFetchBlocked.has(resolved.cacheKey)) {
            return playThemeHtmlFallback(resolved, { gain, playbackRate });
        }
        decodeThemeCue(resolved).catch(() => {});
        return noop;
    }

    const ctx = getAudioContext();
    if (!ctx) return noop;

    let source = null;
    let gainNode = null;
    let stopped = false;

    const stop = () => {
        if (stopped) return;
        stopped = true;
        activeThemeStops.delete(stop);
        try {
            if (gainNode && ctx.state === "running") {
                const now = ctx.currentTime;
                gainNode.gain.cancelScheduledValues(now);
                gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
                gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
            }
            source?.stop?.(ctx.currentTime + 0.025);
        } catch {
            try { source?.stop?.(); } catch { /* ignore */ }
        }
        try { source?.disconnect(); } catch { /* ignore */ }
        try { gainNode?.disconnect(); } catch { /* ignore */ }
    };

    const startBuffer = () => {
        if (stopped || ctx.state !== "running") return;
        try {
            source = ctx.createBufferSource();
            gainNode = ctx.createGain();
            source.buffer = decoded;
            source.playbackRate.value = Math.max(0.5, Math.min(2.0, Number(playbackRate) || 1.0));
            const baseGain = Number.isFinite(Number(gain))
                ? Math.max(0, Math.min(1, Number(gain)))
                : (resolved.meta.defaultGain ?? 0.58);
            const targetGain = Math.max(0, Math.min(1, baseGain * getSfxVolume()));
            gainNode.gain.setValueAtTime(targetGain, ctx.currentTime);
            source.connect(gainNode);
            gainNode.connect(ctx.destination);
            source.onended = () => {
                stopped = true;
                activeThemeStops.delete(stop);
                try { source?.disconnect(); } catch { /* ignore */ }
                try { gainNode?.disconnect(); } catch { /* ignore */ }
            };
            activeThemeStops.add(stop);
            source.start(ctx.currentTime);
        } catch {
            stop();
        }
    };

    if (ctx.state === "running") {
        startBuffer();
        return { played: true, stop };
    }
    if (ctx.state === "suspended") {
        Promise.resolve(ctx.resume()).then(startBuffer).catch(stop);
        return { played: true, stop };
    }
    return noop;
}

export async function playThemePreviewSample(themeId, { cueName = "victory" } = {}) {
    stopAllThemeSfx();
    const resolved = resolveThemeCueMeta(themeId, cueName) || resolveThemeCueMeta(themeId, "diamond");
    if (!resolved) {
        const res = playStudioSfx("victory_standard", { allowDisabled: false });
        return { played: res.played, durationMs: 1400, stop: res.stop };
    }
    const immediate = playThemeSfx(resolved.cueName, { themeId: resolved.themeId });
    if (immediate.played) {
        return { played: true, durationMs: Math.round((resolved.meta.durationSeconds || 2) * 1000), stop: immediate.stop };
    }
    await decodeThemeCue(resolved);
    const decodedPlay = playThemeSfx(resolved.cueName, { themeId: resolved.themeId });
    if (decodedPlay.played) {
        return { played: true, durationMs: Math.round((resolved.meta.durationSeconds || 2) * 1000), stop: decodedPlay.stop };
    }
    const htmlPlay = playThemeHtmlFallback(resolved);
    return { played: htmlPlay.played, durationMs: Math.round((resolved.meta.durationSeconds || 2) * 1000), stop: htmlPlay.stop };
}

/**
 * Resolves the relative path into an absolute URL respecting Vite's BASE_URL.
 */
function resolveAssetPath(relPath) {
    if (!relPath) return null;
    const base = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";
    const cleanBase = base.endsWith("/") ? base : `${base}/`;
    const cleanRel = relPath.startsWith("/") ? relPath.slice(1) : relPath;
    return `${cleanBase}${cleanRel}`;
}

const HVPT_VOICES = Array.isArray(audioVoicesConfig?.voices) ? audioVoicesConfig.voices : [];
const DEFAULT_VOICE_KEY = audioVoicesConfig?.defaultVoice || HVPT_VOICES[0]?.key || "jenny";
const voiceRotationIndexByDrug = new Map();
let globalHvptRotationCursor = 0;
let sessionPinnedVoiceKey = null;

export function getHvptVoices() {
    return HVPT_VOICES;
}

/**
 * Sets (or clears with `null`) the active stage's blocked speaker voice.
 * Regular curriculum stages pin 1 consistent Standard American voice across
 * the whole stage (Blocked-by-Stage acquisition), while Unit Mastery and
 * Practice Hub clear it (`null`) for full 4-voice HVPT transfer rotation.
 *
 * @param {string|null} voiceKey
 */
export function setSessionVoice(voiceKey) {
    if (!voiceKey) {
        sessionPinnedVoiceKey = null;
        return;
    }
    const valid = HVPT_VOICES.some((v) => v.key === voiceKey);
    sessionPinnedVoiceKey = valid ? voiceKey : null;
}

export function getSessionVoice() {
    return sessionPinnedVoiceKey;
}

/**
 * Resolves the deterministic blocked voice for a regular curriculum stage
 * (balanced 5 stages per speaker across all 20 regular stages), or `null`
 * for Unit Mastery, Practice Hub, Trial, and Custom Class Zones so they use
 * full multi-talker HVPT rotation.
 *
 * @param {Object|null} lesson
 * @returns {string|null}
 */
export function resolveStageVoiceKey(lesson) {
    if (!lesson || HVPT_VOICES.length === 0) return null;
    if (
        lesson.isPractice ||
        lesson.isTrial ||
        lesson.isMasteryLevel ||
        lesson.isMastery ||
        lesson.isClassZone ||
        String(lesson.id || "").toLowerCase().includes("mastery")
    ) {
        return null;
    }
    const match = String(lesson.id || "").match(/(\d+)/);
    const num = match ? parseInt(match[1], 10) : 1;
    // Skip every 6th level (mastery levels 6, 12, 18, 24) so all 20 regular stages
    // distribute evenly (5 each) across all 4 Standard American voices.
    const regularIndex = Math.max(0, num - Math.floor((num - 1) / 6) - 1);
    return HVPT_VOICES[regularIndex % HVPT_VOICES.length]?.key || DEFAULT_VOICE_KEY;
}

function swapVoiceFolder(relPath, voiceKey) {
    if (!relPath || !voiceKey || HVPT_VOICES.length === 0) return relPath;
    const match = relPath.match(/^(\/?audio\/lasa\/)([^/]+)\/(.+\.mp3)$/i);
    if (!match) return relPath;
    return `${match[1]}${voiceKey}/${match[3]}`;
}

function resolveRawMappingPath(identifier) {
    if (!identifier) return null;

    let key = "";
    if (typeof identifier === "string") {
        key = identifier.trim();
    } else if (typeof identifier === "object") {
        key = identifier.id || identifier.genericName || identifier.tallManName || identifier.drugName || identifier.name || "";
        key = String(key).trim();
    }
    if (!key) return null;

    // 1. Direct key match (canonical ID or exact casing)
    if (audioMapping[key]) return audioMapping[key];

    // 2. Lowercase match
    const lowerKey = key.toLowerCase();
    if (audioMapping[lowerKey]) return audioMapping[lowerKey];

    // 3. Normalized alphanumeric match
    const normKey = lowerKey.replace(/[^a-z0-9_-]/g, "");
    if (audioMapping[normKey]) return audioMapping[normKey];

    // 4. Case-insensitive key scan
    const mappingKeys = Object.keys(audioMapping);
    const matchedKey = mappingKeys.find((k) => k.toLowerCase() === lowerKey);
    if (matchedKey && audioMapping[matchedKey]) return audioMapping[matchedKey];

    return null;
}

/**
 * Resolves a medication identifier (canonical ID, generic name, or Tall Man form)
 * to its pre-generated static audio URL.
 *
 * @param {string|Object} identifier - Medication key (e.g., "lasa_001_a", "bupropion", "buPROPion")
 * @param {Object} [options]
 * @param {string} [options.voiceId] - Optional voice key ("bella", "eric", "matilda", "brian")
 * @returns {string|null} Resolved audio asset URL or null
 */
export function getMedicationAudioUrl(identifier, { voiceId = null } = {}) {
    const rawRelPath = resolveRawMappingPath(identifier);
    if (!rawRelPath) return null;
    const adjusted = voiceId ? swapVoiceFolder(rawRelPath, voiceId) : rawRelPath;
    return resolveAssetPath(adjusted);
}

/**
 * Returns all available HVPT voice audio variants for a medication.
 * @param {string|Object} identifier
 * @returns {Array<{ voice: Object, url: string }>}
 */
export function getMedicationAudioVariants(identifier) {
    const rawRelPath = resolveRawMappingPath(identifier);
    if (!rawRelPath) return [];
    if (HVPT_VOICES.length === 0) {
        return [{ voice: { key: DEFAULT_VOICE_KEY, label: DEFAULT_VOICE_KEY }, url: resolveAssetPath(rawRelPath) }];
    }
    return HVPT_VOICES.map((voice) => ({
        voice,
        url: resolveAssetPath(swapVoiceFolder(rawRelPath, voice.key))
    }));
}

function selectHvptVoice(rawRelPath, { voiceId = null, voiceMode = "hvpt" } = {}) {
    if (HVPT_VOICES.length === 0) {
        return { key: DEFAULT_VOICE_KEY, label: DEFAULT_VOICE_KEY };
    }
    if (voiceId) {
        const found = HVPT_VOICES.find((v) => v.key === voiceId);
        if (found) return found;
    }
    if (sessionPinnedVoiceKey) {
        const pinned = HVPT_VOICES.find((v) => v.key === sessionPinnedVoiceKey);
        if (pinned) return pinned;
    }
    if (voiceMode === "default") {
        return HVPT_VOICES.find((v) => v.key === DEFAULT_VOICE_KEY) || HVPT_VOICES[0];
    }
    // Rotate across speakers per drug so learners experience High-Variability Phonetic Training (HVPT)
    const cacheKey = String(rawRelPath || "").toLowerCase();
    const prevIdx = voiceRotationIndexByDrug.get(cacheKey);
    let nextIdx;
    if (typeof prevIdx === "number") {
        nextIdx = (prevIdx + 1) % HVPT_VOICES.length;
    } else {
        nextIdx = globalHvptRotationCursor % HVPT_VOICES.length;
        globalHvptRotationCursor = (globalHvptRotationCursor + 1) % HVPT_VOICES.length;
    }
    voiceRotationIndexByDrug.set(cacheKey, nextIdx);
    return HVPT_VOICES[nextIdx];
}

/**
 * Checks if a pre-generated static audio asset exists for the given medication identifier.
 * @param {string|Object} identifier
 * @returns {boolean}
 */
export function hasMedicationAudio(identifier) {
    return Boolean(getMedicationAudioUrl(identifier));
}

const MAX_PRELOADED_AUDIO = 64;
const preloadedAudioCache = new Map();

/**
 * Collects all unique static medication audio URLs referenced by an active lesson
 * and its optional NewTermBriefing cards so they can be preloaded before Question 1.
 *
 * @param {Object|null} lesson
 * @param {Array<Object>} [briefingCards=[]]
 * @returns {string[]}
 */
export function collectStageAudioUrls(lesson, briefingCards = []) {
    const urls = new Set();
    const stageVoiceKey = resolveStageVoiceKey(lesson);
    const addCandidate = (candidate) => {
        if (!candidate) return;
        const url = getMedicationAudioUrl(candidate, { voiceId: stageVoiceKey });
        if (url) urls.add(url);
    };

    const questions = Array.isArray(lesson?.questions) ? lesson.questions : [];
    for (const q of questions) {
        if (!q || typeof q !== "object") continue;
        addCandidate(q.audioPlaybackKey);
        addCandidate(q.canonicalDrugId);
        addCandidate(q.drugToPronounce);
        addCandidate(q.spokenDrug);
        addCandidate(q.relatedDrug);
        addCandidate(q.standardName);
        addCandidate(q.tallManName);
        addCandidate(q.correctAnswer);

        if (typeof q.id === "string") {
            const match = q.id.match(/(lasa_\d+)_([AB])/i);
            if (match) {
                addCandidate(`${match[1].toLowerCase()}_${match[2].toLowerCase()}`);
            }
        }
        if (typeof q.lasaId === "string" && q.lasaId.trim()) {
            const pairKey = q.lasaId.trim().toLowerCase();
            addCandidate(`${pairKey}_a`);
            addCandidate(`${pairKey}_b`);
        }
        if (Array.isArray(q.choices)) {
            for (const choice of q.choices) {
                if (typeof choice === "string") addCandidate(choice);
            }
        }
        if (Array.isArray(q.pairs)) {
            for (const pair of q.pairs) {
                if (pair && typeof pair === "object") {
                    addCandidate(pair.left);
                    addCandidate(pair.right);
                }
            }
        }
    }

    if (Array.isArray(briefingCards)) {
        for (const card of briefingCards) {
            if (!card || typeof card !== "object") continue;
            addCandidate(card.drugA?.canonicalAudioId);
            addCandidate(card.drugA?.tallManName);
            addCandidate(card.drugB?.canonicalAudioId);
            addCandidate(card.drugB?.tallManName);
        }
    }

    return Array.from(urls);
}

/**
 * Preloads a list of unique audio URLs using HTML5 Audio (`preload = "auto"`),
 * reporting incremental progress, enforcing a smooth minimum display duration,
 * and guaranteeing completion within `timeoutMs` on slow mobile connections.
 *
 * @param {string[]} urls
 * @param {Object} [options]
 * @param {Function} [options.onProgress]
 * @param {number} [options.minDurationMs=550]
 * @param {number} [options.timeoutMs=4500]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ loaded: number, total: number, timedOut: boolean, cancelled: boolean }>}
 */
export function preloadStageAudio(
    urls = [],
    { onProgress, minDurationMs = 550, timeoutMs = 4500, signal } = {}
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

    if (typeof window === "undefined" || typeof window.Audio !== "function") {
        emit(total, 100);
        return Promise.resolve({ loaded: total, total, timedOut: false, cancelled: false });
    }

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

        // Hard fallback timeout so slow mobile connections never get stuck
        hardTimeoutId = setTimeout(() => {
            complete({ timedOut: true, cancelled: false });
        }, Math.max(timeoutMs, minDurationMs));

        if (total === 0) {
            emit(0, 35);
            smoothRampId = setTimeout(() => emit(0, 82), Math.round(minDurationMs * 0.45));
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

        emit(0, 8);

        for (const url of uniqueUrls) {
            const cached = preloadedAudioCache.get(url);
            if (cached && cached.readyState >= 2) {
                markOneSettled();
                continue;
            }

            try {
                const audio = new window.Audio();
                audio.preload = "auto";

                let done = false;
                const onDone = (ok) => {
                    if (done) return;
                    done = true;
                    audio.removeEventListener("canplaythrough", onReady);
                    audio.removeEventListener("loadeddata", onReady);
                    audio.removeEventListener("error", onErr);
                    if (ok) {
                        if (preloadedAudioCache.size >= MAX_PRELOADED_AUDIO) {
                            const oldestKey = preloadedAudioCache.keys().next().value;
                            if (oldestKey) preloadedAudioCache.delete(oldestKey);
                        }
                        preloadedAudioCache.set(url, audio);
                    }
                    markOneSettled();
                };
                const onReady = () => onDone(true);
                const onErr = () => onDone(false);

                audio.addEventListener("canplaythrough", onReady, { once: true });
                audio.addEventListener("loadeddata", onReady, { once: true });
                audio.addEventListener("error", onErr, { once: true });

                cleanups.push(() => {
                    audio.removeEventListener("canplaythrough", onReady);
                    audio.removeEventListener("loadeddata", onReady);
                    audio.removeEventListener("error", onErr);
                });

                audio.src = url;
                audio.load();
            } catch {
                markOneSettled();
            }
        }
    });
}

/**
 * Halts any active medication static audio playback.
 * When `onlyInstance` is provided, only stops playback if that exact HTMLAudioElement
 * is still the active instance (preventing an unmounting button from killing another clip).
 *
 * @param {HTMLAudioElement|null} [onlyInstance=null]
 */
export function stopMedicationAudio(onlyInstance = null) {
    if (!activeAudioInstance) return;
    if (onlyInstance && activeAudioInstance !== onlyInstance) return;
    duckLegendaryBgm(false);

    const cancel = activeAudioCancel;
    const instance = activeAudioInstance;
    activeAudioCancel = null;
    activeAudioInstance = null;

    if (typeof cancel === "function") {
        try {
            cancel();
        } catch {
            // Ignore cleanup error
        }
        return;
    }

    try {
        instance.pause();
        instance.currentTime = 0;
    } catch {
        // Ignore audio pause error
    }
}

/**
 * Plays the pre-generated static HVPT neural audio for a medication.
 * Automatically rotates across available HVPT voices unless `voiceId` is pinned
 * or `voiceMode: "default"` is specified.
 *
 * @param {string|Object} identifier - Medication identifier or name
 * @param {Object} [options]
 * @param {number} [options.rate=1.0] - Playback rate (0.75x for slow, 1.0x for normal)
 * @param {string|null} [options.voiceId=null] - Optional explicit voice key ("matilda", "roger", "alice", "charlie")
 * @param {"hvpt"|"default"} [options.voiceMode="hvpt"] - Multi-voice HVPT rotation vs primary voice only
 * @param {Function} [options.onStart] - Callback when playback begins (receives voice metadata)
 * @param {Function} [options.onEnd] - Callback when playback ends
 * @param {Function} [options.onError] - Callback on playback failure
 * @returns {HTMLAudioElement|SpeechSynthesisUtterance|null}
 */
export function playMedicationAudio(
    identifier,
    { rate = 1.0, fallback = true, voiceId = null, voiceMode = "hvpt", onStart, onEnd, onError } = {}
) {
    if (!identifier) return null;

    // Ensure all prior audio is silenced cleanly
    stopSpeech();

    const rawRelPath = resolveRawMappingPath(identifier);
    const selectedVoice = rawRelPath ? selectHvptVoice(rawRelPath, { voiceId, voiceMode }) : null;
    const audioUrl = rawRelPath
        ? resolveAssetPath(swapVoiceFolder(rawRelPath, selectedVoice?.key))
        : null;

    if (!audioUrl) {
        // Fallback: Web Speech API only if fallback is enabled
        if (fallback && typeof identifier === "string" && isSpeechSupported()) {
            return speakDrugName(identifier, { rate, onStart, onEnd, onError });
        }
        const error = new Error(`No archived static audio found for medication identifier: ${typeof identifier === "object" ? JSON.stringify(identifier) : identifier}`);
        console.warn("[audioService]", error.message);
        if (typeof onError === "function") {
            onError(error);
        }
        return null;
    }

    if (typeof window === "undefined") return null;

    try {
        const audio = new Audio(audioUrl);
        audio.preload = "auto";
        audio.playbackRate = rate;
        let settled = false;

        const detachListeners = () => {
            audio.removeEventListener("play", handlePlay);
            audio.removeEventListener("ended", handleEnded);
            audio.removeEventListener("error", handleError);
        };

        const finishCleanly = () => {
            if (settled) return;
            settled = true;
            duckLegendaryBgm(false);
            detachListeners();
            if (activeAudioInstance === audio) {
                activeAudioInstance = null;
                activeAudioCancel = null;
            }
            if (typeof onEnd === "function") onEnd(selectedVoice);
        };

        const handlePlay = () => {
            if (settled) return;
            duckLegendaryBgm(true);
            if (typeof onStart === "function") onStart(selectedVoice);
        };

        const handleEnded = () => {
            finishCleanly();
        };

        const handleError = (e) => {
            if (settled) return;
            settled = true;
            duckLegendaryBgm(false);
            detachListeners();
            if (activeAudioInstance === audio) {
                activeAudioInstance = null;
                activeAudioCancel = null;
            }
            if (typeof onError === "function") onError(e);
        };

        audio.addEventListener("play", handlePlay);
        audio.addEventListener("ended", handleEnded);
        audio.addEventListener("error", handleError);

        activeAudioInstance = audio;
        activeAudioCancel = () => {
            detachListeners();
            try {
                audio.pause();
                audio.currentTime = 0;
            } catch {
                // Ignore audio pause error
            }
            if (!settled) {
                settled = true;
                if (typeof onEnd === "function") onEnd(selectedVoice);
            }
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch((err) => {
                // Ignore AbortError caused by intentional stop/replacement
                if (settled || err?.name === "AbortError") {
                    finishCleanly();
                    return;
                }
                handleError(err);
            });
        }

        return audio;
    } catch (err) {
        if (typeof onError === "function") onError(err);
        return null;
    }
}

/**
 * Checks whether Web Speech API (speechSynthesis) is supported in the current environment.
 * @returns {boolean}
 */
export function isSpeechSupported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Halts any active speech synthesis and static medication audio playback.
 */
export function stopSpeech() {
    stopMedicationAudio();
    if (isSpeechSupported()) {
        try {
            window.speechSynthesis.cancel();
        } catch {
            // Ignore speech synthesis cancellation errors
        }
    }
}

/**
 * Speaks a medication name aloud using the browser Web Speech API.
 * Retained for backward compatibility and test benchmarking.
 *
 * @param {string} text - Medication name to speak
 * @param {Object} [options]
 * @param {number} [options.rate=0.85] - Speech rate
 * @param {number} [options.pitch=1.0] - Speech pitch
 * @param {Function} [options.onStart] - Callback when speech begins
 * @param {Function} [options.onEnd] - Callback when speech completes
 * @param {Function} [options.onError] - Callback on error
 * @returns {SpeechSynthesisUtterance|null}
 */
export function speakDrugName(text, { rate = 0.85, pitch = 1.0, onStart, onEnd, onError } = {}) {
    if (!isSpeechSupported() || !text) return null;

    try {
        stopSpeech();

        const cleanText = String(text).trim();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = rate;
        utterance.pitch = pitch;
        utterance.lang = "en-US";

        const voices = typeof window.speechSynthesis.getVoices === "function"
            ? window.speechSynthesis.getVoices()
            : [];

        if (voices.length > 0) {
            const englishVoice = voices.find((v) => v.lang && v.lang.startsWith("en") && !v.name.toLowerCase().includes("whisper")) ||
                                 voices.find((v) => v.lang && v.lang.startsWith("en")) ||
                                 voices[0];
            if (englishVoice) {
                utterance.voice = englishVoice;
            }
        }

        utterance.onstart = (event) => {
            duckLegendaryBgm(true);
            if (typeof onStart === "function") onStart(event);
        };
        utterance.onend = (event) => {
            duckLegendaryBgm(false);
            if (typeof onEnd === "function") onEnd(event);
        };
        utterance.onerror = (event) => {
            duckLegendaryBgm(false);
            if (typeof onError === "function") onError(event);
        };

        window.speechSynthesis.speak(utterance);
        return utterance;
    } catch (err) {
        if (typeof onError === "function") onError(err);
        return null;
    }
}
