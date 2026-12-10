import { Check } from "lucide-react";

const SHORT_DAY_LABELS = ["Su", "M", "Tu", "W", "Th", "F", "Sa"];

function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

/**
 * Builds a clean 5-day or 7-day Streak Calendar synced to real `user.daily_activity`
 * and `user.streak`. Matches Duolingo's ultra-clean day-circle check strip.
 */
export default function StreakCalendarCard({
    user,
    daysCount = 5,
    todayLit = true,
    animateToday = false,
    caption = "Practice each day so your streak won't reset!",
    compact = false
}) {
    const today = new Date();
    const dailyActivity = user?.daily_activity && typeof user.daily_activity === "object"
        ? user.daily_activity
        : {};
    const streakCount = Math.max(0, Number(user?.streak) || 0);

    // 5-day window starts today (like Duolingo's "Th F Sa Su M" celebration card)
    // 7-day window shows past 3 days + today + next 3 days (rolling week calendar)
    const offsetStart = daysCount === 5 ? 0 : -3;

    const days = Array.from({ length: daysCount }, (_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offsetStart + i);
        const key = formatLocalDate(d);
        const isToday = offsetStart + i === 0;
        const isPast = offsetStart + i < 0;
        const entry = dailyActivity[key];
        const hasRecordedActivity = Boolean(
            entry && (entry.xp > 0 || entry.lessons > 0 || entry.practice > 0 || entry.dailyReviewCompleted)
        );
        const impliedByStreak = isPast && streakCount > Math.abs(offsetStart + i);
        const isDone = isToday ? todayLit : (hasRecordedActivity || impliedByStreak);

        return {
            key,
            label: SHORT_DAY_LABELS[d.getDay()],
            isToday,
            isDone
        };
    });

    return (
        <div className={`duo-streak-calendar${compact ? " is-compact" : ""}`} data-testid="duo-streak-calendar">
            <div className="duo-streak-days-row" role="list" aria-label="Daily streak calendar">
                {days.map((day) => (
                    <div
                        key={day.key}
                        role="listitem"
                        className={`duo-streak-day${day.isToday ? " is-today" : ""}${day.isDone ? " is-done" : ""}${day.isToday && animateToday ? " is-popping" : ""}`}
                    >
                        <span className="duo-streak-day-label">{day.label}</span>
                        <span className="duo-streak-day-node" aria-label={`${day.label}: ${day.isDone ? "completed" : "not completed"}`}>
                            {day.isDone && <Check size={compact ? 14 : 18} strokeWidth={3.2} aria-hidden="true" />}
                        </span>
                    </div>
                ))}
            </div>
            {caption && (
                <p className="duo-streak-calendar-caption">{caption}</p>
            )}
        </div>
    );
}
