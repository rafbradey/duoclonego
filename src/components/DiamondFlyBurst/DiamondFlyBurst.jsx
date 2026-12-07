import { useEffect, useRef, useState } from "react";
import AppIcon from "../icons/AppIcon.jsx";
import { DIAMOND_FLY_EVENT, XP_FLY_EVENT, notifyRewardFlyArrival } from "../../utils/diamondFly.js";
import { playDiamondLaunch, playDiamondHit } from "../../services/audioService.js";
import "./DiamondFlyBurst.css";

function findVisibleHudTarget(selector) {
    if (typeof document === "undefined") return null;
    const candidates = document.querySelectorAll(selector);
    for (const el of candidates) {
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return { el, rect };
        }
    }
    return null;
}

function pulseHudTarget(el, className) {
    if (!el || !el.isConnected) return;
    const timerKey = className === "hud-xp-pop" ? "_xpPopTimer" : "_diamondPopTimer";
    el.classList.remove(className);
    // Force reflow so rapid consecutive claims retrigger cleanly
    void el.offsetWidth;
    el.classList.add(className);
    window.clearTimeout(el[timerKey]);
    el[timerKey] = window.setTimeout(() => {
        el.classList.remove(className);
    }, 460);
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function DiamondFlyBurst() {
    const [particles, setParticles] = useState([]);
    const [lastOrigin, setLastOrigin] = useState(null);
    const particleRefs = useRef(new Map());
    const activeRunsRef = useRef(new Set());
    const nextIdRef = useRef(1);

    useEffect(() => {
        const launchBurst = (kind, event) => {
            const selector = kind === "xp" ? "[data-hud-xp]" : "[data-hud-diamonds]";
            const popClass = kind === "xp" ? "hud-xp-pop" : "hud-diamonds-pop";
            const targetInfo = findVisibleHudTarget(selector);
            const detail = event.detail || {};
            const amount = kind === "xp" ? Number(detail.xp) || 0 : Number(detail.diamonds) || 0;

            if (!targetInfo) {
                notifyRewardFlyArrival({ kind, amount });
                return;
            }

            const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
            if (reducedMotion) {
                pulseHudTarget(targetInfo.el, popClass);
                notifyRewardFlyArrival({ kind, amount });
                if (kind === "diamond") playDiamondHit(0);
                return;
            }

            const count = Math.min(10, Math.max(5, Number(detail.count) || 8));
            const fromRect = detail.fromRect;

            const originX = fromRect
                ? fromRect.left + fromRect.width / 2
                : window.innerWidth * 0.5;
            const originY = fromRect
                ? fromRect.top + fromRect.height / 2
                : window.innerHeight * 0.5;

            const targetX = targetInfo.rect.left + targetInfo.rect.width / 2;
            const targetY = targetInfo.rect.top + targetInfo.rect.height / 2;
            setLastOrigin({ x: Math.round(originX), y: Math.round(originY) });

            const burstId = nextIdRef.current++;
            const curveBias = kind === "xp" ? -1 : 1;
            const created = Array.from({ length: count }, (_, idx) => {
                const spreadAngle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.45;
                const spreadRadius = 18 + Math.random() * 24;
                const startX = originX + Math.cos(spreadAngle) * spreadRadius;
                const startY = originY + Math.sin(spreadAngle) * spreadRadius;
                const lateralCurve = (idx % 2 === 0 ? -curveBias : curveBias) * (42 + Math.random() * 58);
                const ctrlX = (startX + targetX) / 2 + lateralCurve;
                const ctrlY = Math.max(12, Math.min(startY, targetY) - (36 + Math.random() * 44));
                return {
                    id: `${kind}_${burstId}_${idx}`,
                    kind,
                    startX,
                    startY,
                    ctrlX,
                    ctrlY,
                    targetX,
                    targetY,
                    delay: idx * 42 + (kind === "xp" ? 35 : 0),
                    duration: 540 + (idx % 3) * 55,
                    rotation: (Math.random() - 0.5) * 44,
                    landed: false
                };
            });

            setParticles((prev) => [...prev, ...created]);
            if (kind === "diamond") playDiamondLaunch();

            const startedAt = performance.now();
            let landedHitIndex = 0;
            const runToken = { rafId: 0, cancelled: false };
            activeRunsRef.current.add(runToken);

            const tick = (now) => {
                if (runToken.cancelled) return;
                if (!targetInfo.el.isConnected) {
                    runToken.cancelled = true;
                    activeRunsRef.current.delete(runToken);
                    if (landedHitIndex === 0) notifyRewardFlyArrival({ kind, amount });
                    const ids = new Set(created.map((p) => p.id));
                    setParticles((prev) => prev.filter((item) => !ids.has(item.id)));
                    return;
                }
                let anyRemaining = false;

                for (const p of created) {
                    const el = particleRefs.current.get(p.id);
                    const elapsed = now - startedAt - p.delay;

                    if (elapsed < 0) {
                        anyRemaining = true;
                        if (el) el.style.opacity = "0";
                        continue;
                    }

                    const rawT = Math.min(1, elapsed / p.duration);
                    if (rawT < 1) {
                        anyRemaining = true;
                        const t = easeInOutCubic(rawT);
                        const inv = 1 - t;
                        const x = inv * inv * p.startX + 2 * inv * t * p.ctrlX + t * t * p.targetX;
                        const y = inv * inv * p.startY + 2 * inv * t * p.ctrlY + t * t * p.targetY;
                        const scale = rawT < 0.22
                            ? 0.55 + (rawT / 0.22) * 0.6
                            : 1.15 - ((rawT - 0.22) / 0.78) * 0.45;
                        const opacity = rawT > 0.86 ? Math.max(0, (1 - rawT) / 0.14) : 1;
                        const rot = p.rotation * (1 - t);

                        if (el) {
                            el.style.opacity = String(opacity);
                            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
                        }
                    } else if (!p.landed) {
                        p.landed = true;
                        if (el) el.style.opacity = "0";
                        const liveTarget = findVisibleHudTarget(selector);
                        pulseHudTarget(liveTarget?.el || targetInfo.el, popClass);
                        if (landedHitIndex === 0) {
                            notifyRewardFlyArrival({ kind, amount });
                        }
                        if (kind === "diamond") playDiamondHit(landedHitIndex);
                        landedHitIndex += 1;
                    }
                }

                if (anyRemaining) {
                    runToken.rafId = requestAnimationFrame(tick);
                } else {
                    activeRunsRef.current.delete(runToken);
                    const ids = new Set(created.map((p) => p.id));
                    setParticles((prev) => prev.filter((item) => !ids.has(item.id)));
                }
            };

            runToken.rafId = requestAnimationFrame(tick);
        };

        const handleDiamondFly = (event) => launchBurst("diamond", event);
        const handleXpFly = (event) => launchBurst("xp", event);

        window.addEventListener(DIAMOND_FLY_EVENT, handleDiamondFly);
        window.addEventListener(XP_FLY_EVENT, handleXpFly);
        const runs = activeRunsRef.current;
        return () => {
            window.removeEventListener(DIAMOND_FLY_EVENT, handleDiamondFly);
            window.removeEventListener(XP_FLY_EVENT, handleXpFly);
            for (const run of runs) {
                run.cancelled = true;
                cancelAnimationFrame(run.rafId);
            }
            runs.clear();
        };
    }, []);

    if (!particles.length) return null;

    return (
        <div
            className="diamond-fly-layer"
            data-origin-x={lastOrigin?.x}
            data-origin-y={lastOrigin?.y}
            aria-hidden="true"
        >
            {particles.map((particle) => (
                <span
                    key={particle.id}
                    ref={(node) => {
                        if (node) particleRefs.current.set(particle.id, node);
                        else particleRefs.current.delete(particle.id);
                    }}
                    data-fly-kind={particle.kind}
                    className={`diamond-fly-particle${particle.kind === "xp" ? " xp-fly-particle" : ""}`}
                >
                    {particle.kind === "xp" ? (
                        <AppIcon name="star" size={20} tone="gold" filled />
                    ) : (
                        <AppIcon name="diamond" size={20} />
                    )}
                </span>
            ))}
        </div>
    );
}
