import { useCallback, useEffect, useRef, useState } from "react";
/** Restartable visual feedback with no timer surviving its host component. */
export default function useTransientFeedback(duration) {
    const [key, setKey] = useState(null);
    const timer = useRef(null), mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current); }; }, []);
    const pulse = useCallback((next) => {
        if (!mounted.current) return;
        clearTimeout(timer.current); setKey(next);
        timer.current = setTimeout(() => setKey(null), duration);
    }, [duration]);
    return [key, pulse];
}
