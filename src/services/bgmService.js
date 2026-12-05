import { isLegendaryBgmTheme, normalizeThemeId } from "../config/themeMediaConfig.js";

const MUTE_KEY = "duoclongo_completion_muted";

const LEGENDARY_CHORDS = {
    cosmic_nebula: [130.81, 196.0, 246.94, 293.66], // Cmaj9 atmospheric pad
    golden_scholar: [146.83, 220.0, 277.18, 329.63] // Dmaj9 warm imperial pad
};

let bgmCtx = null;
let masterGain = null;
let filterNode = null;
let oscillators = [];
let activeThemeId = null;
let desiredThemeId = null;
let isDucked = false;
let gestureArmed = false;
let muteListenerAttached = false;

const BASE_PAD_GAIN = 0.036;
const DUCK_MULTIPLIER = 0.25;

function readMuted() {
    try {
        return typeof localStorage !== "undefined" && localStorage.getItem(MUTE_KEY) === "true";
    } catch {
        return false;
    }
}

function canUseWebAudio() {
    if (typeof window === "undefined") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    return Boolean(AudioCtx && AudioCtx.prototype && typeof AudioCtx.prototype.createBiquadFilter === "function");
}

function ensureMuteListener() {
    if (muteListenerAttached || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    muteListenerAttached = true;
    window.addEventListener("duoclongo:sfx-mute-changed", (event) => {
        if (event?.detail?.muted) {
            teardownPad();
        } else if (desiredThemeId) {
            syncLegendaryBgmForTheme(desiredThemeId, { active: true });
        }
    });
}

function teardownPad() {
    if (masterGain && bgmCtx && bgmCtx.state === "running") {
        try {
            const now = bgmCtx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
        } catch { /* ignore */ }
    }
    const oscSnapshot = oscillators;
    oscillators = [];
    const oldGain = masterGain;
    const oldFilter = filterNode;
    masterGain = null;
    filterNode = null;
    activeThemeId = null;
    setTimeout(() => {
        for (const osc of oscSnapshot) {
            try { osc.stop(); } catch { /* ignore */ }
            try { osc.disconnect(); } catch { /* ignore */ }
        }
        try { oldFilter?.disconnect(); } catch { /* ignore */ }
        try { oldGain?.disconnect(); } catch { /* ignore */ }
    }, 140);
}

function startPad(themeId) {
    if (!canUseWebAudio() || readMuted() || !isLegendaryBgmTheme(themeId)) return;
    if (activeThemeId === themeId && oscillators.length > 0) return;

    teardownPad();

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!bgmCtx || bgmCtx.state === "closed") {
        bgmCtx = new AudioCtx();
    }
    if (bgmCtx.state !== "running") {
        armGestureResume();
        return;
    }

    const notes = LEGENDARY_CHORDS[themeId] || LEGENDARY_CHORDS.cosmic_nebula;
    try {
        filterNode = bgmCtx.createBiquadFilter();
        filterNode.type = "lowpass";
        filterNode.frequency.setValueAtTime(380, bgmCtx.currentTime); // Strict <= 420Hz warm floor
        filterNode.Q.setValueAtTime(0.7, bgmCtx.currentTime);

        masterGain = bgmCtx.createGain();
        const targetGain = isDucked ? BASE_PAD_GAIN * DUCK_MULTIPLIER : BASE_PAD_GAIN;
        masterGain.gain.setValueAtTime(0.0001, bgmCtx.currentTime);
        masterGain.gain.linearRampToValueAtTime(targetGain, bgmCtx.currentTime + 0.9);

        filterNode.connect(masterGain);
        masterGain.connect(bgmCtx.destination);

        oscillators = notes.map((freq, idx) => {
            const osc = bgmCtx.createOscillator();
            osc.type = idx % 2 === 0 ? "sine" : "triangle";
            osc.frequency.setValueAtTime(freq, bgmCtx.currentTime);
            osc.detune.setValueAtTime((idx - 1.5) * 3.5, bgmCtx.currentTime);
            osc.connect(filterNode);
            osc.start();
            return osc;
        });
        activeThemeId = themeId;
    } catch {
        teardownPad();
    }
}

function armGestureResume() {
    if (gestureArmed || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    gestureArmed = true;
    const onGesture = () => {
        window.removeEventListener("pointerdown", onGesture, true);
        window.removeEventListener("keydown", onGesture, true);
        gestureArmed = false;
        if (bgmCtx && bgmCtx.state === "suspended") {
            bgmCtx.resume().then(() => {
                if (desiredThemeId && isLegendaryBgmTheme(desiredThemeId) && !readMuted()) {
                    startPad(desiredThemeId);
                }
            }).catch(() => {});
        } else if (desiredThemeId && isLegendaryBgmTheme(desiredThemeId) && !readMuted()) {
            startPad(desiredThemeId);
        }
    };
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("keydown", onGesture, { capture: true, passive: true });
}

export function syncLegendaryBgmForTheme(themeId, { active = true } = {}) {
    ensureMuteListener();
    const normalized = normalizeThemeId(themeId);
    if (!active || !isLegendaryBgmTheme(normalized) || readMuted()) {
        desiredThemeId = null;
        teardownPad();
        return;
    }
    desiredThemeId = normalized;
    startPad(normalized);
}

export function stopLegendaryBgm() {
    desiredThemeId = null;
    teardownPad();
}

export function duckLegendaryBgm(ducked) {
    isDucked = Boolean(ducked);
    if (!masterGain || !bgmCtx || bgmCtx.state !== "running") return;
    try {
        const now = bgmCtx.currentTime;
        const target = isDucked ? BASE_PAD_GAIN * DUCK_MULTIPLIER : BASE_PAD_GAIN;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(target, now, 0.08);
    } catch { /* ignore */ }
}
