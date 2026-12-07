import { allUnits } from "../data/levels/index.js";
import { getUnitMasteryStatus } from "./lessonService.js";
import { getMasteredPairsCount } from "./userService.js";
import { getLocalTodayDate } from "./streakService.js";

/**
 * Checks if a quest reward key has already been claimed via claimed_quests or reward_transactions.
 * @param {Object|null} user
 * @param {string} rewardKey
 * @returns {boolean}
 */
export function isRewardClaimed(user, rewardKey) {
    if (!user || !rewardKey) return false;
    const claimedList = Array.isArray(user.claimed_quests) ? user.claimed_quests : [];
    if (claimedList.includes(rewardKey)) return true;

    const txList = Array.isArray(user.reward_transactions) ? user.reward_transactions : [];
    return txList.some((tx) => tx && tx.rewardKey === rewardKey);
}

function isStageCompleted(user, levelId) {
    if (!user || !Array.isArray(user.completed_lessons) || !levelId) return false;
    const clean = String(levelId);
    const legacy = clean.replace(/^level_/, "lesson_");
    const modern = clean.replace(/^lesson_/, "level_");
    return (
        user.completed_lessons.includes(clean) ||
        user.completed_lessons.includes(legacy) ||
        user.completed_lessons.includes(modern)
    );
}

function buildQuest({
    id,
    rewardKey,
    category,
    sourceType,
    title,
    desc,
    iconName,
    colorClass,
    current,
    target,
    diamondsReward,
    xpReward,
    actionRoute = "/learn",
    actionLabel = "Go",
    user
}) {
    const safeTarget = Math.max(1, Number(target) || 1);
    const safeCurrent = Math.min(safeTarget, Math.max(0, Number(current) || 0));
    const percentage = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
    const isCompleted = safeCurrent >= safeTarget;
    const isClaimed = isRewardClaimed(user, rewardKey);

    return {
        id,
        rewardKey,
        category,
        sourceType,
        title,
        desc,
        iconName,
        colorClass,
        current: safeCurrent,
        target: safeTarget,
        percentage,
        isCompleted,
        isClaimed,
        canClaim: isCompleted && !isClaimed,
        diamondsReward: Number(diamondsReward) || 0,
        xpReward: Number(xpReward) || 0,
        actionRoute,
        actionLabel
    };
}

/**
 * 1. Progression Quests — directly tied to the 4 curriculum units and 24 stages.
 */
export function getProgressionQuests(user) {
    const unit1 = allUnits[0];
    const unit2 = allUnits[1];
    const unit3 = allUnits[2];
    const unit4 = allUnits[3];

    const u1FirstThree = (unit1?.normalLevels || []).slice(0, 3);
    const u1FirstThreeDone = u1FirstThree.filter((lvl) => isStageCompleted(user, lvl.id)).length;
    const u1Mastery = getUnitMasteryStatus(unit1, user);

    const u2FirstThree = (unit2?.normalLevels || []).slice(0, 3);
    const u2FirstThreeDone = u2FirstThree.filter((lvl) => isStageCompleted(user, lvl.id)).length;
    const u2Mastery = getUnitMasteryStatus(unit2, user);

    const u3Mastery = getUnitMasteryStatus(unit3, user);
    const u4Mastery = getUnitMasteryStatus(unit4, user);

    return [
        buildQuest({
            id: "prog_u1_stages_1_3",
            rewardKey: "prog:prog_u1_stages_1_3",
            category: "progression",
            sourceType: "quest_progression",
            title: "Storage Foundations",
            desc: "Clear Stages 1–3 in Zone 1: Storage.",
            iconName: "BookOpen",
            colorClass: "color-green",
            current: u1FirstThreeDone,
            target: 3,
            diamondsReward: 25,
            xpReward: 20,
            actionRoute: "/learn#level_001",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "prog_u1_mastery",
            rewardKey: "prog:prog_u1_mastery",
            category: "progression",
            sourceType: "quest_progression",
            title: "Storage Platinum Mastery",
            desc: "Earn Platinum on all 6 stages in Zone 1: Storage (24/24).",
            iconName: "Crown",
            colorClass: "color-yellow",
            current: u1Mastery.earnedStars,
            target: u1Mastery.maxStars || 24,
            diamondsReward: 75,
            xpReward: 50,
            actionRoute: "/learn#level_001",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "prog_u2_stages_1_3",
            rewardKey: "prog:prog_u2_stages_1_3",
            category: "progression",
            sourceType: "quest_progression",
            title: "Shelving Precision",
            desc: "Clear Stages 1–3 in Zone 2: Shelving.",
            iconName: "Layers",
            colorClass: "color-blue",
            current: u2FirstThreeDone,
            target: 3,
            diamondsReward: 30,
            xpReward: 25,
            actionRoute: "/learn#level_007",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "prog_u2_mastery",
            rewardKey: "prog:prog_u2_mastery",
            category: "progression",
            sourceType: "quest_progression",
            title: "Shelving Platinum Mastery",
            desc: "Earn Platinum on all 6 stages in Zone 2: Shelving (24/24).",
            iconName: "Crown",
            colorClass: "color-yellow",
            current: u2Mastery.earnedStars,
            target: u2Mastery.maxStars || 24,
            diamondsReward: 80,
            xpReward: 50,
            actionRoute: "/learn#level_007",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "prog_u3_mastery",
            rewardKey: "prog:prog_u3_mastery",
            category: "progression",
            sourceType: "quest_progression",
            title: "Prescription Counter Mastery",
            desc: "Earn Platinum on all 6 stages in Zone 3: Prescription Counter (24/24).",
            iconName: "ShieldAlert",
            colorClass: "color-mint",
            current: u3Mastery.earnedStars,
            target: u3Mastery.maxStars || 24,
            diamondsReward: 90,
            xpReward: 60,
            actionRoute: "/learn#level_013",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "prog_u4_mastery",
            rewardKey: "prog:prog_u4_mastery",
            category: "progression",
            sourceType: "quest_progression",
            title: "Counseling Booth Mastery",
            desc: "Earn Platinum on all 6 stages in Zone 4: Counseling Booth (24/24).",
            iconName: "Trophy",
            colorClass: "color-yellow",
            current: u4Mastery.earnedStars,
            target: u4Mastery.maxStars || 24,
            diamondsReward: 100,
            xpReward: 75,
            actionRoute: "/learn#level_019",
            actionLabel: "Go",
            user
        })
    ];
}

/**
 * 2. Daily Quests — strictly scoped to today's local calendar date via user.daily_activity[YYYY-MM-DD].
 */
export function getDailyQuests(user, today = getLocalTodayDate()) {
    const todayStats = user?.daily_activity?.[today] || {
        lessonsCompleted: 0,
        practiceSessions: 0,
        xpEarned: 0,
        npcsAssisted: 0
    };

    return [
        buildQuest({
            id: "daily_lesson",
            rewardKey: `${today}:daily_lesson`,
            category: "daily",
            sourceType: "quest_daily",
            title: "Daily Focus",
            desc: "Clear any 1 map stage today.",
            iconName: "BookOpen",
            colorClass: "color-green",
            current: todayStats.lessonsCompleted || 0,
            target: 1,
            diamondsReward: 10,
            xpReward: 15,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "daily_practice",
            rewardKey: `${today}:daily_practice`,
            category: "daily",
            sourceType: "quest_daily",
            title: "Daily Practice Drill",
            desc: "Finish 1 Practice Hub drill today.",
            iconName: "Target",
            colorClass: "color-blue",
            current: todayStats.practiceSessions || 0,
            target: 1,
            diamondsReward: 15,
            xpReward: 20,
            actionRoute: "/practice",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "daily_xp",
            rewardKey: `${today}:daily_xp`,
            category: "daily",
            sourceType: "quest_daily",
            title: "XP Power Goal",
            desc: "Earn at least 30 XP today.",
            iconName: "Energy",
            colorClass: "color-mint",
            current: todayStats.xpEarned || 0,
            target: 30,
            diamondsReward: 20,
            xpReward: 25,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        })
    ];
}

/**
 * 3. Global One-Time Achievements — cumulative career goals with single-claim diamond bounties.
 */
export function getGlobalQuests(user) {
    const starValues = allUnits.flatMap((unit) => unit.levels).map((level) => {
        const value = Number(user?.level_stars?.[level.id]);
        return Number.isFinite(value) ? Math.min(4, Math.max(0, value)) : 0;
    });
    const totalStars = starValues.reduce((sum, s) => sum + s, 0);
    const platinumCount = starValues.filter((s) => s === 4).length;
    const npcsAssisted = Array.isArray(user?.completed_npcs) ? new Set(user.completed_npcs.filter((id) => typeof id === "string")).size : 0;
    const srsMastered = getMasteredPairsCount(user);

    return [
        buildQuest({
            id: "global_stars_20",
            rewardKey: "global:global_stars_20",
            category: "global",
            sourceType: "quest_global",
            title: "Rising Star",
            desc: "Collect 20 total stars across all pharmacy zones.",
            iconName: "Star",
            colorClass: "color-yellow",
            current: totalStars,
            target: 20,
            diamondsReward: 50,
            xpReward: 30,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "global_platinum_5",
            rewardKey: "global:global_platinum_5",
            category: "global",
            sourceType: "quest_global",
            title: "Flawless Dispenser",
            desc: "Score a flawless Platinum run (0 errors) in 5 stages.",
            iconName: "Sparkles",
            colorClass: "color-blue",
            current: platinumCount,
            target: 5,
            diamondsReward: 75,
            xpReward: 50,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "global_npc_3",
            rewardKey: "global:global_npc_3",
            category: "global",
            sourceType: "quest_global",
            title: "Clinical Collaborator",
            desc: "Help 3 colleagues or patients at map checkpoints.",
            iconName: "Users",
            colorClass: "color-mint",
            current: npcsAssisted,
            target: 3,
            diamondsReward: 60,
            xpReward: 40,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "global_srs_10",
            rewardKey: "global:global_srs_10",
            category: "global",
            sourceType: "quest_global",
            title: "Retention Specialist",
            desc: "Reach Mastered status on 10 confusable drug pairs.",
            iconName: "Brain",
            colorClass: "color-green",
            current: srsMastered,
            target: 10,
            diamondsReward: 60,
            xpReward: 40,
            actionRoute: "/practice?mode=due",
            actionLabel: "Go",
            user
        }),
        buildQuest({
            id: "global_stars_48",
            rewardKey: "global:global_stars_48",
            category: "global",
            sourceType: "quest_global",
            title: "Halfway Master",
            desc: "Collect 48 total stars across your pharmacy rotation.",
            iconName: "Crown",
            colorClass: "color-yellow",
            current: totalStars,
            target: 48,
            diamondsReward: 100,
            xpReward: 60,
            actionRoute: "/learn",
            actionLabel: "Go",
            user
        })
    ];
}

/**
 * Evaluates all 3 quest tiers for the user.
 */
export function getAllQuests(user, today = getLocalTodayDate()) {
    const progression = getProgressionQuests(user);
    const daily = getDailyQuests(user, today);
    const global = getGlobalQuests(user);
    const all = [...progression, ...daily, ...global];
    const claimableCount = all.filter((q) => q.canClaim).length;

    return {
        progression,
        daily,
        global,
        all,
        claimableCount
    };
}

/**
 * Selects up to `limit` highest-priority quests for the Persistent HUD:
 * 1) Claimable quests first
 * 2) Next active Progression quest
 * 3) Next active Daily quest
 * 4) Next active Global quest
 * 5) Fill remaining slots with unclaimed or recently claimed quests
 */
export function getHudActiveQuests(user, limit = 3, today = getLocalTodayDate()) {
    const { progression, daily, global, all } = getAllQuests(user, today);
    const picked = [];
    const seen = new Set();

    const addIfRoom = (q) => {
        if (!q || seen.has(q.id) || picked.length >= limit) return;
        seen.add(q.id);
        picked.push(q);
    };

    // 1. Claimable quests first
    all.filter((q) => q.canClaim).forEach(addIfRoom);

    // 2. Next active progression quest
    addIfRoom(progression.find((q) => !q.isClaimed));

    // 3. Next active daily quest
    addIfRoom(daily.find((q) => !q.isClaimed));

    // 4. Next active global quest
    addIfRoom(global.find((q) => !q.isClaimed));

    // 5. Fill any remaining slots with unclaimed quests, then completed/claimed quests
    all.filter((q) => !q.isClaimed).forEach(addIfRoom);
    all.forEach(addIfRoom);

    return picked;
}
