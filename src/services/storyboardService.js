import storyboardsData from "../data/storyboards.json" with { type: "json" };
import { getCurrentUser, updateUserProgress } from "./userService.js";

const STORAGE_KEY_PREFIX = "duoclongo_completed_storyboards_";

/**
 * Normalizes completed storyboard IDs for the user.
 */
function getStoredCompletedStoryboards(userId) {
    if (typeof localStorage === "undefined" || !userId) return [];
    try {
        const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function persistCompletedStoryboards(userId, list) {
    if (typeof localStorage === "undefined" || !userId) return;
    try {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(list));
    } catch (e) {
        console.warn("Failed to persist completed storyboards:", e);
    }
}

/**
 * Fetches all storyboards with current user completion status.
 * @returns {Promise<Array>} List of storyboards with `isCompleted` flag.
 */
export async function getAllStoryboards() {
    const user = await getCurrentUser();
    const completedList = user?.completed_storyboards || getStoredCompletedStoryboards(user?.id);

    return storyboardsData.map((story) => {
        const isCompleted = completedList.includes(story.id);
        return {
            ...story,
            isCompleted
        };
    });
}

/**
 * Retrieves a single storyboard by ID with completion status.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getStoryboardById(id) {
    const story = storyboardsData.find((s) => s.id === id);
    if (!story) return null;

    const user = await getCurrentUser();
    const completedList = user?.completed_storyboards || getStoredCompletedStoryboards(user?.id);
    const isCompleted = completedList.includes(story.id);

    return {
        ...story,
        isCompleted
    };
}

/**
 * Completes a storyboard, awards XP and Diamonds, and updates user profile.
 * Follows the "soft reward" gamification model: first-time completion awards full XP and diamonds;
 * replays provide review value without duplicating diamond farming.
 *
 * @param {string} storyboardId
 * @returns {Promise<Object>} Result with rewards and status
 */
export async function completeStoryboard(storyboardId) {
    const story = storyboardsData.find((s) => s.id === storyboardId);
    if (!story) {
        throw new Error(`Storyboard with ID "${storyboardId}" not found.`);
    }

    const user = await getCurrentUser();
    const currentCompleted = user?.completed_storyboards || getStoredCompletedStoryboards(user?.id);
    const isFirstCompletion = !currentCompleted.includes(storyboardId);

    const xpToAward = isFirstCompletion ? (story.xpReward || 25) : 5; // Modest replay XP
    const diamondsToAward = isFirstCompletion ? (story.diamondReward || 15) : 0;

    let updatedCompleted = currentCompleted;
    if (isFirstCompletion) {
        updatedCompleted = [...currentCompleted, storyboardId];
        persistCompletedStoryboards(user?.id, updatedCompleted);
    }

    // Update in-memory user and dispatch update event
    if (user) {
        await updateUserProgress({
            xpToAdd: xpToAward,
            diamondsToAdd: diamondsToAward,
            completedStoryboardId: isFirstCompletion ? storyboardId : null
        });
    }

    return {
        success: true,
        storyboardId,
        title: story.title,
        isFirstCompletion,
        xpEarned: xpToAward,
        diamondsEarned: diamondsToAward,
        totalCompletedCount: updatedCompleted.length
    };
}

/**
 * Returns overall storyboard completion metrics for statistics & profile.
 * @returns {Promise<Object>}
 */
export async function getStoryboardStats() {
    const all = await getAllStoryboards();
    const totalStories = all.length;
    const completedCount = all.filter((s) => s.isCompleted).length;
    const totalXpAvailable = all.reduce((sum, s) => sum + (s.xpReward || 0), 0);
    const totalDiamondsAvailable = all.reduce((sum, s) => sum + (s.diamondReward || 0), 0);

    return {
        totalStories,
        completedCount,
        totalXpAvailable,
        totalDiamondsAvailable,
        percentComplete: totalStories > 0 ? Math.round((completedCount / totalStories) * 100) : 0
    };
}
