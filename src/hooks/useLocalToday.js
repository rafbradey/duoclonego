import { useEffect, useState } from "react";
import { getLocalTodayDate } from "../services/streakService.js";

// Refresh date-dependent views at midnight and after a suspended tab resumes.
export function useLocalToday() {
    const [today, setToday] = useState(getLocalTodayDate);
    useEffect(() => {
        let timer;
        const refresh = () => {
            clearTimeout(timer);
            setToday(getLocalTodayDate());
            const now = new Date();
            const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
            timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
        };
        refresh();
        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", refresh);
        return () => {
            clearTimeout(timer);
            window.removeEventListener("focus", refresh);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, []);
    return today;
}
