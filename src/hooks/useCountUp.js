import { useEffect, useState, useSyncExternalStore } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
const getReducedMotion = () => typeof window === "undefined" || window.matchMedia?.(motionQuery)?.matches === true;
const subscribeMotion = (notify) => {
    const media = window.matchMedia?.(motionQuery);
    media?.addEventListener("change", notify);
    return () => media?.removeEventListener("change", notify);
};

export default function useCountUp(targetValue, { duration = 420, enabled = true } = {}) {
    const numeric = Number(targetValue);
    const safeTarget = Number.isFinite(numeric) ? Math.max(0, Math.round(numeric)) : 0;
    const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, () => true);
    const immediate = !enabled || !safeTarget || reducedMotion || typeof window === "undefined" || typeof requestAnimationFrame === "undefined" || duration <= 0;
    const [frameValue, setFrameValue] = useState({ target: safeTarget, value: 0 });
    useEffect(() => {
        if (immediate) return;
        let frame;
        const start = performance.now();
        const milliseconds = Number.isFinite(Number(duration)) ? Number(duration) : 420;
        const tick = (now) => {
            const progress = Math.min(1, Math.max(0, (now - start) / milliseconds));
            setFrameValue({ target: safeTarget, value: Math.round(safeTarget * (1 - (1 - progress) ** 3)) });
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [safeTarget, duration, immediate]);
    return immediate ? safeTarget : frameValue.target === safeTarget ? frameValue.value : 0;
}
