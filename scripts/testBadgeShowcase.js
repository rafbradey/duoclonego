import assert from "node:assert/strict";
import { normalizePerformanceStats } from "../src/services/analyticsService.js";
import { getShowcasedBadges, MAX_SHOWCASE_BADGES } from "../src/services/badgeService.js";

// 1. Brand-new learner with 0 unlocked badges
const emptyUser = {
    completed_lessons: [],
    srs_records: {},
    practice_sessions_completed: 0,
    mistakes_queue: [],
    performance_stats: normalizePerformanceStats(null)
};
const emptyShowcase = getShowcasedBadges(emptyUser);
assert.equal(emptyShowcase.unlockedCount, 0);
assert.equal(emptyShowcase.showcasedBadges.length, 0);
assert.equal(emptyShowcase.isAutoFeatured, false);
assert.equal(emptyShowcase.maxSlots, MAX_SHOWCASE_BADGES);

// 2. Learner with 4 unlocked badges (bronze, silver, gold) before manual customization -> auto-features top 3 by tier
const masteredSrs = Object.fromEntries(
    Array.from({ length: 16 }, (_, i) => [`lasa_${String(i + 1).padStart(3, "0")}`, { stage: 3 }])
);
const progressedUser = {
    completed_lessons: ["level_001", "level_002", "level_003", "level_004", "level_005", "level_006"],
    srs_records: masteredSrs,
    practice_sessions_completed: 4,
    mistakes_queue: [],
    performance_stats: normalizePerformanceStats(null)
};
const autoShowcase = getShowcasedBadges(progressedUser);
assert.ok(autoShowcase.unlockedCount >= 4, `Expected >=4 unlocked badges, got ${autoShowcase.unlockedCount}`);
assert.equal(autoShowcase.showcasedBadges.length, 3);
assert.equal(autoShowcase.isAutoFeatured, true);
assert.equal(autoShowcase.showcasedBadges[0].tier, "gold", "Highest unlocked tier should lead auto-featured showcase");

// 3. Custom pinned badges preserve exact user ordering, cap at 3, and ignore locked/invalid IDs
const customStats = normalizePerformanceStats({
    pinned_badges: ["badge_tall_man_first", "badge_lasa_grandmaster", "badge_remediation_hero", "badge_srs_scholar", "badge_tall_man_first"],
    pinned_badges_customized: true
});
assert.deepEqual(customStats.pinned_badges, [
    "badge_tall_man_first",
    "badge_lasa_grandmaster",
    "badge_remediation_hero"
]);
assert.equal(customStats.pinned_badges_customized, true);

const customShowcase = getShowcasedBadges({
    ...progressedUser,
    performance_stats: customStats
});
assert.equal(customShowcase.isAutoFeatured, false);
assert.equal(customShowcase.isCustomized, true);
// badge_lasa_grandmaster is locked for progressedUser, so only the 2 valid unlocked pinned badges show in exact order
assert.deepEqual(customShowcase.effectiveIds, ["badge_tall_man_first", "badge_remediation_hero"]);

// 4. Explicitly unpinning all badges respects learner preference instead of re-auto-featuring
const clearedShowcase = getShowcasedBadges({
    ...progressedUser,
    performance_stats: normalizePerformanceStats({
        pinned_badges: [],
        pinned_badges_customized: true
    })
});
assert.equal(clearedShowcase.showcasedBadges.length, 0);
assert.equal(clearedShowcase.isAutoFeatured, false);
assert.equal(clearedShowcase.isCustomized, true);

console.log("PASS: testBadgeShowcase (all 4 assertion suites passed)");
