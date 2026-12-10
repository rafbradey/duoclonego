import assert from "node:assert/strict";
import {
    buildDailyReviewCopy,
    buildPracticeLaunchRoute,
    buildRapidReflexCopy,
    buildSmartRepairBadgeLabel,
    buildSmartRepairInfoTerms,
    computePracticeScheduleSnapshot,
    computeScopedSmartRepairStats,
    formatCountdownDuration,
    isPracticePairPreviewRequested,
    resolveMistakePairId
} from "../src/utils/practiceScheduleUtils.js";

const NOW = 1_750_000_000_000;
const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;

// 1. Countdown duration formatting
assert.equal(formatCountdownDuration(0), "now");
assert.equal(formatCountdownDuration(-5000), "now");
assert.equal(formatCountdownDuration(42_000), "42s");
assert.equal(formatCountdownDuration(14 * MIN + 20_000), "14m");
assert.equal(formatCountdownDuration(3 * HOUR + 42 * MIN), "03h 42m");
assert.equal(formatCountdownDuration(53 * HOUR), "2d 05h");

// 2. Brand-new learner (0 mistakes, 0 SRS records)
const emptySnap = computePracticeScheduleSnapshot({ srs_records: {}, mistakes_queue: [] }, NOW);
assert.equal(emptySnap.dueCount, 0);
assert.equal(emptySnap.mistakesCount, 0);
assert.equal(emptySnap.statusKind, "empty");
assert.equal(emptySnap.nextUpcomingDueAt, null);
assert.equal(emptySnap.needsFastTick, false);
assert.equal(
    buildSmartRepairBadgeLabel(emptySnap),
    "Build Your Review Queue · +10 💎"
);

// 3. All caught up with future scheduled review (0 due, 0 missed, future nextReviewDue)
const futureUser = {
    mistakes_queue: [],
    srs_records: {
        lasa_01: { stage: 1, nextReviewDue: NOW + 3 * HOUR + 42 * MIN },
        lasa_02: { stage: 2, nextReviewDue: NOW + 50 * HOUR }
    }
};
const futureSnap = computePracticeScheduleSnapshot(futureUser, NOW);
assert.equal(futureSnap.dueCount, 0);
assert.equal(futureSnap.totalTrackedPairs, 2);
assert.equal(futureSnap.statusKind, "scheduled_future");
assert.equal(futureSnap.nextDueLabel, "03h 42m");
assert.equal(futureSnap.scheduleSummaryLine, "Next review due in 03h 42m");
assert.equal(buildSmartRepairBadgeLabel(futureSnap), "All Caught Up · +10 💎");

// Fast-tick triggers under 90s remaining
const soonSnap = computePracticeScheduleSnapshot(
    { srs_records: { lasa_01: { stage: 1, nextReviewDue: NOW + 45_000 } }, mistakes_queue: [] },
    NOW
);
assert.equal(soonSnap.needsFastTick, true);
assert.equal(soonSnap.scheduleSummaryLine, "Next review due in 45s");

// 4. Active missed + due pairs + upcoming review
const activeUser = {
    mistakes_queue: ["q_z1_s1_1", "reflex_lasa_02"],
    srs_records: {
        lasa_01: { stage: 0, nextReviewDue: NOW - 10_000 },
        "lasa-02": { stage: 0, nextReviewDue: NOW - 5_000 },
        lasa_03: { stage: 1, nextReviewDue: NOW + 2 * HOUR + 15 * MIN }
    }
};
const activeSnap = computePracticeScheduleSnapshot(activeUser, NOW);
assert.equal(activeSnap.dueCount, 2);
assert.equal(activeSnap.mistakesCount, 2);
assert.equal(activeSnap.statusKind, "due_now");
assert.equal(activeSnap.scheduleSummaryLine, "2 pairs ready for review now");
assert.equal(buildSmartRepairBadgeLabel(activeSnap), "2 Missed · 2 Ready to Review");

const infoTerms = buildSmartRepairInfoTerms(activeSnap);
assert.equal(infoTerms.length, 3);
assert.match(infoTerms[0].summary, /1 time/);
assert.match(infoTerms[1].summary, /1 day, 3 days, and 7 days/);
assert.match(infoTerms[2].summary, /2 pairs ready now/);
assert.match(infoTerms[2].summary, /02h 15m/);
for (const entry of infoTerms) {
    assert.ok(entry.summary.length <= 140, `Expected concise popover copy (<=140 chars), got ${entry.summary.length}`);
}

// 5. Scoped breakdown math
const qMap = new Map([["q_z1_s1_1", "lasa_01"]]);
assert.equal(resolveMistakePairId("q_z1_s1_1", qMap), "lasa_01");
assert.equal(resolveMistakePairId("reflex_lasa_02", qMap), "lasa_02");

const scopedStats = computeScopedSmartRepairStats({
    scopedPairs: [{ id: "lasa_01" }, { id: "lasa_03" }],
    user: activeUser,
    questionToLasaMap: qMap,
    isAllUnlocked: false,
    now: NOW
});
assert.equal(scopedStats.scopedPairCount, 2);
assert.equal(scopedStats.scopedDueCount, 1);
assert.equal(scopedStats.scopedMistakesCount, 1);
assert.equal(scopedStats.scopedHasPriorityItems, true);

// 6. Plain-language copy guards (zero arcade buzzwords / no daily contradiction)
const dailyDue = buildDailyReviewCopy({ dueCount: 15, completedToday: false });
assert.equal(dailyDue.badgeText, "5-Question Quick Session · 15 Ready");
assert.match(dailyDue.descriptionText, /5-question sample from your 15 ready pairs/i);

const reflexDefault = buildRapidReflexCopy(0);
assert.equal(reflexDefault.badgeText, "60-Second Timed Drill · Accuracy Bonus");
assert.doesNotMatch(reflexDefault.badgeText, /streak|combo/i);
assert.doesNotMatch(reflexDefault.descriptionText, /combo|chimes/i);

const reflexBest = buildRapidReflexCopy(180);
assert.equal(reflexBest.badgeText, "60-Second Drill · Best: 180");

// 7. Practice Pair Preview defaults strictly to OFF unless explicitly opted in
assert.equal(buildPracticeLaunchRoute({ mode: "daily" }), "/lesson/practice?mode=daily");
assert.equal(buildPracticeLaunchRoute({ mode: "daily", pairPreview: false }), "/lesson/practice?mode=daily");
assert.equal(buildPracticeLaunchRoute({ mode: "daily", pairPreview: true }), "/lesson/practice?mode=daily&pairPreview=1");
assert.equal(
    buildPracticeLaunchRoute({ mode: "smart", zone: "2", stage: "3", pairPreview: false }),
    "/lesson/practice?mode=smart&zone=2&stage=3"
);
assert.equal(
    buildPracticeLaunchRoute({ mode: "smart", zone: "2", stage: "3", pairPreview: true }),
    "/lesson/practice?mode=smart&zone=2&stage=3&pairPreview=1"
);
assert.equal(isPracticePairPreviewRequested(new URLSearchParams("mode=smart")), false);
assert.equal(isPracticePairPreviewRequested(new URLSearchParams("mode=smart&pairPreview=0")), false);
assert.equal(isPracticePairPreviewRequested(new URLSearchParams("mode=smart&pairPreview=1")), true);
assert.equal(isPracticePairPreviewRequested(new URLSearchParams("mode=daily&pairPreview=1")), true);

console.log("PASS: testPracticeHubCopyAndSchedule (all assertions passed)");
