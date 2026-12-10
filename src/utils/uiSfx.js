import { isCelebrationMuted, setCelebrationMuted, getSfxVolume } from "./celebrationEffects.js";
import { playStudioSfx } from "../services/sfxBankService.js";
import { playThemeSfx } from "../services/audioService.js";
export const isSfxMuted = () => isCelebrationMuted();
export const setSfxMuted = (muted) => setCelebrationMuted(muted);
export const toggleSfxMuted = () => { const muted = !isSfxMuted(); setSfxMuted(muted); return muted; };
let context, owner, lastTypeTick = -Infinity;
const active = new Set();
function stopActive() { active.forEach((stop) => stop()); }
function onMute(event) { if (event.detail?.muted) stopActive(); }
function cue(notes, { forceUnmuted = false } = {}) {
    if ((!forceUnmuted && isSfxMuted()) || typeof window === "undefined") return;
    const requestedAt = Date.now();
    try {
        if (owner !== window) { owner?.removeEventListener?.("duoclongo:sfx-mute-changed", onMute); stopActive(); context = null; owner = window; owner.addEventListener?.("duoclongo:sfx-mute-changed", onMute); }
        if (!context || context.state === "closed") { const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return; context = new Audio(); }
        const ctx = context;
        const schedule = () => {
            if (ctx.state !== "running" || Date.now() - requestedAt > 150 || (!forceUnmuted && isSfxMuted())) return;
            const sfxScale = getSfxVolume();
            if (sfxScale <= 0) return;
            notes.forEach(([from, to, duration, gain, delay = 0, type = "sine"]) => {
                let osc, volume;
                const cleanup = () => { try { osc?.disconnect(); } catch { /* Already released. */ } try { volume?.disconnect(); } catch { /* Already released. */ } active.delete(stop); };
                const stop = () => { try { osc?.stop(); } catch { /* Already ended. */ } cleanup(); };
                try {
                    osc = ctx.createOscillator(); volume = ctx.createGain(); active.add(stop);
                    const start = ctx.currentTime + delay;
                    const scaledGain = Math.max(0.0001, gain * sfxScale);
                    osc.type = type; osc.frequency.setValueAtTime(from, start); osc.frequency.exponentialRampToValueAtTime(to, start + duration);
                    volume.gain.setValueAtTime(.0001, start); volume.gain.exponentialRampToValueAtTime(scaledGain, start + .006); volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
                    osc.connect(volume); volume.connect(ctx.destination); osc.onended = cleanup; osc.start(start); osc.stop(start + duration + .01);
                } catch { stop(); }
            });
        };
        if (ctx.state === "running") schedule();
        else if (ctx.state === "suspended") Promise.resolve(ctx.resume()).then(schedule).catch(() => {});
    } catch { /* Autoplay, unavailable and interrupted audio must never break a UI action. */ }
}
export const playNavTapSound = (options) => {
    if (playThemeSfx("tap", options).played) return;
    if (playStudioSfx("nav_tap", options).played) return;
    cue([[780, 980, .045, .045]], options);
};
export const playNodePopSound = (options) => {
    if (playStudioSfx("nav_tap", { ...options, playbackRate: 1.12, gain: 0.36 }).played) return;
    cue([[420, 660, .085, .07]], options);
};
export const playLockThudSound = (options) => {
    if (playStudioSfx("incorrect", { ...options, gain: 0.42 }).played) return;
    cue([[155, 105, .12, .065, 0, "triangle"], [95, 95, .06, .025, .065]], options);
};
export const playQuestClaimSound = (options) => {
    if (playStudioSfx("quest_claim", options).played) return;
    cue([523.25, 659.25, 783.99, 1046.5].map((n,i) => [n,n,.16,.08,i*.08]), options);
};
export const playPurchaseSound = (options) => {
    if (playStudioSfx("purchase", options).played) return;
    cue([[987.77,987.77,.16,.075], [1318.51,1318.51,.17,.06,.11], [2637.02,2637.02,.15,.015,.11]], options);
};
export const playEquipWhooshSound = (options) => {
    if (playStudioSfx("equip_whoosh", options).played) return;
    cue([[260,720,.15,.06,0,"triangle"], [1046.5,1046.5,.1,.03,.11]], options);
};
export function playDialogueBlipSound({ side = "left", kind = "type", ...options } = {}) {
    if (kind === "type") { if (Date.now() - lastTypeTick < 55) return; lastTypeTick = Date.now(); }
    const frequency = kind === "advance" ? 620 : side === "right" ? 460 : 540;
    cue([[frequency,frequency,kind === "advance" ? .04 : .026,kind === "advance" ? .04 : .02]], options);
}
export const playHotspotChimeSound = (options) => cue([[659.25,659.25,.11,.055], [987.77,987.77,.1,.04,.06]], options);

// Matching owns its internal feedback; no grading or heart side effects.
export const playMatchSelectSound = (options) => {
    if (playStudioSfx("nav_tap", { ...options, playbackRate: 1.08, gain: 0.28 }).played) return;
    cue([[660, 880, .05, .035]], options);
};
export function getMatchChimeNotes(matchedCount = 1, totalPairs = 4) {
    const total = Number.isFinite(Number(totalPairs)) ? Math.max(1, Number(totalPairs)) : 4;
    const count = Number.isFinite(Number(matchedCount)) ? Math.min(total, Math.max(1, Number(matchedCount))) : 1;
    const pitch = 2 ** ((total > 1 ? (count - 1) / (total - 1) * 3 : 0) / 12);
    return [523.25 * pitch, 659.25 * pitch];
}
export function playMatchSuccessSound({ matchedCount = 1, totalPairs = 4, ...options } = {}) {
    const total = Number.isFinite(Number(totalPairs)) ? Math.max(1, Number(totalPairs)) : 4;
    const count = Number.isFinite(Number(matchedCount)) ? Math.min(total, Math.max(1, Number(matchedCount))) : 1;
    const pitch = 2 ** ((total > 1 ? (count - 1) / (total - 1) * 3 : 0) / 12);
    if (playStudioSfx("match_success", { ...options, playbackRate: pitch }).played) return;
    cue(getMatchChimeNotes(matchedCount, totalPairs).map((n, index) => [n, n, .13, .045, index * .07]), options);
}
export const playMatchMismatchSound = (options) => {
    if (playStudioSfx("incorrect", { ...options, gain: 0.44 }).played) return;
    cue([[135, 85, .065, .04, 0, "triangle"], [115, 75, .075, .035, .09, "triangle"]], options);
};
export const playHeartLossSound = (options) => {
    if (playStudioSfx("heart_loss", options).played) return;
    cue([[310, 190, .13, .03, 0, "triangle"]], options);
};

// Final board resolution replaces (rather than layers over) the intermediate pair chime.
export const playMatchCompleteFlourish = (options) => {
    if (playStudioSfx("match_complete", options).played) return;
    cue([523.25, 659.25, 783.99, 1046.5].map((n, index) => [n, n, .13, .065, index * .07]), options);
};

export const playStreakIgniteSound = (options) => {
    const studio = playStudioSfx("streak_ignite", options);
    if (studio.played) return studio.stop;
    cue(
        [
            [240, 520, 0.18, 0.055, 0, "triangle"],
            [523.25, 523.25, 0.14, 0.075, 0.1, "sine"],
            [659.25, 659.25, 0.15, 0.075, 0.19, "sine"],
            [783.99, 783.99, 0.17, 0.08, 0.28, "sine"],
            [1046.5, 1046.5, 0.24, 0.085, 0.37, "sine"]
        ],
        options
    );
    return () => {};
};

export const playStreakFreezeSound = (options) => {
    const studio = playStudioSfx("streak_freeze", options);
    if (studio.played) return studio.stop;
    cue(
        [
            [1174.66, 1567.98, 0.16, 0.05, 0, "sine"],
            [1567.98, 1760.0, 0.2, 0.045, 0.1, "triangle"],
            [2093.0, 1567.98, 0.26, 0.035, 0.22, "sine"]
        ],
        options
    );
    return () => {};
};

export const playStreakBrokenSound = (options) => {
    const studio = playStudioSfx("streak_broken", options);
    if (studio.played) return studio.stop;
    cue(
        [
            [330, 220, 0.2, 0.05, 0, "triangle"],
            [220, 146.83, 0.26, 0.045, 0.16, "sine"]
        ],
        options
    );
    return () => {};
};

const STREAK_COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/**
 * Plays a pitch-escalating Web Audio sparkle chime proportional to the current combo streak.
 *
 * @param {number} [streakCount=1]
 * @param {Object} [options]
 */
export function playStreakComboChime(streakCount = 1, options = {}) {
    const idx = Math.min(STREAK_COMBO_NOTES.length - 1, Math.max(0, Math.trunc(Number(streakCount) || 1) - 1));
    const base = STREAK_COMBO_NOTES[idx];
    cue(
        [
            [base, base, 0.09, 0.048, 0, "sine"],
            [base * 1.25, base * 1.25, 0.11, 0.038, 0.055, "triangle"]
        ],
        options
    );
}
