import { playStudioSfx } from "../services/sfxBankService.js";
import { playThemeSfx } from "../services/audioService.js";

const MUTE_KEY = "duoclongo_completion_muted";
const SFX_MUTE_KEY = "lasa_sfx_muted";
const SFX_VOLUME_KEY = "lasa_sfx_volume";
const DEFAULT_SFX_VOLUME = 0.85;
export const STAR_INTERVAL_MS = 180;
export const getStarRevealDelayMs = (index) => 160 + Math.min(3, Math.max(0, Math.trunc(Number(index)) || 0)) * STAR_INTERVAL_MS;
let fallbackMuted = false;
let fallbackSfxVolume = DEFAULT_SFX_VOLUME;

export function resolveThemeConfettiPalette(fallbackColors = []) {
    if (
        typeof window === "undefined" ||
        typeof window.getComputedStyle !== "function" ||
        typeof document === "undefined" ||
        !document.documentElement
    ) {
        return fallbackColors;
    }
    try {
        const styles = window.getComputedStyle(document.documentElement);
        const tokens = [
            "--color-primary",
            "--color-primary-hover",
            "--color-secondary",
            "--color-accent",
            "--ui-platinum",
            "--ui-gold"
        ];
        const colors = Array.from(
            new Set(tokens.map((name) => styles.getPropertyValue(name)?.trim()).filter(Boolean))
        );
        return colors.length >= 2 ? colors : fallbackColors;
    } catch {
        return fallbackColors;
    }
}

export function getCelebrationTier(value) {
    const stars = Number.isFinite(Number(value)) ? Math.min(4, Math.max(0, Math.round(Number(value)))) : 0;
    const tiers = [
        { expression: "warning", notes: [392, 440], particles: 0, colors: [] },
        { expression: "thinking", notes: [440, 523.25], particles: 0, colors: [] },
        { expression: "neutral", notes: [523.25, 783.99], particles: 40, colors: ["#2ecc71", "#fff4da"] },
        { expression: "happy", notes: [523.25, 659.25, 783.99], particles: 100, colors: ["#2ecc71", "#ffd166", "#ffffff"] },
        { expression: "happy", notes: [523.25, 659.25, 783.99, 1046.5], particles: 220, colors: ["#c7f9f2", "#ffd166", "#2ecc71"] }
    ];
    return { stars, ...tiers[stars] };
}

export function isCelebrationMuted() {
    try {
        if (typeof localStorage !== "undefined") {
            const explicit = localStorage.getItem(SFX_MUTE_KEY);
            if (explicit !== null) return explicit === "true";
            return localStorage.getItem(MUTE_KEY) === "true";
        }
        return fallbackMuted;
    } catch {
        return fallbackMuted;
    }
}

export function setCelebrationMuted(muted) {
    const next = Boolean(muted);
    fallbackMuted = next;
    try {
        localStorage.setItem(MUTE_KEY, String(next));
        localStorage.setItem(SFX_MUTE_KEY, String(next));
    } catch { /* In-memory controls still work. */ }
    try {
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("duoclongo:sfx-mute-changed", { detail: { muted: next } }));
            window.dispatchEvent(new CustomEvent("duoclongo:audio-mixer-changed", { detail: { sfxMuted: next, sfxVolume: getSfxVolume() } }));
        }
    } catch { /* SSR/older hosts may lack events. */ }
}

export function getSfxVolume() {
    try {
        if (typeof localStorage !== "undefined") {
            const raw = localStorage.getItem(SFX_VOLUME_KEY);
            if (raw !== null) {
                const parsed = Number(raw);
                if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
            }
        }
    } catch { /* ignore */ }
    return fallbackSfxVolume;
}

export function setSfxVolume(volume) {
    const num = Number(volume);
    const next = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : DEFAULT_SFX_VOLUME;
    fallbackSfxVolume = next;
    try {
        if (typeof localStorage !== "undefined") localStorage.setItem(SFX_VOLUME_KEY, String(next));
    } catch { /* ignore */ }
    try {
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("duoclongo:sfx-volume-changed", { detail: { volume: next } }));
            window.dispatchEvent(new CustomEvent("duoclongo:audio-mixer-changed", { detail: { sfxMuted: isCelebrationMuted(), sfxVolume: next } }));
        }
    } catch { /* ignore */ }
}

// Each playback owns its nodes/context, including suspended autoplay attempts.
export function playVictorySound(stars, { muted = isCelebrationMuted() } = {}) {
    if (muted || typeof window === "undefined") return () => {};
    const tier = getCelebrationTier(stars);
    if (tier.stars >= 2) {
        const themeCue = playThemeSfx("victory", { muted });
        if (themeCue.played) return themeCue.stop;
        const studioCue = tier.stars >= 3 ? "victory_platinum" : "victory_standard";
        const studio = playStudioSfx(studioCue, { muted });
        if (studio.played) return studio.stop;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return () => {};
    const requestedAt = Date.now();
    let context, timer, stopped = false;
    const nodes = [];
    const stop = () => {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        nodes.forEach(([oscillator, gain]) => {
            try { oscillator.stop(); oscillator.disconnect(); gain.disconnect(); } catch { /* Already ended. */ }
        });
        try { context?.close()?.catch(() => {}); } catch { /* Context already closed. */ }
    };
    try {
        context = new AudioContext();
        const tier = getCelebrationTier(stars);
        const tone = (frequency, start, length, volume, type = "sine") => {
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            nodes.push([oscillator, gain]);
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, start);
            gain.gain.setValueAtTime(.0001, start);
            gain.gain.exponentialRampToValueAtTime(volume, start + .008);
            gain.gain.exponentialRampToValueAtTime(.0001, start + length);
            oscillator.connect(gain);
            gain.connect(context.destination);
            oscillator.start(start);
            oscillator.stop(start + length + .02);
        };
        const schedule = () => {
            if (stopped || context.state !== "running") return;
            if (Date.now() - requestedAt > 150) { stop(); return; }
            try {
                const now = context.currentTime + .03;
                for (let i = 0; i < tier.stars; i++) tone(850 + i * 110, now + getStarRevealDelayMs(i) / 1000, .055, .025);
                const melodyStart = now + .42 + tier.stars * .18;
                tier.notes.forEach((frequency, index) => {
                    tone(frequency, melodyStart + index * .16, .32, tier.stars < 2 ? .055 : .08);
                    if (tier.stars === 4) tone(frequency * 2, melodyStart + index * .16, .48, .018);
                });
            } catch { stop(); }
        };
        // Autoplay can be denied or remain suspended. Replay is a fresh user-gesture attempt.
        timer = setTimeout(stop, 2600);
        if (context.state === "suspended") Promise.resolve(context.resume()).then(schedule).catch(stop);
        else schedule();
    } catch { stop(); }
    return stop;
}

export function launchCelebration(stars, { origin, muted = isCelebrationMuted() } = {}) {
    const stopSound = playVictorySound(stars, { muted });
    const tier = getCelebrationTier(stars);
    if (typeof document === "undefined" || typeof requestAnimationFrame === "undefined" || !tier.particles || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return { dispose: stopSound, stopSound };
    const canvas = document.createElement("canvas");
    canvas.className = "completion-confetti-canvas";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "10000" });
    let frame, stopped = false;
    const cleanup = () => {
        if (stopped) return;
        stopped = true;
        cancelAnimationFrame(frame);
        canvas.remove();
        stopSound();
        window.removeEventListener("resize", cleanup);
        document.removeEventListener("visibilitychange", onVisibility);
    };
    const onVisibility = () => { if (document.hidden) cleanup(); };
    try {
        const width = window.innerWidth, height = window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        const ctx = canvas.getContext("2d");
        if (!ctx) return { dispose: stopSound, stopSound };
        ctx.scale(ratio, ratio);
        const center = { x: origin ? origin.left + origin.width / 2 : width / 2, y: origin ? origin.top + origin.height / 2 : height * .35 };
        const activeColors = resolveThemeConfettiPalette(tier.colors);
        const particles = Array.from({ length: tier.particles }, (_, i) => {
            const radial = tier.stars === 4 && i >= 160;
            const shower = tier.stars === 4 && !radial;
            const side = i % 2 === 0;
            const angle = radial ? Math.random() * Math.PI * 2 : tier.stars === 3 ? (side ? -.7 : Math.PI + .7) : -Math.PI / 2 + (Math.random() - .5) * 1.8;
            const speed = radial ? 130 + Math.random() * 150 : 160 + Math.random() * 160;
            return { x: shower ? Math.random() * width : tier.stars === 3 ? (side ? 0 : width) : center.x,
                y: shower ? -Math.random() * 160 : tier.stars === 3 ? height * .5 : center.y,
                vx: shower ? (Math.random() - .5) * 70 : Math.cos(angle) * speed,
                vy: shower ? 70 + Math.random() * 100 : Math.sin(angle) * speed,
                color: activeColors[i % activeColors.length], rotation: Math.random() * 6, size: radial ? 3 : 3 + Math.random() * 3, radial };
        });
        document.body.append(canvas);
        window.addEventListener("resize", cleanup);
        document.addEventListener("visibilitychange", onVisibility);
        const start = performance.now();
        let previous = start;
        const delay = 420 + (tier.stars - 1) * STAR_INTERVAL_MS;
        const draw = (now) => {
            if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) { cleanup(); return; }
            const elapsed = now - start - delay;
            const delta = Math.min(.04, (now - previous) / 1000);
            previous = now;
            if (elapsed > 2200) { cleanup(); return; }
            ctx.clearRect(0, 0, width, height);
            if (elapsed >= 0) particles.forEach((particle) => {
                particle.x += particle.vx * delta;
                particle.y += particle.vy * delta;
                particle.vy += 190 * delta;
                particle.rotation += delta * 3;
                ctx.save();
                ctx.globalAlpha = Math.max(0, 1 - elapsed / 2200);
                ctx.fillStyle = particle.color;
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.rotation);
                if (particle.radial) { ctx.fillRect(-particle.size * 2, -.7, particle.size * 4, 1.4); ctx.fillRect(-.7, -particle.size * 2, 1.4, particle.size * 4); }
                else ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * .6);
                ctx.restore();
            });
            frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
    } catch { cleanup(); }
    return { dispose: cleanup, stopSound };
}

/** A short, local burst; owns and releases all rendering resources. */
export function launchMiniConfetti(originRect = null, { count = 28, colors = null, durationMs = 820 } = {}) {
    const empty = { dispose() {} };
    if (typeof document === "undefined" || typeof window === "undefined" || typeof requestAnimationFrame === "undefined") return empty;
    let canvas, frame, timer, stopped = false;
    const dispose = () => {
        if (stopped) return;
        stopped = true;
        if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame);
        clearTimeout(timer); canvas?.remove?.();
        window.removeEventListener("resize", dispose);
        document.removeEventListener("visibilitychange", onVisibility);
    };
    const onVisibility = () => { if (document.hidden) dispose(); };
    try {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return empty;
        canvas = document.createElement("canvas"); canvas.className = "ui-mini-confetti-canvas";
        canvas.setAttribute("aria-hidden", "true");
        Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "10001" });
        const width = window.innerWidth, height = window.innerHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * ratio; canvas.height = height * ratio;
        const ctx = canvas.getContext("2d"); if (!ctx) { dispose(); return empty; }
        ctx.scale(ratio, ratio);
        const x = originRect ? originRect.left + originRect.width / 2 : width / 2;
        const y = originRect ? originRect.top + originRect.height / 2 : height / 2;
        const fallbackPalette = ["#2dab69", "#ffd166", "#58ccff", "#ffffff"];
        const palette = Array.isArray(colors) && colors.length ? colors : resolveThemeConfettiPalette(fallbackPalette);
        const particles = Array.from({ length: Math.min(120, Math.max(0, count)) }, (_, i) => {
            const angle = -Math.PI / 2 + (Math.random() - .5) * 2.8, speed = 100 + Math.random() * 180;
            return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: palette[i % palette.length], size: 3 + Math.random() * 3 };
        });
        document.body.append(canvas); window.addEventListener("resize", dispose); document.addEventListener("visibilitychange", onVisibility);
        const started = performance.now(); let previous = started;
        const draw = (now) => {
            if (stopped) return;
            const elapsed = now - started;
            if (elapsed >= durationMs || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) { dispose(); return; }
            const delta = Math.min(.04, Math.max(0, (now - previous) / 1000)); previous = now;
            ctx.clearRect(0, 0, width, height); ctx.globalAlpha = Math.max(0, 1 - elapsed / durationMs);
            particles.forEach((p) => { p.x += p.vx * delta; p.y += p.vy * delta; p.vy += 320 * delta; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size * .6); });
            frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw); timer = setTimeout(dispose, Math.max(0, durationMs) + 100);
    } catch { dispose(); }
    return { dispose };
}
