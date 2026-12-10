import { Check, Snowflake } from "lucide-react";
import {
    formatLocalDate,
    hasRecordedActivityOnDate,
    isDateFrozen
} from "../../services/streakService.js";

const SHORT_DAY_LABELS = ["Su", "M", "Tu", "W", "Th", "F", "Sa"];

/**
 * Clean 5-day (3 past days + Today + Tomorrow) or 7-day Streak Calendar synced
 * to `user.daily_activity` and `user.streak`.
 *
 * Displays three accurate states per day:
 * - Completed (amber checkmark)
 * - Protected by Streak Freeze (icy-blue snowflake, with optional pop animation)
 * - Pending / Today / Missed (clean neutral node + subtle Today indicator)
 */
export default function StreakCalendarCard({
    user,
    daysCount = 5,
    todayLit = undefined,
    animateToday = false,
    animateFrozen = false,
    frozenDatesOverride = null,
    caption = "Practice each day so your streak won't reset!",
    freezeCount = null,
    compact = false
}) {
    const today = new Date();
    const streakCount = Math.max(0, Number(user?.streak) || 0);
    const offsetStart = -3;
    const overrideFrozenSet = new Set(Array.isArray(frozenDatesOverride) ? frozenDatesOverride : []);

    const todayKey = formatLocalDate(today);
    const actualTodayLit = hasRecordedActivityOnDate(user, todayKey);
    const resolvedTodayLit = typeof todayLit === "boolean" ? todayLit : actualTodayLit;

    const days = Array.from({ length: daysCount }, (_, i) => {
        const offset = offsetStart + i;
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        const key = formatLocalDate(d);
        const isToday = offset === 0;
        const isPast = offset < 0;

        const hasActivity = hasRecordedActivityOnDate(user, key);
        const isFrozenDay = overrideFrozenSet.has(key) || isDateFrozen(user, key);

        const activeStreakPastDepth = resolvedTodayLit ? Math.max(0, streakCount - 1) : streakCount;
        const impliedByStreak = isPast && !isFrozenDay && Math.abs(offset) <= activeStreakPastDepth;

        const isDone = isToday ? resolvedTodayLit : (hasActivity || impliedByStreak);
        const isFrozen = !isDone && isFrozenDay;

        return {
            key,
            label: SHORT_DAY_LABELS[d.getDay()],
            isToday,
            isDone,
            isFrozen
        };
    });

    const showFreezeFooter = typeof freezeCount === "number";

    return (
        <div className={`duo-streak-calendar${compact ? " is-compact" : ""}`} data-testid="streak-calendar-card">
            <div className="duo-streak-days-row" role="list" aria-label="Daily streak calendar">
                {days.map((day) => {
                    const statusText = day.isDone
                        ? "completed"
                        : day.isFrozen
                        ? "protected by Streak Freeze"
                        : day.isToday
                        ? "today, not yet completed"
                        : "not completed";
                    return (
                        <div
                            key={day.key}
                            role="listitem"
                            className={`duo-streak-day${day.isToday ? " is-today" : ""}${day.isDone ? " is-done" : ""}${day.isFrozen ? " is-frozen" : ""}${day.isToday && animateToday ? " is-popping" : ""}${day.isFrozen && animateFrozen ? " is-frost-popping" : ""}`}
                        >
                            <span className="duo-streak-day-label">{day.label}</span>
                            <span className="duo-streak-day-node" aria-label={`${day.label}: ${statusText}`}>
                                {day.isDone && <Check size={compact ? 14 : 18} strokeWidth={3.2} aria-hidden="true" />}
                                {day.isFrozen && <Snowflake size={compact ? 13 : 17} strokeWidth={2.5} aria-hidden="true" />}
                            </span>
                            {day.isToday && <span className="duo-streak-today-dot" aria-hidden="true" />}
                        </div>
                    );
                })}
            </div>

            {(caption || showFreezeFooter) && (
                <div className="duo-streak-calendar-foot">
                    {caption && <p className="duo-streak-calendar-caption">{caption}</p>}
                    {showFreezeFooter && (
                        <span
                            className={`duo-streak-freeze-foot-pill${freezeCount > 0 ? " is-armed" : ""}`}
                            title={`${freezeCount} of 2 Streak Freezes equipped`}
                        >
                            <Snowflake size={12} aria-hidden="true" />
                            <span>{freezeCount}/2 {freezeCount === 1 ? "Freeze" : "Freezes"}</span>
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
