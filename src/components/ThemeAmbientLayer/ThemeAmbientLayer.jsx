import { useEffect, useRef, useState } from "react";
import { getThemeMedia } from "../../config/themeMediaConfig.js";
import useActiveDocumentTheme from "../../hooks/useActiveDocumentTheme.js";
import "./ThemeAmbientLayer.css";

function getReducedMotion() {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readRuntimeColors(rootEl) {
    if (typeof window === "undefined" || typeof getComputedStyle !== "function") {
        return {
            primary: "rgb(43, 182, 150)",
            secondary: "rgb(79, 142, 188)",
            accent: "rgb(240, 180, 41)",
            ink: "rgb(248, 250, 252)"
        };
    }
    const styles = getComputedStyle(rootEl || document.documentElement);
    return {
        primary: styles.getPropertyValue("--color-primary").trim() || "rgb(43, 182, 150)",
        secondary: styles.getPropertyValue("--color-secondary").trim() || "rgb(79, 142, 188)",
        accent: styles.getPropertyValue("--color-accent").trim() || "rgb(240, 180, 41)",
        ink: styles.getPropertyValue("--text-white").trim() || "rgb(248, 250, 252)"
    };
}

function createParticles(count, width, height, presetType) {
    return Array.from({ length: count }, (_, idx) => {
        const upFlow = presetType === "molten_embers" || presetType === "ocean_bubbles" || presetType === "golden_leaf_motes";
        const downFlow = presetType === "sakura_petals" || presetType === "arctic_frost" || presetType === "crt_phosphor";
        const speedBase = presetType === "cyber_grid" ? 42 : presetType === "molten_embers" ? 36 : 20;
        return {
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * (downFlow ? 22 : 16),
            vy: upFlow ? -(12 + Math.random() * speedBase) : downFlow ? (14 + Math.random() * speedBase) : (Math.random() - 0.5) * 14,
            size: presetType === "cosmic_nebula_stars" || presetType === "constellations" ? (1.2 + Math.random() * 2.4) : (2 + Math.random() * 3.4),
            phase: Math.random() * Math.PI * 2,
            alpha: 0.25 + Math.random() * 0.55,
            toneIndex: idx % 3
        };
    });
}

/**
 * Lightweight atmospheric backdrop & canvas particle shader for active or previewed themes.
 * Always pointer-events: none and capped behind primary interactive surfaces (`z-index: 1`).
 */
export default function ThemeAmbientLayer({ themeId = null, variant = "map", className = "" }) {
    const activeThemeId = useActiveDocumentTheme(themeId);
    const media = getThemeMedia(activeThemeId);
    const preset = media.ambientPreset;
    const layerRef = useRef(null);
    const canvasRef = useRef(null);
    const [reducedMotion, setReducedMotion] = useState(getReducedMotion);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onChange = (e) => setReducedMotion(e.matches);
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
            return () => mq.removeEventListener("change", onChange);
        }
        mq.addListener(onChange);
        return () => mq.removeListener(onChange);
    }, []);

    useEffect(() => {
        const layerEl = layerRef.current;
        const canvas = canvasRef.current;
        if (!layerEl || !canvas || typeof window === "undefined") return undefined;

        const ctx = canvas.getContext("2d");
        if (!ctx) return undefined;

        let width = 0;
        let height = 0;
        let dpr = 1;
        let rafId = 0;
        let shootingTimer = 0;
        let shootingStar = null;

        const densityFactor = variant === "shop" ? 0.72 : variant === "loading" ? 0.85 : 1;
        const particleCount = Math.max(8, Math.round((preset?.density || 18) * densityFactor));
        let particles = [];

        const resize = () => {
            const rect = layerEl.getBoundingClientRect();
            width = Math.max(120, Math.round(rect.width || window.innerWidth));
            height = Math.max(120, Math.round(rect.height || window.innerHeight));
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            particles = createParticles(particleCount, width, height, preset?.type);
        };

        resize();
        const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
        resizeObserver?.observe(layerEl);

        const colors = readRuntimeColors(themeId ? layerEl : document.documentElement);
        const palette = [colors.primary, colors.secondary, colors.accent];
        const isConstellation = preset?.type === "constellations" || preset?.type === "cosmic_nebula_stars";
        const isCyber = preset?.type === "cyber_grid" || preset?.type === "crt_phosphor" || preset?.type === "biosafety_hex";

        const drawFrame = (nowMs, staticOnly = false) => {
            ctx.clearRect(0, 0, width, height);
            const dt = staticOnly ? 0 : 0.016 * (preset?.speed || 0.8);
            const timeSec = nowMs * 0.001;

            if (isCyber) {
                ctx.save();
                ctx.strokeStyle = colors.primary;
                ctx.globalAlpha = 0.06;
                ctx.lineWidth = 1;
                const step = preset?.type === "crt_phosphor" ? 28 : 48;
                const offset = staticOnly ? 0 : (timeSec * 14) % step;
                for (let x = 0; x < width; x += step) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, height);
                    ctx.stroke();
                }
                for (let y = offset; y < height; y += step) {
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(width, y);
                    ctx.stroke();
                }
                ctx.restore();
            }

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (!staticOnly) {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (preset?.type === "sakura_petals" || preset?.type === "bioluminescent_fireflies") {
                        p.x += Math.sin(timeSec * 1.4 + p.phase) * 0.35;
                    }
                    if (p.x < -12) p.x = width + 12;
                    if (p.x > width + 12) p.x = -12;
                    if (p.y < -12) p.y = height + 12;
                    if (p.y > height + 12) p.y = -12;
                }

                const twinkle = 0.6 + 0.4 * Math.sin(timeSec * 2.2 + p.phase);
                const tone = palette[p.toneIndex];
                ctx.save();
                ctx.fillStyle = tone;
                ctx.strokeStyle = tone;
                ctx.globalAlpha = Math.max(0.08, Math.min(0.82, p.alpha * twinkle));

                if (preset?.type === "sakura_petals") {
                    ctx.translate(p.x, p.y);
                    ctx.rotate(timeSec * 0.7 + p.phase);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.75, 0, 0, Math.PI * 2);
                    ctx.fill();
                } else if (preset?.type === "biosafety_hex" || preset?.type === "cyber_grid") {
                    ctx.translate(p.x, p.y);
                    ctx.rotate(Math.PI / 4);
                    ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
                } else if (preset?.type === "golden_leaf_motes" || preset?.type === "cosmic_nebula_stars") {
                    const r = p.size * 1.5;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y - r);
                    ctx.lineTo(p.x + r * 0.32, p.y - r * 0.32);
                    ctx.lineTo(p.x + r, p.y);
                    ctx.lineTo(p.x + r * 0.32, p.y + r * 0.32);
                    ctx.lineTo(p.x, p.y + r);
                    ctx.lineTo(p.x - r * 0.32, p.y + r * 0.32);
                    ctx.lineTo(p.x - r, p.y);
                    ctx.lineTo(p.x - r * 0.32, p.y - r * 0.32);
                    ctx.closePath();
                    ctx.fill();
                } else if (preset?.type === "ocean_bubbles" || preset?.type === "candy_sparkles") {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * 1.15, 0, Math.PI * 2);
                    ctx.lineWidth = 1.25;
                    ctx.stroke();
                } else {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            if (isConstellation) {
                ctx.save();
                ctx.strokeStyle = colors.secondary;
                ctx.lineWidth = 0.9;
                const thresholdSq = 115 * 115;
                for (let a = 0; a < particles.length; a++) {
                    for (let b = a + 1; b < Math.min(particles.length, a + 6); b++) {
                        const dx = particles[a].x - particles[b].x;
                        const dy = particles[a].y - particles[b].y;
                        const d2 = dx * dx + dy * dy;
                        if (d2 < thresholdSq) {
                            ctx.globalAlpha = 0.16 * (1 - d2 / thresholdSq);
                            ctx.beginPath();
                            ctx.moveTo(particles[a].x, particles[a].y);
                            ctx.lineTo(particles[b].x, particles[b].y);
                            ctx.stroke();
                        }
                    }
                }
                if (!staticOnly) {
                    shootingTimer += dt;
                    if (!shootingStar && shootingTimer > 3.2) {
                        shootingTimer = 0;
                        shootingStar = {
                            x: width * (0.2 + Math.random() * 0.6),
                            y: height * (0.08 + Math.random() * 0.35),
                            vx: 420,
                            vy: 190,
                            life: 0.7
                        };
                    }
                    if (shootingStar) {
                        shootingStar.x += shootingStar.vx * dt;
                        shootingStar.y += shootingStar.vy * dt;
                        shootingStar.life -= dt;
                        ctx.strokeStyle = colors.ink;
                        ctx.globalAlpha = Math.max(0, shootingStar.life);
                        ctx.lineWidth = 1.6;
                        ctx.beginPath();
                        ctx.moveTo(shootingStar.x, shootingStar.y);
                        ctx.lineTo(shootingStar.x - 42, shootingStar.y - 19);
                        ctx.stroke();
                        if (shootingStar.life <= 0) shootingStar = null;
                    }
                }
                ctx.restore();
            }
        };

        if (reducedMotion) {
            drawFrame(0, true);
            return () => resizeObserver?.disconnect();
        }

        const tick = (now) => {
            drawFrame(now, false);
            rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);

        return () => {
            window.cancelAnimationFrame(rafId);
            resizeObserver?.disconnect();
        };
    }, [activeThemeId, preset?.type, preset?.density, preset?.speed, reducedMotion, themeId, variant]);

    return (
        <div
            ref={layerRef}
            className={`theme-ambient-layer is-variant-${variant} is-preset-${preset?.type || "mint_motes"} ${className}`.trim()}
            data-ambient-theme={activeThemeId}
            data-ambient-preset={preset?.type || "mint_motes"}
            aria-hidden="true"
        >
            <div className="theme-ambient-aurora" />
            <canvas ref={canvasRef} className="theme-ambient-canvas" />
        </div>
    );
}
