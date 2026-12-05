import { useEffect, useState } from "react";
import { getDueSrsPairs } from "../services/userService.js";

/**
 * Returns the live count of spaced-repetition items currently due for review.
 * Updates whenever `user` changes, on window focus, and every 60 seconds so
 * items whose 24h/72h/7d review timestamp passes become due reactively.
 */
export default function usePracticeDueCount(user) {
    const [, setTick] = useState(0);

    useEffect(() => {
        if (typeof window === "undefined") return undefined;
        const bump = () => setTick((n) => n + 1);
        const interval = window.setInterval(bump, 60000);
        window.addEventListener("focus", bump);
        return () => {
            window.clearInterval(interval);
            window.removeEventListener("focus", bump);
        };
    }, []);

    return getDueSrsPairs(user).length;
}
