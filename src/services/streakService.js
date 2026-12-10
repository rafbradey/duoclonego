/**
 * Streak Service for LASA-Quest
 *
 * Handles calendar-based daily streak calculation, rollover, and automatic
 * multi-day Streak Freeze consumption (up to 2 equipped freezes covering up to 2 missed days).
 */

/**
 * Formats a Date object as local YYYY-MM-DD.
 * @param {Date} date
 * @returns {string}
 */
export function formatLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

/**
 * Returns today's calendar date formatted as YYYY-MM-DD in local time.
 * @returns {string} e.g. "2026-09-17"
 */
export function getLocalTodayDate() {
    return formatLocalDate(new Date());
}

/**
 * Returns a local YYYY-MM-DD date offset from today (negative = past, positive = future).
 * @param {number} offsetDays
 * @param {Date} [baseDate]
 * @returns {string}
 */
export function getOffsetLocalDate(offsetDays = 0, baseDate = new Date()) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
    return formatLocalDate(d);
}

/**
 * Computes difference in calendar days between two "YYYY-MM-DD" date strings.
 * @param {string} dateStrA - Earlier or comparison date
 * @param {string} dateStrB - Later date (defaults to today)
 * @returns {number} Number of days elapsed (positive if B is later than A)
 */
export function getCalendarDaysDiff(dateStrA, dateStrB = getLocalTodayDate()) {
    if (!dateStrA) return 999;
    if (dateStrA === dateStrB) return 0;

    const [yA, mA, dA] = dateStrA.split("-").map(Number);
    const [yB, mB, dB] = dateStrB.split("-").map(Number);
    if (!Number.isFinite(yA) || !Number.isFinite(yB)) return 999;

    const utcA = Date.UTC(yA, mA - 1, dA);
    const utcB = Date.UTC(yB, mB - 1, dB);

    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.floor((utcB - utcA) / msPerDay);
}

/**
 * Returns true when `user.daily_activity[dateStr]` records real completed activity
 * (a stage, practice session, XP earned, or daily review — not merely a frozen placeholder).
 *
 * @param {Object|null} user
 * @param {string} [dateStr]
 * @returns {boolean}
 */
export function hasRecordedActivityOnDate(user, dateStr = getLocalTodayDate()) {
    if (!user || !dateStr) return false;
    const entry = user?.daily_activity?.[dateStr];
    if (!entry || typeof entry !== "object") return false;
    return Boolean(
        Number(entry.lessonsCompleted || 0) > 0 ||
        Number(entry.practiceSessions || 0) > 0 ||
        Number(entry.xpEarned || 0) > 0 ||
        Number(entry.xp || 0) > 0 ||
        Number(entry.lessons || 0) > 0 ||
        Number(entry.practice || 0) > 0 ||
        Boolean(entry.dailyReviewCompleted)
    );
}

/**
 * Returns true when `user.daily_activity[dateStr]` was protected by a Streak Freeze.
 *
 * @param {Object|null} user
 * @param {string} [dateStr]
 * @returns {boolean}
 */
export function isDateFrozen(user, dateStr) {
    if (!user || !dateStr) return false;
    const entry = user?.daily_activity?.[dateStr];
    return Boolean(entry && typeof entry === "object" && entry.frozen === true && !hasRecordedActivityOnDate(user, dateStr));
}

/**
 * Builds the ordered list of YYYY-MM-DD dates strictly between `lastActive` and `today`.
 * For example, if `diff === 2` (missed yesterday), returns `[yesterday]`.
 * If `diff === 3` (missed 2 days), returns `[twoDaysAgo, yesterday]`.
 *
 * @param {number} diff
 * @param {Date} [now]
 * @returns {string[]}
 */
function buildMissedDates(diff, now = new Date()) {
    const missedDays = Math.max(0, diff - 1);
    const dates = [];
    for (let offset = missedDays; offset >= 1; offset -= 1) {
        dates.push(getOffsetLocalDate(-offset, now));
    }
    return dates;
}

/**
 * Evaluates streak status on user login or profile load (before practicing).
 *
 * Scenarios:
 * - No `last_active_date` or `currentStreak === 0`: brand-new / already reset. No rollover needed.
 * - `diff <= 1`: Already practiced today or yesterday (pending today). Safe.
 * - `diff >= 2` (missed `diff - 1` calendar days):
 *     - If `streak_freeze_count >= missedDays`: Consume `missedDays` freezes (supports 1 or 2 freezes!).
 *       Mark each missed date in `frozenDates`, advance `last_active_date` to yesterday, and preserve streak!
 *     - Otherwise (`streak_freeze_count < missedDays`): Streak broken! Reset streak to `0` (preserving unused freezes).
 *
 * @param {Object} user - User profile
 * @returns {{
 *   streak: number,
 *   previousStreak: number,
 *   streak_freeze_count: number,
 *   last_active_date: string|null,
 *   freezeConsumed: boolean,
 *   freezesConsumedCount: number,
 *   frozenDates: string[],
 *   streakBroken: boolean,
 *   needsUpdate: boolean
 * }}
 */
export function evaluateStreakOnLogin(user) {
    if (!user) return { needsUpdate: false };

    const today = getLocalTodayDate();
    const lastActive = user.last_active_date || null;
    const currentStreak = Math.max(0, Number(user.streak) || 0);
    const currentFreezes = Math.max(0, Number(user.streak_freeze_count) || 0);

    // Brand-new learner or streak already at 0: nothing to break or freeze
    if (!lastActive || currentStreak === 0) {
        return {
            streak: currentStreak,
            previousStreak: currentStreak,
            streak_freeze_count: currentFreezes,
            last_active_date: lastActive,
            freezeConsumed: false,
            freezesConsumedCount: 0,
            frozenDates: [],
            streakBroken: false,
            needsUpdate: false
        };
    }

    const diff = getCalendarDaysDiff(lastActive, today);

    // Same day or consecutive day (waiting for today's practice)
    if (diff <= 1) {
        return {
            streak: currentStreak,
            previousStreak: currentStreak,
            streak_freeze_count: currentFreezes,
            last_active_date: lastActive,
            freezeConsumed: false,
            freezesConsumedCount: 0,
            frozenDates: [],
            streakBroken: false,
            needsUpdate: false
        };
    }

    // Missed 1+ full calendar days (diff >= 2)
    const missedDays = diff - 1;
    const missedDates = buildMissedDates(diff);

    // Multi-freeze support: 1 freeze covers 1 missed day; 2 freezes cover 2 missed days
    if (currentFreezes >= missedDays) {
        const yesterdayStr = missedDates[missedDates.length - 1];
        return {
            streak: currentStreak,
            previousStreak: currentStreak,
            streak_freeze_count: Math.max(0, currentFreezes - missedDays),
            last_active_date: yesterdayStr,
            freezeConsumed: true,
            freezesConsumedCount: missedDays,
            frozenDates: missedDates,
            streakBroken: false,
            needsUpdate: true
        };
    }

    // Not enough freezes to bridge the gap: streak breaks cleanly to 0 (do not waste partial freezes)
    return {
        streak: 0,
        previousStreak: currentStreak,
        streak_freeze_count: currentFreezes,
        last_active_date: lastActive,
        freezeConsumed: false,
        freezesConsumedCount: 0,
        frozenDates: [],
        streakBroken: true,
        needsUpdate: true
    };
}

/**
 * Calculates new streak status after completing an active learning session (lesson, mastery, practice).
 *
 * Scenarios:
 * - First ever activity (`!lastActive` or `currentStreak === 0`): ignites cleanly `0 -> 1`.
 * - Already practiced today (`diff === 0` and `currentStreak > 0`): keeps streak unchanged.
 * - Practiced yesterday (`diff === 1`): increments `streak + 1`.
 * - Missed `diff - 1` days with enough freezes: consumes freezes, marks `frozenDates`, increments `streak + 1`.
 * - Missed gap without enough freezes: restarts cleanly at `1`.
 *
 * @param {Object} user - User profile
 * @returns {{
 *   newStreak: number,
 *   newFreezes: number,
 *   lastActiveDate: string,
 *   incremented: boolean,
 *   freezeUsed: boolean,
 *   freezesConsumedCount: number,
 *   frozenDates: string[]
 * }}
 */
export function calculateStreakOnActivity(user) {
    const today = getLocalTodayDate();
    const lastActive = user?.last_active_date || null;
    const currentStreak = Math.max(0, Number(user?.streak) || 0);
    const currentFreezes = Math.max(0, Number(user?.streak_freeze_count) || 0);

    if (!lastActive || currentStreak === 0) {
        return {
            newStreak: 1,
            newFreezes: currentFreezes,
            lastActiveDate: today,
            incremented: true,
            freezeUsed: false,
            freezesConsumedCount: 0,
            frozenDates: []
        };
    }

    const diff = getCalendarDaysDiff(lastActive, today);

    if (diff <= 0) {
        return {
            newStreak: Math.max(1, currentStreak),
            newFreezes: currentFreezes,
            lastActiveDate: today,
            incremented: false,
            freezeUsed: false,
            freezesConsumedCount: 0,
            frozenDates: []
        };
    }

    if (diff === 1) {
        return {
            newStreak: currentStreak + 1,
            newFreezes: currentFreezes,
            lastActiveDate: today,
            incremented: true,
            freezeUsed: false,
            freezesConsumedCount: 0,
            frozenDates: []
        };
    }

    const missedDays = diff - 1;
    if (currentFreezes >= missedDays) {
        return {
            newStreak: currentStreak + 1,
            newFreezes: Math.max(0, currentFreezes - missedDays),
            lastActiveDate: today,
            incremented: true,
            freezeUsed: true,
            freezesConsumedCount: missedDays,
            frozenDates: buildMissedDates(diff)
        };
    }

    return {
        newStreak: 1,
        newFreezes: currentFreezes,
        lastActiveDate: today,
        incremented: true,
        freezeUsed: false,
        freezesConsumedCount: 0,
        frozenDates: []
    };
}
