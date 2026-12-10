/**
 * Pure schedule, countdown, and plain-language copy helpers for the Practice Hub.
 * Kept free of React/DOM imports so it can be unit-tested directly in Node.
 */

export function normalizePairId(id) {
    return String(id || "").trim().toLowerCase().replace(/-/g, "_");
}

/**
 * Formats a positive millisecond duration into a compact, human-readable countdown.
 * Examples: "2d 05h", "03h 42m", "14m", "42s".
 */
export function formatCountdownDuration(ms) {
    const safeMs = Number(ms);
    if (!Number.isFinite(safeMs) || safeMs <= 0) return "now";

    const totalSeconds = Math.max(1, Math.ceil(safeMs / 1000));
    if (totalSeconds < 60) {
        return `${totalSeconds}s`;
    }

    const totalMinutes = Math.floor(safeMs / 60_000);
    if (totalMinutes < 60) {
        return `${Math.max(1, totalMinutes)}m`;
    }

    const totalHours = Math.floor(totalMinutes / 60);
    const remMinutes = totalMinutes % 60;
    if (totalHours < 24) {
        return `${String(totalHours).padStart(2, "0")}h ${String(remMinutes).padStart(2, "0")}m`;
    }

    const days = Math.floor(totalHours / 24);
    const remHours = totalHours % 24;
    return `${days}d ${String(remHours).padStart(2, "0")}h`;
}

/**
 * Computes a complete snapshot of due SRS pairs, missed questions, and live next-due timing
 * directly from `user.srs_records` and `user.mistakes_queue`.
 */
export function computePracticeScheduleSnapshot(user, now = Date.now()) {
    const srsMap = user?.srs_records && typeof user.srs_records === "object" ? user.srs_records : {};
    const mistakesQueue = Array.isArray(user?.mistakes_queue) ? user.mistakes_queue : [];

    const dueLasaIds = new Set();
    let totalTrackedPairs = 0;
    let upcomingCount = 0;
    let nextUpcomingDueAt = null;

    for (const [rawId, rec] of Object.entries(srsMap)) {
        if (!rec || typeof rec !== "object") continue;
        const pairKey = normalizePairId(rawId);
        if (!pairKey) continue;
        totalTrackedPairs += 1;

        const dueAt = Number(rec.nextReviewDue);
        const effectiveDueAt = Number.isFinite(dueAt) ? dueAt : 0;

        if (effectiveDueAt <= now) {
            dueLasaIds.add(pairKey);
        } else {
            upcomingCount += 1;
            if (nextUpcomingDueAt === null || effectiveDueAt < nextUpcomingDueAt) {
                nextUpcomingDueAt = effectiveDueAt;
            }
        }
    }

    const dueCount = dueLasaIds.size;
    const mistakesCount = mistakesQueue.length;
    const msUntilNextDue = nextUpcomingDueAt !== null ? Math.max(0, nextUpcomingDueAt - now) : null;
    const nextDueLabel = msUntilNextDue !== null ? formatCountdownDuration(msUntilNextDue) : null;

    let statusKind = "empty";
    let scheduleSummaryLine = "Complete Stage 1 or any drill to start your review schedule";

    if (dueCount > 0) {
        statusKind = "due_now";
        scheduleSummaryLine = `${dueCount} ${dueCount === 1 ? "pair" : "pairs"} ready for review now`;
    } else if (nextDueLabel) {
        statusKind = "scheduled_future";
        scheduleSummaryLine = `Next review due in ${nextDueLabel}`;
    }

    return {
        totalTrackedPairs,
        dueLasaIds,
        dueCount,
        mistakesCount,
        upcomingCount,
        nextUpcomingDueAt,
        msUntilNextDue,
        nextDueLabel,
        statusKind,
        scheduleSummaryLine,
        needsFastTick: Boolean(dueCount === 0 && msUntilNextDue !== null && msUntilNextDue <= 90_000)
    };
}

export function buildSmartRepairBadgeLabel({ mistakesCount = 0, dueCount = 0, totalTrackedPairs = 0 }) {
    if (mistakesCount > 0 && dueCount > 0) {
        return `${mistakesCount} Missed · ${dueCount} Ready to Review`;
    }
    if (dueCount > 0) {
        return `${dueCount} ${dueCount === 1 ? "Pair" : "Pairs"} Ready to Review`;
    }
    if (mistakesCount > 0) {
        return `${mistakesCount} Missed ${mistakesCount === 1 ? "Question" : "Questions"}`;
    }
    if (totalTrackedPairs > 0) {
        return "All Caught Up · +10 💎";
    }
    return "Build Your Review Queue · +10 💎";
}

export function buildSmartRepairInfoTerms(snapshot) {
    const dueCount = snapshot?.dueCount || 0;
    const nextDueLabel = snapshot?.nextDueLabel || null;
    const pairWord = dueCount === 1 ? "pair" : "pairs";

    let scheduleSummary = "No pairs scheduled yet. Finish Stage 1 or any drill to start.";
    if (dueCount > 0 && nextDueLabel) {
        scheduleSummary = `${dueCount} ${pairWord} ready now. Next scheduled review in ${nextDueLabel}.`;
    } else if (dueCount > 0) {
        scheduleSummary = `${dueCount} ${pairWord} ready for review now (including missed pairs).`;
    } else if (nextDueLabel) {
        scheduleSummary = `All caught up! Next scheduled review in ${nextDueLabel}.`;
    }

    return [
        {
            id: "smart-repair-missed",
            title: "Missed Questions",
            summary: "Answer a missed question right 1 time to clear it and restart its spaced review."
        },
        {
            id: "smart-repair-due",
            title: "Ready to Review",
            summary: "Pairs return after 1 day, 3 days, and 7 days (Mastered). Missed pairs are ready right away and stay first until reviewed."
        },
        {
            id: "smart-repair-schedule",
            title: "Your Live Schedule",
            summary: scheduleSummary
        }
    ];
}

export function buildDailyReviewCopy({ dueCount = 0, completedToday = false }) {
    if (completedToday) {
        return {
            badgeText: "Completed for Today",
            descriptionText: "Today's Short Daily Review is done! Come back tomorrow or pick another drill below."
        };
    }

    if (dueCount > 0) {
        const pairWord = dueCount === 1 ? "pair" : "pairs";
        return {
            badgeText: `5-Question Quick Session · ${dueCount} Ready`,
            descriptionText: `Quick 5-question sample from your ${dueCount} ready ${pairWord} (~1 min) — no Hearts lost.`
        };
    }

    return {
        badgeText: "5-Question Quick Session · +10 💎",
        descriptionText: "Quick 5-question check on Tall Man spellings and look-alike pairs (~1 min) — no Hearts lost."
    };
}

export function buildRapidReflexCopy(bestScore = 0) {
    const safeBest = Math.max(0, Number(bestScore) || 0);
    return {
        badgeText: safeBest > 0
            ? `60-Second Drill · Best: ${safeBest}`
            : "60-Second Timed Drill · Accuracy Bonus",
        descriptionText: "Answer as many Tall Man and look-alike checks as you can in 60 seconds. Consecutive right answers earn up to 4× points.",
        ctaText: "START 60-SECOND DRILL"
    };
}

/**
 * Extracts a normalized LASA pair ID for a queued mistake question ID using an optional
 * curriculum question lookup map and known drill prefixes (e.g. "reflex_lasa_01").
 */
export function resolveMistakePairId(questionId, questionToLasaMap = null) {
    const key = String(questionId || "").trim();
    if (!key) return null;

    if (questionToLasaMap && typeof questionToLasaMap.get === "function") {
        const mapped = questionToLasaMap.get(key);
        if (mapped) return normalizePairId(mapped);
    }

    const match = key.match(/lasa[_-]\d+/i);
    if (match) return normalizePairId(match[0]);

    return null;
}

/**
 * Computes missed-question and ready-pair counts restricted to the currently chosen Smart Repair scope.
 */
export function computeScopedSmartRepairStats({
    scopedPairs = [],
    user = null,
    questionToLasaMap = null,
    isAllUnlocked = true,
    now = Date.now()
}) {
    const snapshot = computePracticeScheduleSnapshot(user, now);
    const scopedPairIds = new Set(
        (Array.isArray(scopedPairs) ? scopedPairs : [])
            .map((pair) => normalizePairId(pair?.id || pair?.lasaId))
            .filter(Boolean)
    );

    if (isAllUnlocked) {
        return {
            scopedPairCount: scopedPairIds.size,
            scopedDueCount: snapshot.dueCount,
            scopedMistakesCount: snapshot.mistakesCount,
            scopedHasPriorityItems: snapshot.dueCount > 0 || snapshot.mistakesCount > 0
        };
    }

    let scopedDueCount = 0;
    for (const pairId of scopedPairIds) {
        if (snapshot.dueLasaIds.has(pairId)) {
            scopedDueCount += 1;
        }
    }

    const mistakesQueue = Array.isArray(user?.mistakes_queue) ? user.mistakes_queue : [];
    let scopedMistakesCount = 0;
    for (const qId of mistakesQueue) {
        const pairId = resolveMistakePairId(qId, questionToLasaMap);
        if (pairId && scopedPairIds.has(pairId)) {
            scopedMistakesCount += 1;
        }
    }

    return {
        scopedPairCount: scopedPairIds.size,
        scopedDueCount,
        scopedMistakesCount,
        scopedHasPriorityItems: scopedDueCount > 0 || scopedMistakesCount > 0
    };
}

/**
 * Builds the /lesson/practice launch route.
 * Practice Pair Preview strictly defaults to OFF unless explicitly enabled for this session.
 */
export function buildPracticeLaunchRoute({
    mode = "smart",
    zone = "all",
    stage = "all",
    pairPreview = false
} = {}) {
    const params = new URLSearchParams({ mode: String(mode || "smart") });
    if (zone && zone !== "all") params.set("zone", String(zone));
    if (stage && stage !== "all") params.set("stage", String(stage));
    if (pairPreview === true) params.set("pairPreview", "1");
    return `/lesson/practice?${params.toString()}`;
}

/**
 * Resolves whether Practice Pair Preview was explicitly requested for the current session.
 * Always defaults to false (OFF) for retrieval practice when omitted or "0".
 */
export function isPracticePairPreviewRequested(searchParams) {
    if (!searchParams) return false;
    if (typeof searchParams.get === "function") {
        return searchParams.get("pairPreview") === "1";
    }
    const parsed = new URLSearchParams(String(searchParams));
    return parsed.get("pairPreview") === "1";
}
