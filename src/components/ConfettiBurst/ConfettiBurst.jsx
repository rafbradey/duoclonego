import { useEffect, useRef, useState } from "react";
import { resolveThemeConfettiPalette } from "../../utils/celebrationEffects.js";
import "./ConfettiBurst.css";

const FALLBACK_PALETTE = ["#10b981", "#22d3ee", "#f59e0b", "#fb7185", "#6ee7b7", "#ffffff"];
const SHAPES = ["ribbon", "capsule", "star", "sparkle", "ribbon", "capsule"];

function drawCapsule(ctx, size, color) {
    const w = size * 1.9;
    const h = size * 0.85;
    const r = h / 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha *= 0.86;
    ctx.fillRect(0, -h / 2, w / 2, h);
    ctx.restore();
}

function drawStar(ctx, size, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? size : size * 0.45;
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}

function drawSparkle(ctx, size, color) {
    const outer = size * 1.15;
    const inner = size * 0.28;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / 4) * i;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}

function drawRibbon(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.fillRect(-size * 0.75, -size * 0.35, size * 1.5, size * 0.7);
}

function createWaveParticles(width, height, wave, palette = FALLBACK_PALETTE) {
    const colors = palette.length ? palette : FALLBACK_PALETTE;
    const particles = [];
    if (wave === "cannons") {
        const perSide = 44;
        for (let i = 0; i < perSide * 2; i++) {
            const leftSide = i < perSide;
            const spread = (Math.random() - 0.5) * 0.72;
            const baseAngle = leftSide ? -Math.PI * 0.34 : -Math.PI * 0.66;
            const angle = baseAngle + spread;
            const speed = 380 + Math.random() * 360;
            particles.push({
                x: leftSide ? -8 : width + 8,
                y: height * (0.68 + Math.random() * 0.16),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                gravity: 420 + Math.random() * 140,
                drag: 0.985,
                size: 5 + Math.random() * 4.5,
                color: colors[i % colors.length],
                shape: SHAPES[i % SHAPES.length],
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 9,
                flutterPhase: Math.random() * Math.PI * 2,
                flutterSpeed: 5 + Math.random() * 6,
                sway: 24 + Math.random() * 34,
                age: 0,
                life: 2.6 + Math.random() * 1.0
            });
        }
    } else if (wave === "shower") {
        const count = 56;
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * width,
                y: -12 - Math.random() * 140,
                vx: (Math.random() - 0.5) * 95,
                vy: 110 + Math.random() * 165,
                gravity: 210 + Math.random() * 90,
                drag: 0.992,
                size: 4.5 + Math.random() * 4,
                color: colors[(i + 2) % colors.length],
                shape: SHAPES[(i + 1) % SHAPES.length],
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 7,
                flutterPhase: Math.random() * Math.PI * 2,
                flutterSpeed: 4 + Math.random() * 5,
                sway: 28 + Math.random() * 36,
                age: 0,
                life: 2.5 + Math.random() * 1.0
            });
        }
    } else {
        const count = 32;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
            const speed = 150 + Math.random() * 220;
            particles.push({
                x: width / 2,
                y: height * 0.34,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 90,
                gravity: 340,
                drag: 0.982,
                size: 4.5 + Math.random() * 4,
                color: colors[(i + 1) % colors.length],
                shape: i % 2 === 0 ? "sparkle" : "star",
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 8,
                flutterPhase: Math.random() * Math.PI * 2,
                flutterSpeed: 5 + Math.random() * 4,
                sway: 16,
                age: 0,
                life: 1.9 + Math.random() * 0.7
            });
        }
    }
    return particles;
}

export default function ConfettiBurst({ active = true }) {
    const canvasRef = useRef(null);
    const [reducedMotion, setReducedMotion] = useState(
        () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    );

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const handleChange = (event) => setReducedMotion(event.matches);
        media.addEventListener?.("change", handleChange);
        return () => media.removeEventListener?.("change", handleChange);
    }, []);

    useEffect(() => {
        if (!active || reducedMotion || typeof window === "undefined") return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const activePalette = resolveThemeConfettiPalette(FALLBACK_PALETTE);
        const particles = createWaveParticles(width, height, "cannons", activePalette);
        const showerTimer = setTimeout(() => {
            particles.push(...createWaveParticles(width, height, "shower", activePalette));
        }, 260);
        const crestTimer = setTimeout(() => {
            particles.push(...createWaveParticles(width, height, "crest", activePalette));
        }, 620);

        let frame = 0;
        let previous = performance.now();
        let stopped = false;

        const draw = (now) => {
            if (stopped) return;
            const delta = Math.min(0.04, Math.max(0.001, (now - previous) / 1000));
            previous = now;

            ctx.clearRect(0, 0, width, height);
            let alive = 0;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.age += delta;
                if (p.age >= p.life) continue;
                alive++;

                const dragFactor = Math.pow(p.drag, delta * 60);
                p.vx *= dragFactor;
                p.vy = p.vy * dragFactor + p.gravity * delta;
                p.x += (p.vx + Math.sin(p.age * p.flutterSpeed + p.flutterPhase) * p.sway) * delta;
                p.y += p.vy * delta;
                p.rotation += p.spin * delta;

                const progress = p.age / p.life;
                const alpha = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;
                const tiltX = p.shape === "ribbon" ? Math.cos(p.age * p.flutterSpeed + p.flutterPhase) : 1;

                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.scale(tiltX, 1);

                if (p.shape === "capsule") drawCapsule(ctx, p.size, p.color);
                else if (p.shape === "star") drawStar(ctx, p.size, p.color);
                else if (p.shape === "sparkle") drawSparkle(ctx, p.size, p.color);
                else drawRibbon(ctx, p.size, p.color);

                ctx.restore();
            }

            if (alive > 0) {
                frame = requestAnimationFrame(draw);
            } else {
                ctx.clearRect(0, 0, width, height);
            }
        };

        const onVisibility = () => {
            if (document.hidden) {
                stopped = true;
                cancelAnimationFrame(frame);
                ctx.clearRect(0, 0, width, height);
            }
        };

        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", onVisibility);
        frame = requestAnimationFrame(draw);

        return () => {
            stopped = true;
            clearTimeout(showerTimer);
            clearTimeout(crestTimer);
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", onVisibility);
            ctx.clearRect(0, 0, width, height);
        };
    }, [active, reducedMotion]);

    if (!active) return null;

    if (reducedMotion) {
        return <div className="confetti-static-glow" aria-hidden="true" data-confetti-mode="reduced" />;
    }

    return <canvas ref={canvasRef} className="confetti-burst-canvas" aria-hidden="true" data-confetti-mode="canvas" />;
}
