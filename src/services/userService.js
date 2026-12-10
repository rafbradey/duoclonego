import { getLevelProgress } from "./levelingService.js";
import { getAvatarById, getEmblemById, getPillyCostumeById, getProfileBorderById, PILLY_COSTUMES_CATALOG, PROFILE_BORDERS_CATALOG } from "../data/customizations.js";
import { normalizePerformanceStats, CHALLENGE_DRIVERS } from "./analyticsService.js";
export { classifyQuestionDriver } from "./analyticsService.js";
import { getNpcCaseById } from "./npcService.js";
import { getShowcasedBadges, getUserBadges, MAX_SHOWCASE_BADGES } from "./badgeService.js";
import { supabase, isSupabaseConfigured } from "./supabaseClient.js";
import { onAuthStateChange } from "./authService.js";
import { setAdminZonePreviewEnabled } from "./adminPreviewService.js";
import {
    evaluateStreakOnLogin,
    calculateStreakOnActivity,
    getLocalTodayDate
} from "./streakService.js";
import { validateProfileDraft } from "./profileValidation.js";
import initialUserData from "../data/user.json" with { type: "json" };

export const SRS_INTERVALS = {
    0: 0,                           // Stage 0: Due immediately (learning / unredeemed mistake)
    1: 24 * 60 * 60 * 1000,         // Stage 1: 24 hours (1 day)
    2: 72 * 60 * 60 * 1000,         // Stage 2: 72 hours (3 days)
    3: 7 * 24 * 60 * 60 * 1000     // Stage 3: 7 days (Mastered)
};

export const MAX_HEARTS = 5;

export const ERROR_STAR_THRESHOLDS = {
    PLATINUM: 0,    // 0 Errors (100% Zero-Defect Precision) (Landers et al., 2021; ISMP, 2023)
    THREE_STARS: 1, // 1 Error (Mastery: allows 1 slip in micro-learning drills)
    TWO_STARS: 2,   // 2 Errors (Proficient)
    ONE_STAR: 3     // 3 Errors (Competent / Baseline Passing)
    // 4+ Errors: 0 Stars (Needs Practice / Below Clinical Competency)
};

export const STAR_THRESHOLDS = {
    PLATINUM: 100,
    THREE_STARS: 90,
    TWO_STARS: 80,
    ONE_STAR: 70
};

export const STAR_BOUNTIES = {
    4: 65, // Platinum (0 Errors: 50 base + 15 Platinum Bonus)
    3: 50, // 3 Gold Stars (1 Error: 50 💎)
    2: 30, // 2 Gold Stars (2 Errors: 30 💎)
    1: 15, // 1 Gold Star (3 Errors: 15 💎)
    0: 0   // 0 Stars (4+ Errors: 0 💎)
};

/**
 * Calculates stars earned and diamond bounty delta based on error count (or percentage accuracy).
 * Solves the micro-learning granularity issue where 1 mistake in a 5-question quiz would jump past 3 stars:
 * - 0 Errors: 4 Stars (Platinum Flawless Precision · 65 💎)
 * - 1 Error: 3 Gold Stars (Mastery · 50 💎)
 * - 2 Errors: 2 Gold Stars (Proficient · 30 💎)
 * - 3 Errors: 1 Gold Star (Competent · 15 💎)
 * - 4+ Errors: 0 Stars (Needs Practice · 0 💎)
 */
export function calculateLevelStarsAndBounty(
    accuracy,
    levelId,
    claimedBounties = {},
    existingStars = {},
    sessionMeta = null
) {
    let starsEarned;
    let isPlatinum = false;

    let errorCount = null;
    if (sessionMeta && typeof sessionMeta.errors === "number") {
        errorCount = sessionMeta.errors;
    } else if (sessionMeta && typeof sessionMeta.totalQuestions === "number" && typeof sessionMeta.correctCount === "number") {
        errorCount = Math.max(0, sessionMeta.totalQuestions - sessionMeta.correctCount);
    }

    if (errorCount !== null) {
        if (errorCount === 0 && (sessionMeta?.totalQuestions ?? 1) > 0) {
            starsEarned = 4;
            isPlatinum = true;
        } else if (errorCount === 1) {
            starsEarned = 3;
        } else if (errorCount === 2) {
            starsEarned = 2;
        } else if (errorCount === 3 && (sessionMeta?.correctCount ?? 1) > 0) {
            starsEarned = 1;
        } else {
            starsEarned = 0;
        }
    } else {
        // Fallback percentage mapping when errors are not explicitly passed
        if (accuracy >= 100) {
            starsEarned = 4;
            isPlatinum = true;
        } else if (accuracy >= 80) { // e.g. 1 error in 5-6 questions (80% - 83.3%)
            starsEarned = 3;
        } else if (accuracy >= 60) { // e.g. 2 errors in 5-6 questions (60% - 66.7%)
            starsEarned = 2;
        } else if (accuracy >= 40) { // e.g. 3 errors in 5-6 questions (40% - 50%)
            starsEarned = 1;
        } else {
            starsEarned = 0;
        }
    }

    const currentBestStars = existingStars?.[levelId] || 0;
    const newBestStars = Math.max(currentBestStars, starsEarned);

    const targetBounty = STAR_BOUNTIES[starsEarned] ?? 0;
    const alreadyClaimed = claimedBounties?.[levelId] || 0;
    const bountyDelta = Math.max(0, targetBounty - alreadyClaimed);
    const newClaimedTotal = Math.max(alreadyClaimed, targetBounty);

    return {
        starsEarned,
        isPlatinum,
        newBestStars,
        targetBounty,
        alreadyClaimed,
        bountyDelta,
        newClaimedTotal,
        isCapped: alreadyClaimed >= 65
    };
}

/**
 * Keeps only the most recent 14 YYYY-MM-DD entries in daily_activity to prevent unbounded growth.
 */
function pruneDailyActivity(activityMap) {
    if (!activityMap || typeof activityMap !== "object" || Array.isArray(activityMap)) return {};
    const keys = Object.keys(activityMap).filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)).sort();
    const kept = {};
    keys.slice(-14).forEach((k) => {
        const stats = activityMap[k];
        const entry = Object.fromEntries(["lessonsCompleted", "practiceSessions", "xpEarned", "npcsAssisted"].map((field) => {
            const value = Number(stats?.[field]);
            return [field, Number.isFinite(value) ? Math.max(0, value) : 0];
        }));
        if (stats?.dailyReviewCompleted) {
            entry.dailyReviewCompleted = true;
        }
        if (stats?.frozen) {
            entry.frozen = true;
        }
        kept[k] = entry;
    });
    return kept;
}

export function isDailyReviewCompletedToday(user, today = getLocalTodayDate()) {
    if (!user) return false;
    if (user?.daily_activity?.[today]?.dailyReviewCompleted) return true;
    if (typeof localStorage !== "undefined" && user.id) {
        try {
            return localStorage.getItem(`lasa_daily_review_done_${user.id}_${today}`) === "true";
        } catch {
            return false;
        }
    }
    return false;
}

export const SHOP_LOCK_TOOLTIP = "Complete Stage 1 and earn your first Diamond to unlock the Shop";

function normalizeOptionalString(value) {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function normalizePlainBirthday(value) {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export function hasCompletedStage1(user) {
    return Boolean(
        Array.isArray(user?.completed_lessons)
        && user.completed_lessons.some((id) => String(id).replace(/^lesson_/, "level_") === "level_001")
    );
}

export function getEarnedDiamondsCount(user) {
    if (!user) return 0;
    const explicitEarned = Math.max(0, Number(user.earned_diamonds) || 0);
    const bountiesEarned = Object.values(user.level_bounties_claimed || {})
        .reduce((sum, val) => sum + Math.max(0, Number(val) || 0), 0);
    const txEarned = (Array.isArray(user.reward_transactions) ? user.reward_transactions : [])
        .reduce((sum, tx) => sum + Math.max(0, Number(tx?.diamondsAwarded ?? tx?.diamonds_awarded) || 0), 0);
    const starImpliedEarned = Object.entries(user.level_stars || {})
        .reduce((sum, [, stars]) => sum + (STAR_BOUNTIES[Math.min(4, Math.max(0, Number(stars) || 0))] || 0), 0);
    return Math.max(explicitEarned, bountiesEarned + txEarned, starImpliedEarned);
}

export function isShopUnlocked(user) {
    return Boolean(user && hasCompletedStage1(user) && getEarnedDiamondsCount(user) > 0);
}

const PENDING_STREAK_EVENT_PREFIX = "lasa_pending_streak_event_";

function applyFrozenDatesToDailyActivity(dailyActivity, frozenDates = []) {
    if (!Array.isArray(frozenDates) || frozenDates.length === 0) {
        return dailyActivity && typeof dailyActivity === "object" ? dailyActivity : {};
    }
    const next = dailyActivity && typeof dailyActivity === "object" ? { ...dailyActivity } : {};
    for (const dateStr of frozenDates) {
        if (!dateStr) continue;
        next[dateStr] = {
            ...(next[dateStr] || {}),
            frozen: true
        };
    }
    return next;
}

function recordPendingStreakEvent(user, streakEval) {
    if (!user || !streakEval || (!streakEval.freezeConsumed && !streakEval.streakBroken)) return;
    const payload = {
        type: streakEval.freezeConsumed ? "freeze_protected" : "streak_broken",
        userId: user.id || "guest",
        previousStreak: streakEval.previousStreak ?? 0,
        currentStreak: streakEval.streak ?? 0,
        freezesConsumed: streakEval.freezesConsumedCount ?? 0,
        freezesRemaining: streakEval.streak_freeze_count ?? 0,
        frozenDates: Array.isArray(streakEval.frozenDates) ? streakEval.frozenDates : [],
        eventDate: getLocalTodayDate()
    };
    if (typeof window !== "undefined") {
        try {
            window.localStorage?.setItem(`${PENDING_STREAK_EVENT_PREFIX}${payload.userId}`, JSON.stringify(payload));
        } catch {
            // ignore storage errors
        }
        try {
            window.dispatchEvent(new CustomEvent("duoclongo:streak-event", { detail: payload }));
        } catch {
            // ignore event dispatch errors
        }
    }
}

export function peekPendingStreakEvent(userId) {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
        const raw = window.localStorage.getItem(`${PENDING_STREAK_EVENT_PREFIX}${userId || "guest"}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
}

export function clearPendingStreakEvent(userId) {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
        window.localStorage.removeItem(`${PENDING_STREAK_EVENT_PREFIX}${userId || "guest"}`);
    } catch {
        // ignore
    }
}

/**
 * Normalizes a user profile object, ensuring arrays and nested SRS dicts are properly typed.
 */
function normalizeUserData(raw) {
    if (!raw) return null;

    const seenGuides = normalizeSeenGuides(raw.seen_guides, raw.has_completed_onboarding);
    const leveling = getLevelProgress(raw.xp);
    const inventory = (catalog, value) => [...new Set([...catalog.filter((item) => item.isDefault || (item.milestoneOnly && leveling.level >= item.minLevel)).map((item) => item.id),
        ...(Array.isArray(value) ? value.filter((id) => catalog.some((item) => item.id === id && (!item.milestoneOnly || leveling.level >= item.minLevel))) : [])])];
    const costumes = inventory(PILLY_COSTUMES_CATALOG, raw.owned_pilly_costumes);
    const borders = inventory(PROFILE_BORDERS_CATALOG, raw.owned_borders);

    const firstName = normalizeOptionalString(raw.first_name);
    const lastName = normalizeOptionalString(raw.last_name);
    const birthday = normalizePlainBirthday(raw.birthday);
    const assignedForm = raw.assigned_form === "A" || raw.assigned_form === "B" ? raw.assigned_form : null;
    const preForm = ["A", "B", "C"].includes(raw.pre_form) ? raw.pre_form : null;
    const postForm = ["A", "B", "C"].includes(raw.post_form) ? raw.post_form : null;
    const classCode = normalizeOptionalString(raw.class_code);
    const combinedFullName = [firstName, lastName].filter(Boolean).join(" ").trim();
    const rawDisplayName = String(raw.display_name || "").trim();
    const displayName = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(rawDisplayName)
        ? "Learner"
        : (rawDisplayName || combinedFullName || raw.username || raw.email?.split("@")[0] || "Learner");

    return {
        id: raw.id,
        email: raw.email || "",
        username: raw.username || raw.email?.split("@")[0] || "learner",
        first_name: firstName,
        last_name: lastName,
        birthday,
        assigned_form: assignedForm,
        pre_form: preForm,
        post_form: postForm,
        class_code: classCode,
        display_name: displayName,
        role: raw.role === "admin" ? "admin" : "student",
        is_active: raw.is_active !== false,
        avatar: raw.avatar || "default_male",
        equipped_avatar: raw.equipped_avatar || raw.avatar || "default_male",
        level: leveling.level,
        hearts: typeof raw.hearts === "number" ? Math.min(MAX_HEARTS, Math.max(0, raw.hearts)) : MAX_HEARTS,
        streak: typeof raw.streak === "number" ? Math.max(0, raw.streak) : 0,
        xp: leveling.totalXp,
        diamonds: typeof raw.diamonds === "number" ? raw.diamonds : 1200,
        earned_diamonds: Math.max(0, Number(raw.earned_diamonds) || 0),
        streak_freeze_count: typeof raw.streak_freeze_count === "number" ? Math.max(0, raw.streak_freeze_count) : 0,
        last_active_date: raw.last_active_date || null,
        completed_lessons: Array.isArray(raw.completed_lessons) ? raw.completed_lessons : [],
        completed_npcs: Array.isArray(raw.completed_npcs) ? [...new Set(raw.completed_npcs.filter((id) => typeof id === "string"))] : [],
        completed_storyboards: Array.isArray(raw.completed_storyboards) ? raw.completed_storyboards : [],
        unlocked_badges: Array.isArray(raw.unlocked_badges) ? raw.unlocked_badges : [],
        mistakes_queue: Array.isArray(raw.mistakes_queue) ? raw.mistakes_queue : [],
        claimed_quests: Array.isArray(raw.claimed_quests) ? raw.claimed_quests : [],
        daily_activity: raw.daily_activity && typeof raw.daily_activity === "object"
            ? pruneDailyActivity(raw.daily_activity)
            : {},
        reward_transactions: Array.isArray(raw.reward_transactions) ? raw.reward_transactions : [],
        practice_sessions_completed: typeof raw.practice_sessions_completed === "number"
            ? raw.practice_sessions_completed
            : 0,
        srs_records: raw.srs_records && typeof raw.srs_records === "object" ? raw.srs_records : {},
        level_stars: raw.level_stars && typeof raw.level_stars === "object" ? raw.level_stars : {},
        level_bounties_claimed: raw.level_bounties_claimed && typeof raw.level_bounties_claimed === "object" ? raw.level_bounties_claimed : {},
        owned_themes: Array.isArray(raw.owned_themes) ? raw.owned_themes : [],
        equipped_theme: typeof raw.equipped_theme === "string" ? raw.equipped_theme : null,
        owned_avatars: [...new Set(["default_male", "default_female", ...(Array.isArray(raw.owned_avatars) ? raw.owned_avatars.filter((id) => getAvatarById(id)) : [])])],
        owned_emblems: [...new Set(Array.isArray(raw.owned_emblems) ? raw.owned_emblems.filter((id) => getEmblemById(id)) : [])],
        equipped_emblem: typeof raw.equipped_emblem === "string" ? raw.equipped_emblem : null,
        owned_pilly_costumes: costumes, equipped_pilly_costume: costumes.includes(raw.equipped_pilly_costume) ? raw.equipped_pilly_costume : null,
        owned_borders: borders, equipped_border: raw.equipped_border !== "border_none" && borders.includes(raw.equipped_border) ? raw.equipped_border : null,
        performance_stats: normalizePerformanceStats(raw.performance_stats),
        has_completed_onboarding: Boolean(raw.has_completed_onboarding || seenGuides.learn),
        seen_guides: seenGuides,
        seen_narrative_beats: cleanNarrativeBeats(raw.seen_narrative_beats),
        seen_lasa_pairs: cleanSeenLasaPairs(raw.seen_lasa_pairs),
        is_cloud: Boolean(raw.is_cloud),
        created_at: raw.created_at || new Date().toISOString()
    };
}

// Auth readiness promise to prevent race conditions on startup
let authReadyResolver = null;
const authReadyPromise = new Promise((resolve) => {
    authReadyResolver = resolve;
});

// Storage key for local guest progression
const STORAGE_KEY = "duoclongo_user_progress";

// Baseline demo user profile loaded directly from local user.json
const SEED_USER = Array.isArray(initialUserData) ? initialUserData[0] : initialUserData;

const DEFAULT_GUEST_PROFILE = {
    ...SEED_USER,
    id: SEED_USER.id || "demo_student",
    email: SEED_USER.email || "student@lasa-quest.local",
    username: SEED_USER.username || "lasa_learner",
    first_name: SEED_USER.first_name ?? null,
    last_name: SEED_USER.last_name ?? null,
    birthday: SEED_USER.birthday ?? null,
    assigned_form: SEED_USER.assigned_form ?? null,
    pre_form: SEED_USER.pre_form ?? null,
    post_form: SEED_USER.post_form ?? null,
    class_code: SEED_USER.class_code ?? null,
    display_name: SEED_USER.display_name || "Learner",
    role: SEED_USER.role === "admin" ? "admin" : "student",
    is_active: SEED_USER.is_active !== false,
    avatar: SEED_USER.avatar || "default_male",
    equipped_avatar: SEED_USER.equipped_avatar || SEED_USER.avatar || "default_male",
    level: typeof SEED_USER.level === "number" ? SEED_USER.level : 1,
    hearts: typeof SEED_USER.hearts === "number" ? Math.min(MAX_HEARTS, Math.max(0, SEED_USER.hearts)) : MAX_HEARTS,
    streak: typeof SEED_USER.streak === "number" ? Math.max(0, SEED_USER.streak) : 0,
    xp: typeof SEED_USER.xp === "number" ? SEED_USER.xp : 0,
    diamonds: typeof SEED_USER.diamonds === "number" ? SEED_USER.diamonds : 1200,
    earned_diamonds: typeof SEED_USER.earned_diamonds === "number" ? SEED_USER.earned_diamonds : 0,
    streak_freeze_count: typeof SEED_USER.streak_freeze_count === "number" ? SEED_USER.streak_freeze_count : 0,
    last_active_date: SEED_USER.last_active_date || null,
    completed_lessons: Array.isArray(SEED_USER.completed_lessons) ? SEED_USER.completed_lessons : [],
    completed_npcs: Array.isArray(SEED_USER.completed_npcs) ? SEED_USER.completed_npcs : [],
    completed_storyboards: Array.isArray(SEED_USER.completed_storyboards) ? SEED_USER.completed_storyboards : [],
    unlocked_badges: Array.isArray(SEED_USER.unlocked_badges) ? SEED_USER.unlocked_badges : [],
    mistakes_queue: Array.isArray(SEED_USER.mistakes_queue) ? SEED_USER.mistakes_queue : [],
    claimed_quests: Array.isArray(SEED_USER.claimed_quests) ? SEED_USER.claimed_quests : [],
    daily_activity: SEED_USER.daily_activity && typeof SEED_USER.daily_activity === "object" ? SEED_USER.daily_activity : {},
    reward_transactions: Array.isArray(SEED_USER.reward_transactions) ? SEED_USER.reward_transactions : [],
    practice_sessions_completed: typeof SEED_USER.practice_sessions_completed === "number"
        ? SEED_USER.practice_sessions_completed
        : 0,
    srs_records: SEED_USER.srs_records || {},
    level_stars: SEED_USER.level_stars || {},
    level_bounties_claimed: SEED_USER.level_bounties_claimed || {},
    owned_themes: Array.isArray(SEED_USER.owned_themes) ? SEED_USER.owned_themes : [],
    equipped_theme: SEED_USER.equipped_theme || null,
    ...defaultCustomizationState(),
    has_completed_onboarding: false, seen_narrative_beats: [], seen_guides: {}, seen_lasa_pairs: [],
    is_cloud: false,
    created_at: SEED_USER.created_at || new Date().toISOString()
};

function loadPersistedGuestUser() {
    if (typeof window === "undefined" || !window.localStorage) {
        return mergeNarrativeCache(normalizeUserData(DEFAULT_GUEST_PROFILE));
    }
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (typeof parsed.hearts !== "number") {
                parsed.hearts = MAX_HEARTS;
            } else {
                parsed.hearts = Math.min(MAX_HEARTS, Math.max(0, parsed.hearts));
            }
            const guest = mergeNarrativeCache(normalizeUserData({ ...DEFAULT_GUEST_PROFILE, ...parsed, is_cloud: false }));
            const streakEval = evaluateStreakOnLogin(guest);
            if (streakEval.needsUpdate) {
                guest.streak = streakEval.streak;
                guest.streak_freeze_count = streakEval.streak_freeze_count;
                guest.last_active_date = streakEval.last_active_date;
                guest.daily_activity = applyFrozenDatesToDailyActivity(guest.daily_activity, streakEval.frozenDates);
                savePersistedUser(guest);
                recordPendingStreakEvent(guest, streakEval);
            }
            return guest;
        }
    } catch (e) {
        console.warn("Failed to load user from localStorage, falling back to default:", e);
    }
    return mergeNarrativeCache(normalizeUserData(DEFAULT_GUEST_PROFILE));
}

const LOCAL_PROFILES_SNAPSHOT_KEY = "lasa_assessment_local_profiles_v1";

function savePersistedUser(user) {
    if (typeof window !== "undefined" && window.localStorage && user) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
            if (user.id) {
                const rawMap = window.localStorage.getItem(LOCAL_PROFILES_SNAPSHOT_KEY);
                const map = rawMap ? JSON.parse(rawMap) : {};
                if (map && typeof map === "object" && !Array.isArray(map)) {
                    map[user.id] = {
                        ...user,
                        updated_at: new Date().toISOString()
                    };
                    window.localStorage.setItem(LOCAL_PROFILES_SNAPSHOT_KEY, JSON.stringify(map));
                }
            }
        } catch (e) {
            console.warn("Failed to persist user to localStorage:", e);
        }
    }
}

// Single source of truth for the active user profile in memory
let currentUser = loadPersistedGuestUser();
let currentAuthUser = null;
let isInitialized = false;

/**
 * Dispatches a custom event to notify subscribed components of user state updates.
 * @param {Object|null} user - Updated user object
 */
function notifyUserUpdated(user) {
    if (typeof window !== "undefined" && window.dispatchEvent) {
        const event = new CustomEvent("duoclongo:user-updated", {
            detail: { user: user ? { ...user } : null }
        });
        window.dispatchEvent(event);
    }
}

/**
 * Fetches user profile from Supabase `public.profiles`.
 * Creates profile row if missing for the authenticated user.
 */
async function fetchCloudProfile(authUser) {
    if (!authUser) return null;

    const metaFirstName = normalizeOptionalString(authUser.user_metadata?.first_name);
    const metaLastName = normalizeOptionalString(authUser.user_metadata?.last_name);
    const metaBirthday = normalizePlainBirthday(authUser.user_metadata?.birthday);
    const metaDerivedName = [metaFirstName, metaLastName].filter(Boolean).join(" ").trim();

    const baseAuthProfile = {
        id: authUser.id,
        email: authUser.email,
        username: authUser.user_metadata?.username || authUser.email?.split("@")[0] || "learner",
        first_name: metaFirstName,
        last_name: metaLastName,
        birthday: metaBirthday,
        display_name: authUser.user_metadata?.display_name || metaDerivedName || authUser.user_metadata?.username || authUser.email?.split("@")[0] || "Learner",
        role: "student",
        is_active: true,
        avatar: authUser.user_metadata?.avatar || "default_male",
        equipped_avatar: authUser.user_metadata?.avatar || "default_male",
        xp: 0,
        hearts: MAX_HEARTS,
        streak: 0,
        diamonds: 1200,
        earned_diamonds: 0,
        streak_freeze_count: 0,
        last_active_date: null,
        completed_lessons: [],
        completed_npcs: [],
        completed_storyboards: [],
        unlocked_badges: [],
        mistakes_queue: [],
        claimed_quests: [],
        daily_activity: {},
        reward_transactions: [],
        practice_sessions_completed: 0,
        srs_records: {},
        level_stars: {},
        level_bounties_claimed: {},
        owned_themes: [],
        equipped_theme: null,
        ...defaultCustomizationState(),
        has_completed_onboarding: false, seen_narrative_beats: [], seen_guides: {}, seen_lasa_pairs: [],
        is_cloud: true
    };

    if (!supabase) {
        return normalizeUserData(baseAuthProfile);
    }

    try {
        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle();

        let profile = null;

        if (data && !error) {
            console.log("[DEBUG fetchCloudProfile] Supabase returned data.diamonds:", data.diamonds, "| full data keys:", Object.keys(data));
            profile = normalizeUserData({
                ...baseAuthProfile,
                ...data,
                first_name: data.first_name ?? baseAuthProfile.first_name,
                last_name: data.last_name ?? baseAuthProfile.last_name,
                birthday: data.birthday ?? baseAuthProfile.birthday,
                is_cloud: true
            });
        } else {
            // If row does not exist in profiles table yet, insert the initial record
            const { data: inserted, error: insertError } = await supabase
                .from("profiles")
                .insert([{
                    id: baseAuthProfile.id,
                    email: baseAuthProfile.email,
                    username: baseAuthProfile.username,
                    display_name: baseAuthProfile.display_name,
                    avatar: baseAuthProfile.avatar,
                    xp: baseAuthProfile.xp,
                    hearts: baseAuthProfile.hearts,
                    streak: baseAuthProfile.streak,
                    diamonds: baseAuthProfile.diamonds,
                    streak_freeze_count: baseAuthProfile.streak_freeze_count,
                    last_active_date: baseAuthProfile.last_active_date,
                    completed_lessons: baseAuthProfile.completed_lessons,
                    unlocked_badges: baseAuthProfile.unlocked_badges,
                    mistakes_queue: baseAuthProfile.mistakes_queue,
                    practice_sessions_completed: baseAuthProfile.practice_sessions_completed,
                    srs_records: baseAuthProfile.srs_records
                }])
                .select()
                .maybeSingle();

            if (inserted && !insertError) {
                profile = normalizeUserData({ ...baseAuthProfile, ...inserted, is_cloud: true });
            } else {
                profile = normalizeUserData(baseAuthProfile);
            }
        }

        if (typeof localStorage !== "undefined" && authUser?.id) {
            try {
                const cachedClaims = localStorage.getItem(`duoclongo_claimed_quests_${authUser.id}`);
                if (cachedClaims) {
                    const parsed = JSON.parse(cachedClaims);
                    if (Array.isArray(parsed)) profile.claimed_quests = [...new Set([...profile.claimed_quests, ...parsed])];
                }
                const cachedCompletedNpcs = localStorage.getItem(`duoclongo_completed_npcs_${authUser.id}`);
                if (cachedCompletedNpcs) {
                    const parsed = JSON.parse(cachedCompletedNpcs);
                    if (Array.isArray(parsed)) profile.completed_npcs = [...new Set([...profile.completed_npcs, ...parsed])];
                }
                const cachedStars = localStorage.getItem(`duoclongo_level_stars_${authUser.id}`);
                if (cachedStars) {
                    const parsed = JSON.parse(cachedStars);
                    for (const [id, stars] of Object.entries(parsed || {})) {
                        profile.level_stars[id] = Math.max(Number(profile.level_stars[id]) || 0, Number(stars) || 0);
                    }
                }
                const cachedBounties = localStorage.getItem(`duoclongo_level_bounties_${authUser.id}`);
                if (cachedBounties) {
                    const parsed = JSON.parse(cachedBounties);
                    for (const [id, amount] of Object.entries(parsed || {})) {
                        profile.level_bounties_claimed[id] = Math.max(Number(profile.level_bounties_claimed[id]) || 0, Number(amount) || 0);
                    }
                }
                const cachedOwned = localStorage.getItem(`duoclongo_owned_themes_${authUser.id}`);
                if (cachedOwned) {
                    const parsed = JSON.parse(cachedOwned);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        profile.owned_themes = Array.from(new Set([...(profile.owned_themes || []), ...parsed]));
                    }
                }
                const cachedEquipped = localStorage.getItem(`duoclongo_equipped_theme_${authUser.id}`)
                    || localStorage.getItem("duoclongo_active_theme");
                if (cachedEquipped && cachedEquipped !== "default") {
                    profile.equipped_theme = cachedEquipped;
                }
                const cachedEarned = Number(localStorage.getItem(`duoclongo_earned_diamonds_${authUser.id}`));
                if (Number.isFinite(cachedEarned) && cachedEarned > 0) {
                    profile.earned_diamonds = Math.max(profile.earned_diamonds || 0, cachedEarned);
                }
            } catch {
                // Ignore storage read errors
            }
        }

        profile = mergeNarrativeCache(profile);

        // The database ledger remains authoritative across browsers and devices.
        const { data: ledger, error: ledgerError } = await supabase.from("reward_transactions")
            .select("reward_key, source_type, diamonds_awarded, xp_awarded, created_at")
            .eq("user_id", authUser.id);
        if (!ledgerError && Array.isArray(ledger)) {
            profile.reward_transactions = ledger.map((tx) => ({
                rewardKey: tx.reward_key, sourceType: tx.source_type,
                diamondsAwarded: tx.diamonds_awarded, xpAwarded: tx.xp_awarded,
                claimedAt: tx.created_at
            }));
        }

        // Dynamically evaluate calendar streak and streak freezes on login
        const streakEval = evaluateStreakOnLogin(profile);
        if (streakEval.needsUpdate) {
            profile.streak = streakEval.streak;
            profile.streak_freeze_count = streakEval.streak_freeze_count;
            profile.last_active_date = streakEval.last_active_date;
            profile.daily_activity = applyFrozenDatesToDailyActivity(profile.daily_activity, streakEval.frozenDates);
            recordPendingStreakEvent(profile, streakEval);
            syncToCloud(profile);
        }

        return profile;
    } catch (err) {
        console.warn("Notice in fetchCloudProfile (fallback to base auth profile):", err);
        const fallback = mergeNarrativeCache(normalizeUserData(baseAuthProfile));
        if (typeof localStorage !== "undefined" && authUser?.id) {
            try {
                const cachedOwned = localStorage.getItem(`duoclongo_owned_themes_${authUser.id}`);
                if (cachedOwned) {
                    const parsed = JSON.parse(cachedOwned);
                    if (Array.isArray(parsed)) fallback.owned_themes = parsed;
                }
                const cachedEquipped = localStorage.getItem(`duoclongo_equipped_theme_${authUser.id}`)
                    || localStorage.getItem("duoclongo_active_theme");
                if (cachedEquipped && cachedEquipped !== "default") {
                    fallback.equipped_theme = cachedEquipped;
                }
            } catch {
                // Ignore storage read errors
            }
        }
        const streakEval = evaluateStreakOnLogin(fallback);
        if (streakEval.needsUpdate) {
            fallback.streak = streakEval.streak;
            fallback.streak_freeze_count = streakEval.streak_freeze_count;
            fallback.last_active_date = streakEval.last_active_date;
            fallback.daily_activity = applyFrozenDatesToDailyActivity(fallback.daily_activity, streakEval.frozenDates);
            recordPendingStreakEvent(fallback, streakEval);
        }
        return fallback;
    }
}

/**
 * Asynchronously syncs in-memory updates directly to the Supabase database.
 */
let cloudWriteQueue = Promise.resolve();
function enqueueCloudWrite(write) {
    const result = cloudWriteQueue.then(write);
    cloudWriteQueue = result.catch(() => {});
    return result;
}

function syncToCloud(user) {
    const authId = currentAuthUser?.id;
    return enqueueCloudWrite(() => {
        if (!authId || currentAuthUser?.id !== authId) return;
        return writeCloudProfile(currentUser?.id === user?.id ? currentUser : user, authId);
    });
}

async function writeCloudProfile(user, authId) {
    if (!supabase || !currentAuthUser || !user) return;

    try {
        const payload = {
            first_name: user.first_name ?? null,
            last_name: user.last_name ?? null,
            birthday: user.birthday ?? null,
            assigned_form: user.assigned_form ?? null,
            pre_form: user.pre_form ?? null,
            post_form: user.post_form ?? null,
            class_code: user.class_code ?? null,
            level: user.level,
            hearts: user.hearts,
            streak: user.streak,
            xp: user.xp,
            diamonds: user.diamonds,
            earned_diamonds: getEarnedDiamondsCount(user),
            streak_freeze_count: user.streak_freeze_count ?? 0,
            last_active_date: user.last_active_date || null,
            completed_lessons: user.completed_lessons,
            completed_npcs: user.completed_npcs || [],
            completed_storyboards: user.completed_storyboards || [],
            unlocked_badges: user.unlocked_badges,
            mistakes_queue: user.mistakes_queue,
            claimed_quests: user.claimed_quests || [],
            daily_activity: user.daily_activity || {},
            practice_sessions_completed: user.practice_sessions_completed,
            srs_records: user.srs_records,
            level_stars: user.level_stars || {},
            level_bounties_claimed: user.level_bounties_claimed || {},
            owned_themes: user.owned_themes || [],
            equipped_theme: user.equipped_theme || null,
            equipped_avatar: user.equipped_avatar || user.avatar || "default_male",
            owned_avatars: user.owned_avatars, owned_emblems: user.owned_emblems,
            equipped_emblem: user.equipped_emblem, performance_stats: user.performance_stats,
            owned_pilly_costumes: user.owned_pilly_costumes, equipped_pilly_costume: user.equipped_pilly_costume,
            owned_borders: user.owned_borders, equipped_border: user.equipped_border,
            has_completed_onboarding: user.has_completed_onboarding,
            seen_narrative_beats: user.seen_narrative_beats,
            seen_guides: user.seen_guides,
            seen_lasa_pairs: cleanSeenLasaPairs(user.seen_lasa_pairs),
            updated_at: new Date().toISOString()
        };

        const { error } = await updateCompatibleProfile(payload, authId);

        if (error) {
            console.warn("[DEBUG syncToCloud] full payload FAILED:", error.message, "| diamonds sent:", payload.diamonds);
            // Retry with only core fields that are guaranteed to exist in the schema
            const corePayload = {
                level: user.level,
                hearts: user.hearts,
                streak: user.streak,
                xp: user.xp,
                diamonds: user.diamonds,
                completed_lessons: user.completed_lessons,
                unlocked_badges: user.unlocked_badges,
                mistakes_queue: user.mistakes_queue,
                practice_sessions_completed: user.practice_sessions_completed,
                srs_records: user.srs_records,
                updated_at: new Date().toISOString()
            };
            const { error: retryError } = await supabase
                .from("profiles")
                .update(corePayload)
                .eq("id", authId);
            if (retryError) {
                console.warn("[DEBUG syncToCloud] core retry ALSO FAILED:", retryError.message);
            } else {
                console.log("[DEBUG syncToCloud] core retry SUCCEEDED, diamonds:", corePayload.diamonds);
            }
        } else {
            console.log("[DEBUG syncToCloud] full payload SUCCEEDED, diamonds:", payload.diamonds);
        }
    } catch (err) {
        console.error("Exception while syncing profile to cloud:", err);
    }

    // Persist theme data to localStorage (not in Supabase schema)
    if (typeof localStorage !== "undefined" && currentAuthUser?.id) {
        try {
            const userId = currentAuthUser.id;
            if (user.level_stars && typeof user.level_stars === "object") {
                localStorage.setItem(`duoclongo_level_stars_${userId}`, JSON.stringify(user.level_stars));
            }
            if (user.level_bounties_claimed && typeof user.level_bounties_claimed === "object") {
                localStorage.setItem(`duoclongo_level_bounties_${userId}`, JSON.stringify(user.level_bounties_claimed));
            }
            if (Array.isArray(user.completed_npcs)) {
                localStorage.setItem(`duoclongo_completed_npcs_${userId}`, JSON.stringify(user.completed_npcs));
            }
            if (Array.isArray(user.claimed_quests)) {
                localStorage.setItem(`duoclongo_claimed_quests_${userId}`, JSON.stringify(user.claimed_quests));
            }
            if (Array.isArray(user.owned_themes)) {
                localStorage.setItem(`duoclongo_owned_themes_${userId}`, JSON.stringify(user.owned_themes));
            }
            if (user.equipped_theme) {
                localStorage.setItem(`duoclongo_equipped_theme_${userId}`, user.equipped_theme);
                localStorage.setItem("duoclongo_active_theme", user.equipped_theme);
            } else {
                localStorage.removeItem(`duoclongo_equipped_theme_${userId}`);
                localStorage.removeItem("duoclongo_active_theme");
            }
            localStorage.setItem(`duoclongo_earned_diamonds_${userId}`, String(getEarnedDiamondsCount(user)));
        } catch {
            // Ignore storage write errors
        }
    }
}


/**
 * Initializes authentication listener and establishes reliable single source of truth.
 */
export async function initializeUserAuth() {
    if (isInitialized) {
        await authReadyPromise;
        return currentUser;
    }
    isInitialized = true;

    // Default to local guest user
    currentUser = loadPersistedGuestUser();

    if (!isSupabaseConfigured || !supabase) {
        authReadyResolver?.();
        notifyUserUpdated(currentUser);
        return currentUser;
    }

    try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (!error && session?.user) {
            currentAuthUser = session.user;
            const cloudProfile = await fetchCloudProfile(session.user);
            currentUser = cloudProfile;
            notifyUserUpdated(currentUser);
        } else {
            currentAuthUser = null;
            currentUser = loadPersistedGuestUser();
            notifyUserUpdated(currentUser);
        }
    } catch (err) {
        console.warn("Failed to get initial session:", err);
        currentAuthUser = null;
        currentUser = loadPersistedGuestUser();
        notifyUserUpdated(currentUser);
    } finally {
        authReadyResolver?.();
    }

    // Handle all Supabase authentication lifecycle events
    onAuthStateChange(async (event, session) => {
        const hasUser = Boolean(session && session.user);

        if (
            (event === "SIGNED_IN" ||
             event === "INITIAL_SESSION" ||
             event === "USER_UPDATED") &&
            hasUser
        ) {
            currentAuthUser = session.user;
            const cloudProfile = await fetchCloudProfile(session.user);
            currentUser = cloudProfile;
            notifyUserUpdated(currentUser);
        } else if (event === "TOKEN_REFRESHED" && hasUser) {
            // Only update the auth token reference — do NOT re-fetch the profile
            // from Supabase, which would overwrite in-memory state (diamonds, themes, etc.)
            currentAuthUser = session.user;
        } else if (event === "SIGNED_OUT" || (!hasUser && event !== "INITIAL_SESSION")) {
            currentAuthUser = null;
            currentUser = loadPersistedGuestUser();
            notifyUserUpdated(currentUser);
        }
    });

    return currentUser;
}

// Auto-run initialization in browser environments
if (typeof window !== "undefined") {
    initializeUserAuth().catch((err) => {
        console.error("initializeUserAuth error:", err);
        authReadyResolver?.();
    });
} else {
    authReadyResolver?.();
}

/**
 * Retrieves the currently active user profile.
 * Decouples UI components from raw storage representation.
 * @returns {Promise<Object|null>} The active user object
 */
export async function getCurrentUser() {
    await authReadyPromise;
    return currentUser ? { ...currentUser } : loadPersistedGuestUser();
}

/**
 * Checks if the current user is authenticated.
 * Under Option A, every valid application user is authenticated via Supabase.
 * @returns {boolean}
 */
export function isUserCloudSynced() {
    return Boolean(currentUser);
}

/**
 * Retrieves a user by unique identifier from Supabase.
 * @param {string|number} id - User identifier
 * @returns {Promise<Object|null>} User object or null
 */
export async function getUserById(id) {
    const stringId = String(id);
    if (currentUser && String(currentUser.id) === stringId) {
        return { ...currentUser };
    }
    if (!supabase) return null;

    try {
        const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", stringId)
            .maybeSingle();

        return data ? normalizeUserData(data) : null;
    } catch {
        return null;
    }
}

/**
 * Updates current user progression stats (XP, streaks, hearts, completed lessons, mistakes).
 * Directly persists changes to Supabase and updates in-memory cache.
 *
 * @param {Object} updates
 * @param {number} [updates.xpToAdd] - Amount of XP to increment
 * @param {number} [updates.heartsChange] - Delta for hearts count
 * @param {number} [updates.diamondsToAdd] - Amount of diamonds/gems to increment
 * @param {number} [updates.diamondsChange] - Delta for diamonds/gems count
 * @param {string} [updates.completedLessonId] - Lesson or Level ID to append to completed list
 * @param {string} [updates.mistakeToAdd] - Question ID to add to mistakes queue
 * @param {string} [updates.mistakeToRemove] - Question ID to remove from mistakes queue
 * @param {boolean} [updates.practiceSessionCompleted] - Whether a practice review was completed
 * @param {Object} [updates.levelAttempt] - Optional audit details ({ level_id, score, accuracy })
 * @returns {Promise<Object|null>} Updated user object
 */
export async function updateUserProgress({
    xpToAdd = 0,
    heartsChange = 0,
    diamondsToAdd = 0,
    diamondsChange = 0,
    excludeFromEarnedDiamonds = false,
    completedLessonId = null,
    completedNpcId = null,
    completedStoryboardId = null,
    mistakeToAdd = null,
    mistakeToRemove = null,
    practiceSessionCompleted = false,
    dailyReviewCompleted = false,
    levelAttempt = null,
    claimedQuestsUpdate = null,
    rewardTransactionsUpdate = null,
    levelStarsUpdate = null,
    levelBountiesUpdate = null
} = {}) {
    if (!currentUser) return null;

    const completedLessons = Array.isArray(currentUser.completed_lessons)
        ? [...currentUser.completed_lessons]
        : [];

    if (completedLessonId && !completedLessons.includes(completedLessonId)) {
        completedLessons.push(completedLessonId);
    }

    const completedStoryboards = Array.isArray(currentUser.completed_storyboards)
        ? [...currentUser.completed_storyboards]
        : [];

    if (completedStoryboardId && !completedStoryboards.includes(completedStoryboardId)) {
        completedStoryboards.push(completedStoryboardId);
    }

    const completedNpcs = [...(currentUser.completed_npcs || [])];
    const isNewNpc = Boolean(completedNpcId && !completedNpcs.includes(completedNpcId));
    if (isNewNpc) completedNpcs.push(completedNpcId);

    let mistakesQueue = Array.isArray(currentUser.mistakes_queue)
        ? [...currentUser.mistakes_queue]
        : [];

    if (mistakeToAdd && !mistakesQueue.includes(mistakeToAdd)) {
        mistakesQueue.push(mistakeToAdd);
    }

    if (mistakeToRemove) {
        mistakesQueue = mistakesQueue.filter((id) => id !== mistakeToRemove);
    }

    const practiceCount = (currentUser.practice_sessions_completed || 0) +
        (practiceSessionCompleted ? 1 : 0);

    const netDiamondsChange = diamondsToAdd + diamondsChange;
    const earnedDelta = excludeFromEarnedDiamonds ? 0 : Math.max(0, Number(diamondsToAdd) || 0);
    const nextEarnedDiamonds = Math.max(
        getEarnedDiamondsCount(currentUser),
        (Number(currentUser.earned_diamonds) || 0) + earnedDelta
    );
    const today = getLocalTodayDate();

    // Dynamically calculate streak transition when learner completes an activity
    const isLearningActivity = xpToAdd > 0 || Boolean(completedLessonId) || practiceSessionCompleted;
    let newStreak = Math.max(0, Number(currentUser.streak) || 0);
    let newFreezes = Math.max(0, Number(currentUser.streak_freeze_count) || 0);
    let newLastActive = currentUser.last_active_date || null;
    let frozenDatesApplied = [];

    if (isLearningActivity) {
        const streakResult = calculateStreakOnActivity(currentUser);
        newStreak = streakResult.newStreak;
        newFreezes = streakResult.newFreezes;
        newLastActive = streakResult.lastActiveDate;
        frozenDatesApplied = streakResult.frozenDates || [];
    }

    const claimedQuests = claimedQuestsUpdate || (Array.isArray(currentUser.claimed_quests) ? [...currentUser.claimed_quests] : []);
    if (typeof localStorage !== "undefined" && currentAuthUser?.id) {
        try {
            if (claimedQuestsUpdate) {
                localStorage.setItem(`duoclongo_claimed_quests_${currentAuthUser.id}`, JSON.stringify(claimedQuestsUpdate));
            }
            if (isNewNpc) {
                localStorage.setItem(`duoclongo_completed_npcs_${currentAuthUser.id}`, JSON.stringify(completedNpcs));
            }
        } catch {
            // Ignore storage write errors
        }
    }

    const levelStars = { ...(currentUser.level_stars || {}) };
    if (levelStarsUpdate && typeof levelStarsUpdate === "object") {
        Object.entries(levelStarsUpdate).forEach(([lvlId, stars]) => {
            levelStars[lvlId] = Math.max(levelStars[lvlId] || 0, Number(stars) || 0);
        });
    }

    const levelBounties = { ...(currentUser.level_bounties_claimed || {}) };
    if (levelBountiesUpdate && typeof levelBountiesUpdate === "object") {
        Object.entries(levelBountiesUpdate).forEach(([lvlId, amount]) => {
            levelBounties[lvlId] = Math.max(levelBounties[lvlId] || 0, Number(amount) || 0);
        });
    }

    // Update calendar-date-scoped daily_activity counters so Daily Quests reset cleanly at midnight
    const existingDailyMap = applyFrozenDatesToDailyActivity(
        currentUser.daily_activity && typeof currentUser.daily_activity === "object"
            ? { ...currentUser.daily_activity }
            : {},
        frozenDatesApplied
    );
    const todayRecord = existingDailyMap[today] || {
        lessonsCompleted: 0,
        practiceSessions: 0,
        xpEarned: 0,
        npcsAssisted: 0
    };
    const updatedTodayRecord = {
        lessonsCompleted: (todayRecord.lessonsCompleted || 0) + (completedLessonId ? 1 : 0),
        practiceSessions: (todayRecord.practiceSessions || 0) + (practiceSessionCompleted ? 1 : 0),
        xpEarned: (todayRecord.xpEarned || 0) + Math.max(0, Number(xpToAdd) || 0),
        npcsAssisted: (todayRecord.npcsAssisted || 0) + (isNewNpc ? 1 : 0),
        ...(todayRecord.dailyReviewCompleted || dailyReviewCompleted ? { dailyReviewCompleted: true } : {})
    };
    if (dailyReviewCompleted && typeof localStorage !== "undefined" && currentUser?.id) {
        try {
            localStorage.setItem(`lasa_daily_review_done_${currentUser.id}_${today}`, "true");
        } catch {
            // Ignore storage write errors
        }
    }
    existingDailyMap[today] = updatedTodayRecord;
    const prunedDailyActivity = pruneDailyActivity(existingDailyMap);

    const rewardTransactions = rewardTransactionsUpdate
        || (Array.isArray(currentUser.reward_transactions) ? [...currentUser.reward_transactions] : []);

    const performanceStats = normalizePerformanceStats(currentUser.performance_stats);
    if (levelAttempt) {
        performanceStats.recentAttempts = [...performanceStats.recentAttempts, {
            levelId: levelAttempt.level_id || completedLessonId || "unknown",
            title: levelAttempt.title || levelAttempt.level_id || "Learning session",
            accuracy: levelAttempt.accuracy ?? 0, score: levelAttempt.score ?? 0,
            totalQuestions: levelAttempt.totalQuestions ?? 0, isPractice: Boolean(levelAttempt.isPractice),
            completedAt: new Date().toISOString()
        }].slice(-20);
    }
    const updatedUser = {
        ...currentUser,
        performance_stats: normalizePerformanceStats(performanceStats),
        xp: Math.max(0, (currentUser.xp || 0) + xpToAdd),
        hearts: Math.min(MAX_HEARTS, Math.max(0, (currentUser.hearts ?? MAX_HEARTS) + heartsChange)),
        diamonds: Math.max(0, (currentUser.diamonds ?? 1200) + netDiamondsChange),
        earned_diamonds: nextEarnedDiamonds,
        streak: newStreak,
        streak_freeze_count: newFreezes,
        last_active_date: newLastActive,
        completed_lessons: completedLessons,
        completed_npcs: completedNpcs,
        completed_storyboards: completedStoryboards,
        mistakes_queue: mistakesQueue,
        practice_sessions_completed: practiceCount,
        claimed_quests: claimedQuests,
        daily_activity: prunedDailyActivity,
        reward_transactions: rewardTransactions,
        level_stars: levelStars,
        level_bounties_claimed: levelBounties
    };

    const badgeInfo = getUserBadges(updatedUser);
    updatedUser.unlocked_badges = badgeInfo.badges.filter((b) => b.isUnlocked).map((b) => b.id);

    currentUser = normalizeUserData(updatedUser);
    savePersistedUser(currentUser);
    notifyUserUpdated(currentUser);

    // Persist directly to Supabase if cloud synced
    if (currentUser?.is_cloud) {
        syncToCloud(currentUser);
    }

    // Record level attempt audit log if provided
    if (levelAttempt && supabase && currentAuthUser) {
        supabase
            .from("level_attempts")
            .insert([{
                user_id: currentAuthUser.id,
                level_id: levelAttempt.level_id || completedLessonId || "unknown",
                score: levelAttempt.score || 0,
                accuracy: levelAttempt.accuracy ?? 100.0,
                xp_earned: xpToAdd
            }])
            .then(({ error }) => {
                if (error) console.warn("Failed to record level attempt in Supabase:", error);
            })
            .catch((err) => console.warn("Error logging level attempt:", err));
    }

    return { ...currentUser };
}

/**
 * Records an answer outcome for a specific LASA pair in the Leitner SRS engine.
 * Automatically manages intervals, stage promotions/demotions, and the mistakes queue.
 *
 * @param {Object} params
 * @param {string} params.lasaId - Unique identifier of the LASA pair (e.g., 'lasa_001')
 * @param {boolean} params.isCorrect - Whether the question was answered correctly
 * @param {string} [params.questionId] - Optional question ID to remove/add from mistakes queue
 * @returns {Promise<Object|null>} Updated user object
 */
export async function recordSrsOutcome({ lasaId, isCorrect, questionId } = {}) {
    if (!currentUser) return null;
    const now = Date.now();

    const srsRecords = { ...(currentUser.srs_records || {}) };
    let mistakesQueue = Array.isArray(currentUser.mistakes_queue)
        ? [...currentUser.mistakes_queue]
        : [];

    if (lasaId) {
        const currentRecord = srsRecords[lasaId] || {
            lasaId,
            stage: 0,
            consecutiveCorrect: 0,
            lastReviewed: 0,
            nextReviewDue: 0,
            mistakeCount: 0,
            successCount: 0
        };

        if (isCorrect) {
            const nextStage = Math.min(3, currentRecord.stage + 1);
            const interval = SRS_INTERVALS[nextStage] || SRS_INTERVALS[3];
            srsRecords[lasaId] = {
                ...currentRecord,
                stage: nextStage,
                consecutiveCorrect: (currentRecord.consecutiveCorrect || 0) + 1,
                lastReviewed: now,
                nextReviewDue: now + interval,
                successCount: (currentRecord.successCount || 0) + 1
            };
        } else {
            srsRecords[lasaId] = {
                ...currentRecord,
                stage: 0,
                consecutiveCorrect: 0,
                lastReviewed: now,
                nextReviewDue: now, // Due immediately
                mistakeCount: (currentRecord.mistakeCount || 0) + 1
            };
        }
    }

    if (questionId) {
        if (isCorrect) {
            mistakesQueue = mistakesQueue.filter((id) => id !== questionId);
        } else {
            if (!mistakesQueue.includes(questionId)) {
                mistakesQueue.push(questionId);
            }
        }
    }

    const updatedUser = {
        ...currentUser,
        srs_records: srsRecords,
        mistakes_queue: mistakesQueue
    };

    const badgeInfo = getUserBadges(updatedUser);
    updatedUser.unlocked_badges = badgeInfo.badges.filter((b) => b.isUnlocked).map((b) => b.id);

    currentUser = normalizeUserData(updatedUser);
    savePersistedUser(currentUser);
    notifyUserUpdated(currentUser);

    // Direct cloud update if cloud synced
    if (currentUser?.is_cloud) {
        syncToCloud(currentUser);
    }

    return { ...currentUser };
}

/**
 * Returns all LASA pairs currently due for Spaced Repetition review.
 * @param {Object} user - User object
 * @returns {Array} Array of due SRS records
 */
export function getDueSrsPairs(user) {
    if (!user || !user.srs_records) return [];
    const now = Date.now();
    return Object.values(user.srs_records).filter(
        (rec) => rec && typeof rec.nextReviewDue === "number" && rec.nextReviewDue <= now
    );
}

/**
 * Returns the count of fully mastered LASA pairs (Stage 3).
 * @param {Object} user - User object
 * @returns {number} Mastered pairs count
 */
export function getMasteredPairsCount(user) {
    if (!user || !user.srs_records) return 0;
    return Object.values(user.srs_records).filter((rec) => rec && rec.stage >= 3).length;
}

/**
 * Resets user progress back to defaults.
 * @returns {Promise<Object|null>} Reset user object
 */
export async function resetUserProgress() {
    if (!currentUser || !currentAuthUser || !supabase) return null;
    const authId = currentAuthUser.id;
    return enqueueCloudWrite(async () => {
        if (currentAuthUser?.id !== authId) throw new Error("Your account changed. Please try again.");
        const updates = { xp: 0, level: 1, hearts: MAX_HEARTS, streak: 0, last_active_date: null, diamonds: 1200, earned_diamonds: 0,
            completed_lessons: [], unlocked_badges: [], mistakes_queue: [], practice_sessions_completed: 0,
            srs_records: {}, level_stars: {}, level_bounties_claimed: {}, ...defaultCustomizationState(),
            has_completed_onboarding: false, seen_narrative_beats: [], seen_guides: {}, seen_lasa_pairs: [], updated_at: new Date().toISOString() };
        const { error } = await updateCompatibleProfile(updates, authId);
        if (error) throw new Error(error.message || "Could not reset cloud progress.");
        if (currentAuthUser?.id !== authId) throw new Error("Your account changed. Please reload.");
        clearNarrativeCache(authId);
        const user = setUserProfileCache(updates);
        if (typeof localStorage !== "undefined") {
            localStorage.removeItem(`duoclongo_level_stars_${authId}`);
            localStorage.removeItem(`duoclongo_level_bounties_${authId}`);
            localStorage.removeItem(`duoclongo_earned_diamonds_${authId}`);
        }
        return user;
    });
}

/**
 * Manually updates the cached in-memory user profile and dispatches change notification.
 * Useful for synchronized services such as the Shop to reconcile purchased items instantly.
 *
 * @param {Object} partialOrFullUser - Partial or full updated user object
 * @param {Object} [options]
 * @param {boolean} [options.syncCloud=false] - Whether to sync immediately to Supabase
 * @returns {Object|null} Updated user object
 */
export function setUserProfileCache(partialOrFullUser, { syncCloud = false } = {}) {
    if (!partialOrFullUser) return currentUser;
    if (currentUser?.role === "admin" && partialOrFullUser.role === "student") setAdminZonePreviewEnabled(false);

    currentUser = normalizeUserData({
        ...(currentUser || DEFAULT_GUEST_PROFILE),
        ...partialOrFullUser
    });

    savePersistedUser(currentUser);
    notifyUserUpdated(currentUser);

    if (syncCloud && currentAuthUser && supabase) {
        syncToCloud(currentUser);
    }

    return { ...currentUser };
}

/**
 * Atomically claims a quest or one-time reward with duplicate-claim protection.
 * Checks both `claimed_quests` and `reward_transactions` and persists to Supabase when cloud-synced.
 *
 * @param {Object} params
 * @param {string} params.rewardKey - Unique idempotency key (e.g. 'prog:prog_u1_mastery', '2026-12-02:daily_lesson', 'global:global_stars_20')
 * @param {"quest_progression"|"quest_daily"|"quest_milestone"|"quest_global"|"npc_encounter"|"level_bounty"} [params.sourceType="quest_daily"]
 * @param {number} [params.xpReward=0]
 * @param {number} [params.diamondsReward=0]
 * @param {string} [params.questTitle="Quest"]
 * @returns {Promise<{ success: boolean, message: string, user: Object }>}
 */
export async function claimQuestReward({
    rewardKey,
    sourceType = "quest_daily",
    xpReward = 0,
    diamondsReward = 0,
    questTitle = "Quest"
} = {}) {
    if (!currentUser) {
        throw new Error("You must be logged in to claim quest rewards.");
    }
    if (!rewardKey) {
        throw new Error("Missing reward key for quest claim.");
    }

    const claimed = Array.isArray(currentUser.claimed_quests) ? [...currentUser.claimed_quests] : [];
    const transactions = Array.isArray(currentUser.reward_transactions) ? [...currentUser.reward_transactions] : [];

    const alreadyInClaims = claimed.includes(rewardKey);
    const alreadyInLedger = transactions.some((tx) => tx && tx.rewardKey === rewardKey);

    if (alreadyInClaims || alreadyInLedger) {
        throw new Error("Reward already claimed.");
    }

    const updatedClaims = [...claimed, rewardKey];
    const txEntry = {
        rewardKey,
        sourceType,
        diamondsAwarded: Number(diamondsReward) || 0,
        xpAwarded: Number(xpReward) || 0,
        claimedAt: new Date().toISOString()
    };
    const updatedTransactions = [...transactions, txEntry];

    if (![xpReward, diamondsReward].every((value) => Number.isSafeInteger(Number(value)) && Number(value) >= 0)) {
        throw new Error("Invalid reward amount.");
    }
    if (sourceType === "quest_daily" && !rewardKey.startsWith(`${getLocalTodayDate()}:`)) {
        throw new Error("This daily quest has expired. Please refresh your quests.");
    }

    let updatedUser;
    if (supabase && currentAuthUser) {
        const authId = currentAuthUser.id;
        // Ledger insertion and balance changes commit together in one DB transaction.
        updatedUser = await enqueueCloudWrite(async () => {
            if (currentAuthUser?.id !== authId) throw new Error("Your account changed. Please try again.");
            if (sourceType === "quest_daily" && !rewardKey.startsWith(`${getLocalTodayDate()}:`)) {
                throw new Error("This daily quest has expired. Please refresh your quests.");
            }
            const before = currentUser;
            const { data, error } = await supabase.rpc("claim_quest_reward", {
                p_reward_key: rewardKey, p_source_type: sourceType,
                p_xp: txEntry.xpAwarded, p_diamonds: txEntry.diamondsAwarded,
                p_today: getLocalTodayDate()
            });
            if (error) {
                if (error.code === "23505") throw new Error("Reward already claimed.");
                // Production resilience: legacy DB RPC (02_phase3_npc_completion.sql) only whitelisted
                // the 4 base NPC IDs and rejects checkpoint-suffixed IDs (_a/_b/_c) with "Unknown NPC encounter".
                const npcId = sourceType === "npc_encounter" && rewardKey.startsWith("npc:") ? rewardKey.slice(4) : null;
                const isLegacyNpcRpcReject = Boolean(
                    npcId
                    && getNpcCaseById(npcId)
                    && (
                        /unknown npc encounter/i.test(error.message || "")
                        || error.code === "PGRST202"
                        || error.code === "42883"
                    )
                );
                if (!isLegacyNpcRpcReject) {
                    const isMissingRpc = error.code === "PGRST202" || error.code === "42883"
                        || /could not find the function|schema cache/i.test(error.message || "");
                    if (isMissingRpc) {
                        throw new Error("Database update required: run supabase/migrations/09_phase6_npc_checkpoint_rewards.sql in Supabase SQL Editor so rewards can be saved.");
                    }
                    throw new Error(error.message || "Could not persist reward. Please try again.");
                }
                // Verify idempotency against authoritative cloud ledger before applying fallback.
                let existingTx = null;
                try {
                    const txQuery = await supabase
                        .from("reward_transactions")
                        .select("reward_key")
                        .eq("user_id", authId)
                        .eq("reward_key", rewardKey)
                        .maybeSingle();
                    existingTx = txQuery?.data || null;
                } catch {
                    // Ledger table may be unavailable; local/profile guards remain authoritative.
                }
                if (currentAuthUser?.id !== authId) throw new Error("Your account changed. Please reload.");
                if (existingTx?.reward_key === rewardKey) throw new Error("Reward already claimed.");

                const todayKey = getLocalTodayDate();
                const mergedClaims = [...new Set([...(currentUser.claimed_quests || []), rewardKey])];
                const mergedNpcs = [...new Set([...(currentUser.completed_npcs || []), npcId])];
                const existingDaily = currentUser.daily_activity && typeof currentUser.daily_activity === "object"
                    ? { ...currentUser.daily_activity }
                    : {};
                const dayStats = existingDaily[todayKey] || {
                    lessonsCompleted: 0,
                    practiceSessions: 0,
                    xpEarned: 0,
                    npcsAssisted: 0
                };
                existingDaily[todayKey] = {
                    ...dayStats,
                    xpEarned: (Number(dayStats.xpEarned) || 0) + txEntry.xpAwarded,
                    npcsAssisted: (Number(dayStats.npcsAssisted) || 0) + 1
                };
                const fallbackUpdated = normalizeUserData({
                    ...currentUser,
                    xp: Math.max(0, (Number(currentUser.xp) || 0) + txEntry.xpAwarded),
                    diamonds: Math.max(0, (currentUser.diamonds ?? 1200) + txEntry.diamondsAwarded),
                    earned_diamonds: Math.max(
                        getEarnedDiamondsCount(currentUser),
                        (Number(currentUser.earned_diamonds) || 0) + Math.max(0, txEntry.diamondsAwarded)
                    ),
                    completed_npcs: mergedNpcs,
                    claimed_quests: mergedClaims,
                    daily_activity: pruneDailyActivity(existingDaily),
                    reward_transactions: [...(currentUser.reward_transactions || []), txEntry],
                    is_cloud: true
                });
                const badgeInfo = getUserBadges(fallbackUpdated);
                fallbackUpdated.unlocked_badges = badgeInfo.badges.filter((b) => b.isUnlocked).map((b) => b.id);

                currentUser = fallbackUpdated;
                savePersistedUser(currentUser);
                notifyUserUpdated(currentUser);

                // Best-effort ledger write + awaited profile write so balance persists across reloads.
                try {
                    await supabase.from("reward_transactions").insert([{
                        user_id: authId,
                        reward_key: rewardKey,
                        source_type: sourceType,
                        diamonds_awarded: txEntry.diamondsAwarded,
                        xp_awarded: txEntry.xpAwarded
                    }]);
                } catch {
                    // Ledger insert may fail if RLS/migration is pending; profile sync below still persists balance.
                }
                await writeCloudProfile(currentUser, authId);
                return { ...currentUser };
            }
            if (currentAuthUser?.id !== authId) throw new Error("Your account changed. Please reload.");
            // Preserve gameplay updates made while the network request was pending.
            const dailyActivity = { ...data.daily_activity };
            for (const [day, stats] of Object.entries(currentUser.daily_activity || {})) {
                const previous = before.daily_activity?.[day] || {};
                const merged = { ...(dailyActivity[day] || {}) };
                for (const field of ["lessonsCompleted", "practiceSessions", "xpEarned", "npcsAssisted"]) {
                    merged[field] = (Number(merged[field]) || 0) + (Number(stats[field]) || 0) - (Number(previous[field]) || 0);
                }
                if (merged.dailyReviewCompleted || stats.dailyReviewCompleted || previous.dailyReviewCompleted) {
                    merged.dailyReviewCompleted = true;
                }
                dailyActivity[day] = merged;
            }
            currentUser = normalizeUserData({ ...currentUser, ...data,
                xp: data.xp + currentUser.xp - before.xp,
                diamonds: data.diamonds + currentUser.diamonds - before.diamonds,
                earned_diamonds: Math.max(
                    getEarnedDiamondsCount(currentUser),
                    (Number(data.earned_diamonds ?? currentUser.earned_diamonds) || 0) + Math.max(0, txEntry.diamondsAwarded)
                ),
                daily_activity: dailyActivity,
                reward_transactions: [...(currentUser.reward_transactions || []), txEntry], is_cloud: true });
            savePersistedUser(currentUser);
            notifyUserUpdated(currentUser);
            return { ...currentUser };
        });
    } else {
        // updateUserProgress commits synchronously before yielding, blocking repeated clicks.
        updatedUser = await updateUserProgress({
            xpToAdd: txEntry.xpAwarded, diamondsToAdd: txEntry.diamondsAwarded,
            claimedQuestsUpdate: updatedClaims, rewardTransactionsUpdate: updatedTransactions,
            completedNpcId: sourceType === "npc_encounter" && rewardKey.startsWith("npc:") ? rewardKey.slice(4) : null
        });
    }

    const parts = [];
    if (txEntry.diamondsAwarded > 0) parts.push(`+${txEntry.diamondsAwarded} Diamonds`);
    if (txEntry.xpAwarded > 0) parts.push(`+${txEntry.xpAwarded} XP`);

    return {
        success: true,
        user: updatedUser,
        message: parts.length > 0
            ? `${questTitle}: Claimed ${parts.join(" and ")}!`
            : `${questTitle} completed!`
    };
}

const pendingNpcCompletions = new Map();

/** Claim and record an NPC together; replays leave all rewards/counters unchanged. */
export async function completeNpcEncounter({ npcId, diamondsReward, xpReward, npcName = "NPC" } = {}) {
    await authReadyPromise;
    if (!currentUser) throw new Error("You must be logged in to complete an encounter.");
    const cleanNpcId = typeof npcId === "string" ? npcId.trim() : "";
    const resolvedCase = getNpcCaseById(cleanNpcId);
    if (!resolvedCase) throw new Error("Unknown NPC encounter.");
    const canonicalNpcId = cleanNpcId || resolvedCase.id;
    const effectiveDiamonds = diamondsReward !== undefined ? Number(diamondsReward) : Number(resolvedCase.diamondsReward ?? 35);
    const effectiveXp = xpReward !== undefined ? Number(xpReward) : Number(resolvedCase.xpReward ?? 20);
    const rewardKey = `npc:${canonicalNpcId}`;
    const accountId = currentUser.id;
    const replay = () => ({
        success: true, alreadyCompleted: true, diamondsAwarded: 0, xpAwarded: 0,
        user: { ...currentUser },
        message: "Encounter completed (practice replay — one-time reward already claimed)."
    });
    if (currentUser.completed_npcs.includes(canonicalNpcId)
        || currentUser.claimed_quests.includes(rewardKey)
        || currentUser.reward_transactions.some((transaction) => transaction?.rewardKey === rewardKey)) return replay();
    const pendingKey = `${accountId}:${canonicalNpcId}`;
    if (pendingNpcCompletions.has(pendingKey)) {
        await pendingNpcCompletions.get(pendingKey);
        if (currentUser?.id !== accountId) throw new Error("Your account changed. Please reload.");
        return replay();
    }
    const completion = (async () => {
        try {
            const result = await claimQuestReward({ rewardKey, sourceType: "npc_encounter",
                diamondsReward: effectiveDiamonds, xpReward: effectiveXp, questTitle: npcName });
            return { ...result, alreadyCompleted: false, diamondsAwarded: effectiveDiamonds, xpAwarded: effectiveXp };
        } catch (error) {
            if (error.message !== "Reward already claimed.") throw error;
            // Another tab/device may have committed the same encounter first.
            if (supabase && currentAuthUser?.id === accountId) {
                const refreshed = await fetchCloudProfile(currentAuthUser);
                if (currentAuthUser?.id !== accountId) throw new Error("Your account changed. Please reload.", { cause: error });
                currentUser = refreshed;
                savePersistedUser(currentUser);
                notifyUserUpdated(currentUser);
            }
            return replay();
        }
    })();
    pendingNpcCompletions.set(pendingKey, completion);
    try {
        return await completion;
    } finally {
        pendingNpcCompletions.delete(pendingKey);
    }
}

/**
 * Claims a daily quest reward (Gems & XP) for the active user.
 * Prevents multiple claims on the same calendar day for the same quest.
 *
 * @param {string} questId - ID of the completed quest
 * @param {number} [xpReward] - XP awarded
 * @param {number} [gemsReward] - Gems awarded
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function claimDailyQuest(questId, xpReward = 0, gemsReward = 0) {
    const today = getLocalTodayDate();
    return claimQuestReward({
        rewardKey: `${today}:${questId}`,
        sourceType: "quest_daily",
        xpReward,
        diamondsReward: gemsReward,
        questTitle: "Daily Quest"
    });
}

/**
 * Deducts 1 heart from the active user's profile upon an incorrect answer in a standard lesson.
 * Minimum heart count is 0.
 *
 * @returns {Promise<number>} Updated hearts count
 */
export async function deductHeart() {
    if (!currentUser) return MAX_HEARTS;

    const currentHearts = typeof currentUser.hearts === "number" ? currentUser.hearts : MAX_HEARTS;
    const newHearts = Math.max(0, currentHearts - 1);

    currentUser = {
        ...currentUser,
        hearts: newHearts
    };

    savePersistedUser(currentUser);
    notifyUserUpdated(currentUser);
    if (supabase) syncToCloud(currentUser);

    return newHearts;
}

/**
 * Restores hearts for the active user's profile (e.g. upon completing a practice session).
 * Maximum heart count is MAX_HEARTS (5).
 *
 * @param {number} [amount=1] - Number of hearts to restore
 * @returns {Promise<number>} Updated hearts count
 */
export async function restoreHeart(amount = 1) {
    if (!currentUser) return MAX_HEARTS;

    const currentHearts = typeof currentUser.hearts === "number" ? currentUser.hearts : MAX_HEARTS;
    const newHearts = Math.min(MAX_HEARTS, currentHearts + Math.max(1, amount));

    currentUser = {
        ...currentUser,
        hearts: newHearts
    };

    savePersistedUser(currentUser);
    notifyUserUpdated(currentUser);
    if (supabase) syncToCloud(currentUser);

    return newHearts;
}

/**
 * Applies a theme attribute to document.documentElement.
 * When themeId is null, empty, or 'default', removes the attribute so classic dark mode applies.
 *
 * @param {string|null} themeId
 */
export function applyThemeToDocument(themeId) {
    if (typeof document === "undefined") return;
    const target = (!themeId || themeId === "default") ? null : themeId;

    if (!target) {
        document.documentElement.removeAttribute("data-theme");
        document.body?.removeAttribute("data-theme");
    } else {
        document.documentElement.setAttribute("data-theme", target);
        document.body?.setAttribute("data-theme", target);
    }
}

/**
 * Retrieves the active equipped theme ID from user profile or local storage.
 *
 * @returns {string|null}
 */
export function getActiveEquippedTheme() {
    if (currentUser?.equipped_theme) {
        return currentUser.equipped_theme;
    }
    if (typeof localStorage !== "undefined") {
        const stored = localStorage.getItem("duoclongo_active_theme");
        return stored && stored !== "default" ? stored : null;
    }
    return null;
}

/**
 * Equips an owned site theme, updates profile state, persists, and immediately sets data-theme.
 *
 * @param {string|null} themeId - ID of theme to equip, or null/'default' to unequip/reset
 * @returns {Promise<{ success: boolean, equipped_theme: string|null }>}
 */
export async function equipTheme(themeId) {
    const targetTheme = (!themeId || themeId === "default") ? null : themeId;
    const userId = currentUser?.id || "guest";

    let storedOwned = [];
    if (typeof localStorage !== "undefined") {
        try {
            storedOwned = JSON.parse(localStorage.getItem(`duoclongo_owned_themes_${userId}`) || "[]");
        } catch {
            // Ignore corrupted local theme cache
        }
    }

    if (!currentUser) {
        // Guest mode fallback
        applyThemeToDocument(targetTheme);
        if (typeof localStorage !== "undefined") {
            if (targetTheme) {
                localStorage.setItem("duoclongo_active_theme", targetTheme);
            } else {
                localStorage.removeItem("duoclongo_active_theme");
            }
        }
        return { success: true, equipped_theme: targetTheme };
    }

    const effectiveOwned = Array.from(new Set([...(currentUser.owned_themes || []), ...storedOwned]));
    currentUser.owned_themes = effectiveOwned;

    // Verify ownership if equipping a custom theme
    if (targetTheme && !effectiveOwned.includes(targetTheme)) {
        throw new Error("You must purchase this theme from the Shop before equipping it.");
    }

    currentUser = {
        ...currentUser,
        equipped_theme: targetTheme
    };

    savePersistedUser(currentUser);
    applyThemeToDocument(targetTheme);

    if (typeof localStorage !== "undefined") {
        if (targetTheme) {
            localStorage.setItem(`duoclongo_equipped_theme_${userId}`, targetTheme);
            localStorage.setItem("duoclongo_active_theme", targetTheme);
        } else {
            localStorage.removeItem(`duoclongo_equipped_theme_${userId}`);
            localStorage.removeItem("duoclongo_active_theme");
        }
    }

    notifyUserUpdated(currentUser);
    if (supabase) syncToCloud(currentUser);

    return {
        success: true,
        equipped_theme: targetTheme
    };
}

/**
 * Resets demo user progress back to the baseline src/data/user.json template.
 * Clears local storage keys and dispatches state update notification.
 *
 * @returns {Object} Fresh baseline demo user profile
 */
export function resetDemoUserProgress() {
    clearNarrativeCache(currentUser?.id);
    clearNarrativeCache(DEFAULT_GUEST_PROFILE.id);
    if (typeof window !== "undefined" && window.localStorage) {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
            window.localStorage.removeItem("duoclongo_active_theme");
            if (currentUser?.id) {
                window.localStorage.removeItem(`duoclongo_owned_themes_${currentUser.id}`);
                window.localStorage.removeItem(`duoclongo_equipped_theme_${currentUser.id}`);
                window.localStorage.removeItem(`duoclongo_claimed_quests_${currentUser.id}`);
                window.localStorage.removeItem(`duoclongo_earned_diamonds_${currentUser.id}`);
                const prefix = `lasa_daily_review_done_${currentUser.id}_`;
                Object.keys(window.localStorage).forEach((key) => {
                    if (key.startsWith(prefix)) window.localStorage.removeItem(key);
                });
            }
        } catch {
            // Ignore storage write errors
        }
    }

    currentUser = normalizeUserData(DEFAULT_GUEST_PROFILE);
    savePersistedUser(currentUser);
    applyThemeToDocument(null);
    notifyUserUpdated(currentUser);
    return { ...currentUser };
}

/**
 * Exports the current local user progress state as a formatted JSON string.
 *
 * @returns {string} Formatted JSON representation of current learner state
 */
export function exportUserDataJson() {
    return JSON.stringify(currentUser || DEFAULT_GUEST_PROFILE, null, 2);
}

function defaultCustomizationState() {
    return { owned_avatars: ["default_male", "default_female"], owned_emblems: [],
        equipped_avatar: "default_male", equipped_emblem: null, owned_pilly_costumes: ["costume_intern"], equipped_pilly_costume: null, owned_borders: ["border_none"], equipped_border: null, performance_stats: normalizePerformanceStats(null) };
}

export function recordAnswerAnalytics({ driver, isCorrect } = {}) {
    if (!currentUser) return null;
    const key = CHALLENGE_DRIVERS.some((entry) => entry.id === driver) ? driver : "look_alike";
    const stats = normalizePerformanceStats(currentUser.performance_stats);
    stats.totalAnswered++;
    stats.totalCorrect += isCorrect ? 1 : 0;
    stats.byDriver[key].answered++;
    stats.byDriver[key][isCorrect ? "correct" : "errors"]++;
    return setUserProfileCache({ performance_stats: stats }, { syncCloud: true });
}

const cosmeticTypes = {
    avatar: { find: getAvatarById, owned: "owned_avatars", equipped: "equipped_avatar", fallback: "default_male" },
    emblem: { find: getEmblemById, owned: "owned_emblems", equipped: "equipped_emblem", fallback: null },
    pilly_costume: { find: getPillyCostumeById, owned: "owned_pilly_costumes", equipped: "equipped_pilly_costume", fallback: null },
    border: { find: getProfileBorderById, owned: "owned_borders", equipped: "equipped_border", fallback: null }
};
async function equipCosmetic(category, id) {
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) throw new Error("Your account changed. Please try again.");
        const config = cosmeticTypes[category];
        const target = category === "border" && id === "border_none" ? null : (id || config.fallback);
        const item = config.find(target);
        if (target && !item) throw new Error("Unknown cosmetic item.");
        const ownedKey = config.owned;
        if (target && !item.isDefault && !currentUser[ownedKey].includes(target)) throw new Error("Purchase this cosmetic before equipping it.");
        const equippedKey = config.equipped;
        return setUserProfileCache({ [equippedKey]: target }, { syncCloud: true });
    });
}
export const equipAvatar = (id) => equipCosmetic("avatar", id);
export const equipEmblem = (id) => equipCosmetic("emblem", id);
export const equipPillyCostume = (id) => equipCosmetic("pilly_costume", id);
export const equipProfileBorder = (id) => equipCosmetic("border", id);

/**
 * Sets the learner's customized showcase badges (up to 3 unlocked achievement badges).
 * Persists inside performance_stats JSONB for zero-migration local + Supabase cloud sync.
 * @param {string[]} badgeIds
 * @returns {Promise<{ ok: boolean, pinnedIds: string[], user: Object|null, error?: string }>}
 */
export async function setPinnedBadges(badgeIds = []) {
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) {
            return { ok: false, pinnedIds: [], user: null, error: "Your account changed. Please try again." };
        }
        const unlockedIds = new Set(
            getUserBadges(currentUser).badges.filter((b) => b.isUnlocked).map((b) => b.id)
        );
        const sanitized = [...new Set(
            (Array.isArray(badgeIds) ? badgeIds : []).filter((id) => typeof id === "string" && unlockedIds.has(id))
        )].slice(0, MAX_SHOWCASE_BADGES);

        const nextStats = {
            ...normalizePerformanceStats(currentUser.performance_stats),
            pinned_badges: sanitized,
            pinned_badges_customized: true
        };
        const user = setUserProfileCache({ performance_stats: nextStats }, { syncCloud: true });
        return { ok: true, pinnedIds: sanitized, user };
    });
}

/**
 * Toggles an unlocked achievement badge in or out of the learner's 3-slot profile header showcase.
 * @param {string} badgeId
 * @returns {Promise<{ ok: boolean, pinned?: boolean, pinnedIds: string[], user: Object|null, error?: string }>}
 */
export async function togglePinnedBadge(badgeId) {
    if (typeof badgeId !== "string" || !badgeId.trim()) {
        return { ok: false, pinnedIds: [], user: currentUser, error: "Invalid badge ID." };
    }
    const targetId = badgeId.trim();
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) {
            return { ok: false, pinnedIds: [], user: null, error: "Your account changed. Please try again." };
        }
        const summary = getUserBadges(currentUser);
        const unlockedIds = new Set(summary.badges.filter((b) => b.isUnlocked).map((b) => b.id));
        const showcase = getShowcasedBadges(currentUser, summary);
        const currentIds = showcase.effectiveIds;

        if (!unlockedIds.has(targetId)) {
            return {
                ok: false,
                pinnedIds: currentIds,
                user: currentUser,
                error: "Unlock this achievement badge before showcasing it on your profile."
            };
        }

        const isAlreadyShown = currentIds.includes(targetId);
        let nextPinned;
        if (isAlreadyShown) {
            nextPinned = currentIds.filter((id) => id !== targetId);
        } else {
            if (currentIds.length >= MAX_SHOWCASE_BADGES) {
                return {
                    ok: false,
                    pinnedIds: currentIds,
                    user: currentUser,
                    error: `You can showcase up to ${MAX_SHOWCASE_BADGES} badges. Remove one first to pin another.`
                };
            }
            nextPinned = [...currentIds, targetId];
        }

        const nextStats = {
            ...normalizePerformanceStats(currentUser.performance_stats),
            pinned_badges: nextPinned,
            pinned_badges_customized: true
        };
        const user = setUserProfileCache({ performance_stats: nextStats }, { syncCloud: true });
        return {
            ok: true,
            pinned: !isAlreadyShown,
            pinnedIds: nextPinned,
            user
        };
    });
}

// Uses the same queue as profile saves and quest/NPC rewards to avoid stale writes.
export async function purchaseCosmeticItem(category, itemId) {
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(async () => {
        if (!currentUser || currentUser.id !== accountId) throw new Error("Your account changed. Please try again.");
        const config = Object.hasOwn(cosmeticTypes, category) ? cosmeticTypes[category] : null;
        const item = config?.find(itemId);
        if (!item) throw new Error("Unknown cosmetic item.");
        const ownedKey = config.owned;
        const equippedKey = config.equipped;
        if (item.milestoneOnly) throw new Error(`Unlock this exclusive reward by reaching Level ${item.minLevel}!`);
        if (getLevelProgress(currentUser.xp).level < (item.minLevel || 1)) throw new Error(`Requires Level ${item.minLevel} to purchase.`);
        if (item.isDefault || currentUser[ownedKey].includes(itemId)) throw new Error("You already own this cosmetic.");
        if (currentUser.diamonds < item.cost) throw new Error("Not enough diamonds.");
        let updates;
        if (currentUser.is_cloud) {
            if (!supabase || currentAuthUser?.id !== accountId) throw new Error("Cloud account unavailable. Please sign in again.");
            const before = currentUser;
            const { data, error } = await supabase.rpc("purchase_cosmetic_item", { p_category: category, p_item_id: itemId, p_cost: item.cost });
            if (error) {
                const isMissingRpc = error.code === "PGRST202" || error.code === "42883"
                    || /could not find the function|schema cache/i.test(error.message || "");
                if (isMissingRpc) {
                    throw new Error("Database update required: run supabase/migrations/06_phase415_leveling_cosmetics.sql in Supabase SQL Editor to enable cosmetic purchases.");
                }
                throw new Error(error.message || "Cloud purchase failed. Please try again.");
            }
            if (currentAuthUser?.id !== accountId) throw new Error("Your account changed. Please reload.");
            if (!data || !Number.isFinite(data.diamonds) || !Array.isArray(data[ownedKey]) || !data[ownedKey].includes(itemId)) throw new Error("Invalid cloud purchase response. Please reload.");
            // Preserve local learning rewards earned while the RPC was pending.
            updates = { ...data, diamonds: data.diamonds + currentUser.diamonds - before.diamonds };
        } else {
            updates = { diamonds: currentUser.diamonds - item.cost,
                [ownedKey]: [...currentUser[ownedKey], itemId], [equippedKey]: itemId };
        }
        const user = setUserProfileCache(updates);
        return { success: true, item, user, message: `Unlocked & equipped ${item.name}!` };
    });
}


function cleanNarrativeBeats(value) {
    return [...new Set((Array.isArray(value) ? value : []).filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim()))];
}

function cleanSeenLasaPairs(value) {
    return [...new Set((Array.isArray(value) ? value : []).filter(id => typeof id === "string" && id.trim()).map(id => id.trim()))];
}

function mergeNarrativeCache(profile) {
    if (!profile?.id || typeof localStorage === "undefined") return profile;
    let cachedOnboarding = false;
    let cachedBeats = [];
    let cachedTerms = [];
    let cachedGuides = {};
    try { cachedOnboarding = localStorage.getItem(`duoclongo_onboarding_completed_${profile.id}`) === "true"; } catch { /* Storage may be unavailable. */ }
    try { cachedBeats = cleanNarrativeBeats(JSON.parse(localStorage.getItem(`duoclongo_seen_beats_${profile.id}`) || "[]")); } catch { /* Ignore corrupt cache. */ }
    try { cachedGuides = normalizeSeenGuides(JSON.parse(localStorage.getItem(`duoclongo_seen_guides_${profile.id}`) || "{}")); } catch { /* Ignore corrupt cache. */ }
    try { cachedTerms = cleanSeenLasaPairs(JSON.parse(localStorage.getItem(`duoclongo_seen_terms_${profile.id}`) || "[]")); } catch { /* Ignore corrupt cache. */ }
    const seenGuides = normalizeSeenGuides({ ...profile.seen_guides, ...cachedGuides }, profile.has_completed_onboarding || cachedOnboarding);
    return { ...profile, seen_lasa_pairs: cleanSeenLasaPairs([...(profile.seen_lasa_pairs || []), ...cachedTerms]), seen_guides: seenGuides, has_completed_onboarding: Boolean(profile.has_completed_onboarding || cachedOnboarding || seenGuides.learn),
        seen_narrative_beats: cleanNarrativeBeats([...(profile.seen_narrative_beats || []), ...cachedBeats]) };
}

function cacheNarrativeState(user) {
    if (!user?.id || typeof localStorage === "undefined") return;
    try { localStorage.setItem(`duoclongo_onboarding_completed_${user.id}`, JSON.stringify(user.has_completed_onboarding)); } catch { /* Keep in-memory state available. */ }
    try { localStorage.setItem(`duoclongo_seen_guides_${user.id}`, JSON.stringify(user.seen_guides)); } catch { /* Keep in-memory state available. */ }
    try { localStorage.setItem(`duoclongo_seen_terms_${user.id}`, JSON.stringify(user.seen_lasa_pairs)); } catch { /* Keep in-memory state available. */ }
    try { localStorage.setItem(`duoclongo_seen_beats_${user.id}`, JSON.stringify(user.seen_narrative_beats)); } catch { /* Keep in-memory state available. */ }
}

function clearNarrativeCache(userId) {
    if (!userId || typeof localStorage === "undefined") return;
    try { localStorage.removeItem(`duoclongo_onboarding_completed_${userId}`); } catch { /* Storage may be unavailable. */ }
    try { localStorage.removeItem(`duoclongo_seen_guides_${userId}`); } catch { /* Storage may be unavailable. */ }
    try { localStorage.removeItem(`duoclongo_seen_terms_${userId}`); } catch { /* Storage may be unavailable. */ }
    try { localStorage.removeItem(`duoclongo_seen_beats_${userId}`); } catch { /* Storage may be unavailable. */ }
}

function isNarrativeColumnMissing(error) {
    return Boolean(error && /has_completed_onboarding|seen_narrative_beats/i.test(error.message || "")
        && (error.code === "42703" || error.code === "PGRST204" || /column|schema cache/i.test(error.message || "")));
}

async function updateNarrativeState(beatId) {
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) throw new Error("Your account changed. Please try again.");
        const updates = beatId ? { seen_narrative_beats: cleanNarrativeBeats([...currentUser.seen_narrative_beats, beatId]) }
            : { has_completed_onboarding: true };
        const user = setUserProfileCache(updates, { syncCloud: true });
        cacheNarrativeState(user);
        return user;
    });
}
export const markOnboardingComplete = () => markGuideSeen("learn");
export async function markNarrativeBeatSeen(beatId) {
    if (typeof beatId !== "string" || !beatId.trim()) throw new Error("Missing narrative beat ID.");
    return updateNarrativeState(beatId.trim());
}


export function normalizeSeenGuides(rawSeenGuides, hasCompletedOnboarding = false) {
    const entries = rawSeenGuides && typeof rawSeenGuides === "object" && !Array.isArray(rawSeenGuides)
        ? Object.entries(rawSeenGuides).filter(([key, value]) => key.trim() && value).map(([key]) => [key.trim(), true]) : [];
    const guides = Object.fromEntries(entries);
    if (hasCompletedOnboarding) guides.learn = true;
    return guides;
}

export async function markGuideSeen(guideId) {
    if (typeof guideId !== "string" || !guideId.trim()) throw new Error("Missing guide ID.");
    const id = guideId.trim();
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) throw new Error("Your account changed. Please try again.");
        const user = setUserProfileCache({ seen_guides: { ...currentUser.seen_guides, [id]: true },
            ...(id === "learn" ? { has_completed_onboarding: true } : {}) }, { syncCloud: true });
        cacheNarrativeState(user);
        return user;
    });
}

export async function markLasaPairsSeen(pairIds = []) {
    const incoming = cleanSeenLasaPairs(pairIds);
    await authReadyPromise;
    const accountId = currentUser?.id;
    return enqueueCloudWrite(() => {
        if (!currentUser || currentUser.id !== accountId) throw new Error("Your account changed. Please try again.");
        const merged = cleanSeenLasaPairs([...currentUser.seen_lasa_pairs, ...incoming]);
        if (merged.length === currentUser.seen_lasa_pairs.length) return currentUser;
        const user = setUserProfileCache({ seen_lasa_pairs: merged }, { syncCloud: true });
        cacheNarrativeState(user);
        return user;
    });
}

// Preserve the rest of the profile while migrations 04, 05, 08 and/or 10 are pending.
async function updateCompatibleProfile(payload, authId) {
    const compatible = { ...payload };
    for (let attempt = 0; attempt < 8; attempt++) {
        const result = await supabase.from("profiles").update(compatible).eq("id", authId);
        if (!result.error) return result;
        const msg = result.error.message || "";
        const isMissingCol = ["42703", "PGRST204"].includes(result.error.code) || /column|schema cache/i.test(msg);
        if (isMissingCol && /first_name|last_name|birthday|earned_diamonds/i.test(msg)
            && ("first_name" in compatible || "last_name" in compatible || "birthday" in compatible || "earned_diamonds" in compatible)) {
            delete compatible.first_name;
            delete compatible.last_name;
            delete compatible.birthday;
            delete compatible.earned_diamonds;
        } else if (isMissingCol && /assigned_form|pre_form|post_form|class_code/i.test(msg)
            && ("assigned_form" in compatible || "pre_form" in compatible || "post_form" in compatible || "class_code" in compatible)) {
            delete compatible.assigned_form;
            delete compatible.pre_form;
            delete compatible.post_form;
            delete compatible.class_code;
        } else if (/seen_lasa_pairs/i.test(msg) && "seen_lasa_pairs" in compatible && isMissingCol) {
            delete compatible.seen_lasa_pairs;
        } else if (/seen_guides/i.test(msg) && "seen_guides" in compatible) {
            delete compatible.seen_guides;
        } else if (isNarrativeColumnMissing(result.error) && "has_completed_onboarding" in compatible) {
            delete compatible.has_completed_onboarding;
            delete compatible.seen_narrative_beats;
        } else return result;
    }
    return { error: { message: "Profile migration compatibility retry failed." } };
}

export async function updateOwnProfile(updates = {}, options = {}) {
    const current = currentUser || await getCurrentUser();
    if (!current) {
        return { ok: false, error: "Sign in to update your profile." };
    }

    const check = validateProfileDraft({
        firstName: updates.firstName ?? updates.first_name ?? current.first_name ?? "",
        lastName: updates.lastName ?? updates.last_name ?? current.last_name ?? "",
        displayName: updates.displayName ?? updates.display_name ?? "",
        username: updates.username ?? current.username ?? "",
        birthday: updates.birthday !== undefined ? updates.birthday : (current.birthday ?? "")
    });
    if (!check.valid) {
        return { ok: false, errors: check.errors, error: Object.values(check.errors)[0] || "Please fix the highlighted fields." };
    }

    const { first_name, last_name, display_name, username, birthday } = check.normalized;
    const isCloudAccount = Boolean(isSupabaseConfigured && supabase && (currentAuthUser?.id || current.is_cloud));

    if (isCloudAccount && !options.forceDemo) {
        const authId = currentAuthUser?.id || current.id;
        try {
            if (username.toLowerCase() !== String(current.username || "").toLowerCase()) {
                const { data: conflictRows, error: conflictErr } = await supabase
                    .from("profiles")
                    .select("id")
                    .ilike("username", username)
                    .neq("id", authId)
                    .limit(1);
                if (!conflictErr && Array.isArray(conflictRows) && conflictRows.length > 0) {
                    return {
                        ok: false,
                        errors: { username: "An account already uses this username." },
                        error: "An account already uses this username."
                    };
                }
            }

            const payload = {
                first_name,
                last_name,
                display_name,
                username,
                birthday,
                updated_at: new Date().toISOString()
            };

            let metadataFallback = false;
            const { error } = await updateCompatibleProfile(payload, authId);
            if (error) {
                const msg = error.message || "";
                if (error.code === "23505" || /duplicate key|unique/i.test(msg)) {
                    return {
                        ok: false,
                        errors: { username: "An account already uses this username." },
                        error: "An account already uses this username."
                    };
                }
                return { ok: false, error: msg || "Could not save profile changes. Please try again." };
            }

            const { error: metaErr } = await supabase.auth.updateUser({
                data: { first_name, last_name, display_name, username, birthday }
            });
            if (metaErr) {
                console.warn("[updateOwnProfile] auth metadata sync warning:", metaErr.message);
            }

            const { error: colProbeErr } = await supabase
                .from("profiles")
                .select("first_name, last_name, birthday")
                .eq("id", authId)
                .maybeSingle();
            if (colProbeErr && (["42703", "PGRST204"].includes(colProbeErr.code) || /column|schema cache/i.test(colProbeErr.message || ""))) {
                metadataFallback = true;
            }

            const updated = setUserProfileCache({
                first_name,
                last_name,
                display_name,
                username,
                birthday
            }, { syncCloud: false });

            return { ok: true, user: updated, metadataFallback };
        } catch (err) {
            return { ok: false, error: err?.message || "Could not save profile changes." };
        }
    }

    try {
        const accounts = await import("./accountService.js");
        const directory = await accounts.listAccounts(current);
        if (directory.ok && Array.isArray(directory.accounts)) {
            const clash = directory.accounts.some(
                (acct) => acct.id !== current.id && String(acct.username || "").trim().toLowerCase() === username
            );
            if (clash) {
                return {
                    ok: false,
                    errors: { username: "An account already uses this username." },
                    error: "An account already uses this username."
                };
            }
        }
        const updated = setUserProfileCache({
            first_name,
            last_name,
            display_name,
            username,
            birthday
        });
        await accounts.listAccounts(updated);
        if (typeof window !== "undefined") {
            try {
                const key = "lasa_quest_demo_profiles_v1";
                const saved = JSON.parse(window.localStorage.getItem(key) || "{}");
                saved[updated.id] = { ...updated };
                window.localStorage.setItem(key, JSON.stringify(saved));
            } catch {
                // Keep primary localStorage profile copy
            }
        }
        return { ok: true, user: updated, demo: true };
    } catch (err) {
        return { ok: false, error: err?.message || "Could not save profile changes locally." };
    }
}

export async function setUserRole(role) {
    const current = currentUser || await getCurrentUser();
    if (isSupabaseConfigured && role === "admin" && current.role !== "admin") throw new Error("Admin roles are managed by an Admin in Accounts.");
    if (role !== "admin") setAdminZonePreviewEnabled(false);
    const nextRole = role === "admin" ? "admin" : "student";
    const accounts = await import("./accountService.js");
    if (isSupabaseConfigured) {
        if (current.role === nextRole) return current;
        const result = await accounts.updateAccount(current.id, { role: nextRole }, current);
        if (!result.ok) throw new Error(result.error || Object.values(result.errors || {}).join(" "));
        return getCurrentUser();
    }
    const directory = await accounts.listAccounts(current);
    if (!directory.ok) throw new Error(directory.error);
    const guard = accounts.accountChangeGuard(current, { role: nextRole }, directory.accounts, current);
    if (guard) throw new Error(guard);
    const updated = setUserProfileCache({ ...current, role: nextRole });
    await accounts.listAccounts(updated);
    return updated;
}

const demoProfiles = new Map();
export function activateDemoAccount(account) {
    if (isSupabaseConfigured) throw new Error("Demo accounts are unavailable in Live Mode.");
    const key = "lasa_quest_demo_profiles_v1";
    let saved = {};
    try { saved = typeof window !== "undefined" ? JSON.parse(window.localStorage.getItem(key) || "{}") : Object.fromEntries(demoProfiles); } catch { /* Keep the in-memory profiles. */ }
    if (currentUser?.id) saved[currentUser.id] = { ...currentUser };
    const identity = account || { ...DEFAULT_GUEST_PROFILE, id: "demo_guest", email: "guest@lasa-demo.edu", role: "student", is_active: true };
    const profile = saved[identity.id] || { ...DEFAULT_GUEST_PROFILE, xp: 0, level_stars: {}, completed_lessons: [], completed_npcs: [] };
    setAdminZonePreviewEnabled(false);
    const result = setUserProfileCache(mergeNarrativeCache({ ...profile, id: identity.id, email: identity.email, display_name: identity.display_name, username: identity.username, role: identity.role, is_active: identity.is_active !== false, is_cloud: false }));
    saved[identity.id] = result;
    for (const [id, value] of Object.entries(saved)) demoProfiles.set(id, value);
    if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(saved));
    return result;
}
