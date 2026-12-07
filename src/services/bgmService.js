import { isLegendaryBgmTheme, normalizeThemeId } from "../config/themeMediaConfig.js";

const BGM_MUTE_KEY = "lasa_bgm_muted";
const BGM_VOLUME_KEY = "lasa_bgm_volume";
const DEFAULT_BGM_VOLUME = 0.75;

let fallbackBgmMuted = false;
let fallbackBgmVolume = DEFAULT_BGM_VOLUME;

function clampUnitVolume(v, fallback = DEFAULT_BGM_VOLUME) {
    const num = Number(v);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(1, num));
}

export function isBgmMuted() {
    try {
        if (typeof localStorage !== "undefined") {
            const raw = localStorage.getItem(BGM_MUTE_KEY);
            if (raw !== null) return raw === "true";
        }
    } catch { /* ignore */ }
    return fallbackBgmMuted;
}

export function getBgmVolume() {
    try {
        if (typeof localStorage !== "undefined") {
            const raw = localStorage.getItem(BGM_VOLUME_KEY);
            if (raw !== null) return clampUnitVolume(raw, DEFAULT_BGM_VOLUME);
        }
    } catch { /* ignore */ }
    return fallbackBgmVolume;
}

function dispatchAudioMixerChange() {
    try {
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("duoclongo:audio-mixer-changed", {
                detail: { bgmMuted: isBgmMuted(), bgmVolume: getBgmVolume() }
            }));
        }
    } catch { /* ignore */ }
}

export function setBgmMuted(muted) {
    const next = Boolean(muted);
    fallbackBgmMuted = next;
    try {
        if (typeof localStorage !== "undefined") localStorage.setItem(BGM_MUTE_KEY, String(next));
    } catch { /* ignore */ }
    if (next) {
        teardownPad();
    } else if (desiredThemeId) {
        startPad(desiredThemeId);
    }
    dispatchAudioMixerChange();
}

export function setBgmVolume(volume) {
    const next = clampUnitVolume(volume, DEFAULT_BGM_VOLUME);
    fallbackBgmVolume = next;
    try {
        if (typeof localStorage !== "undefined") localStorage.setItem(BGM_VOLUME_KEY, String(next));
    } catch { /* ignore */ }
    if (masterGain && bgmCtx && bgmCtx.state === "running") {
        try {
            const now = bgmCtx.currentTime;
            const target = Math.max(0.0001, BASE_PAD_GAIN * next * (isDucked ? DUCK_MULTIPLIER : 1));
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setTargetAtTime(target, now, 0.05);
        } catch { /* ignore */ }
    }
    dispatchAudioMixerChange();
}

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

const BASE_PAD_GAIN = 0.036;
const DUCK_MULTIPLIER = 0.25;

function readMuted() {
    return isBgmMuted();
}

function canUseWebAudio() {
    if (typeof window === "undefined") return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    return Boolean(AudioCtx && AudioCtx.prototype && typeof AudioCtx.prototype.createBiquadFilter === "function");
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
        const vol = getBgmVolume();
        const targetGain = Math.max(0.0001, BASE_PAD_GAIN * vol * (isDucked ? DUCK_MULTIPLIER : 1));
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
    const normalized = normalizeThemeId(themeId);
    if (!active || !isLegendaryBgmTheme(normalized)) {
        desiredThemeId = null;
        teardownPad();
        return;
    }
    desiredThemeId = normalized;
    if (readMuted()) {
        teardownPad();
        return;
    }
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
        const target = Math.max(0.0001, BASE_PAD_GAIN * getBgmVolume() * (isDucked ? DUCK_MULTIPLIER : 1));
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(target, now, 0.08);
    } catch { /* ignore */ }
}
