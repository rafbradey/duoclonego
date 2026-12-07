export const DIAMOND_FLY_EVENT = "duoclongo:diamond-fly";
export const XP_FLY_EVENT = "duoclongo:xp-fly";
export const REWARD_FLY_ARRIVE_EVENT = "duoclongo:reward-fly-arrive";
const MAP_REWARD_STORAGE_KEY = "duoclongo:pending-map-diamond-reward";
const MAP_REWARD_TTL_MS = 5 * 60 * 1000;

function normalizeSourceRect(fromRect) {
    return fromRect && typeof fromRect.left === "number" && typeof fromRect.top === "number"
        ? {
            left: fromRect.left,
            top: fromRect.top,
            width: Number(fromRect.width) || 0,
            height: Number(fromRect.height) || 0
        }
        : null;
}

/**
 * Triggers a curved flying-diamond burst from a reward source rect
 * directly into the currently visible `[data-hud-diamonds]` HUD counter.
 *
 * @param {Object} [options]
 * @param {{ left: number, top: number, width: number, height: number }|DOMRect|null} [options.fromRect]
 * @param {number} [options.count=8] - Number of diamond particles (clamped to 6..10)
 * @param {number} [options.diamonds=0] - Optional diamond reward amount
 */
export function triggerDiamondFly({ fromRect = null, count = 8, diamonds = 0 } = {}) {
    if (typeof window === "undefined") return;
    const normalizedRect = normalizeSourceRect(fromRect);
    const clampedCount = Math.min(10, Math.max(6, Math.round(Number(count) || 8)));
    window.dispatchEvent(new CustomEvent(DIAMOND_FLY_EVENT, {
        detail: {
            fromRect: normalizedRect,
            count: clampedCount,
            diamonds: Number(diamonds) || 0
        }
    }));
}

/**
 * Triggers a curved flying-XP-star burst from a reward source rect
 * directly into the currently visible `[data-hud-xp]` HUD badge / XP bar.
 *
 * @param {Object} [options]
 * @param {{ left: number, top: number, width: number, height: number }|DOMRect|null} [options.fromRect]
 * @param {number} [options.count=7] - Number of XP star particles (clamped to 5..10)
 * @param {number} [options.xp=0] - Optional XP reward amount
 */
export function triggerXpFly({ fromRect = null, count = 7, xp = 0 } = {}) {
    if (typeof window === "undefined") return;
    const normalizedRect = normalizeSourceRect(fromRect);
    const clampedCount = Math.min(10, Math.max(5, Math.round(Number(count) || 7)));
    window.dispatchEvent(new CustomEvent(XP_FLY_EVENT, {
        detail: {
            fromRect: normalizedRect,
            count: clampedCount,
            xp: Number(xp) || 0
        }
    }));
}

/**
 * Dispatches an arrival notification when the first particle of a burst lands on its HUD target
 * so the HUD counter count-up starts in tight visual sync.
 */
export function notifyRewardFlyArrival({ kind = "diamond", amount = 0 } = {}) {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent(REWARD_FLY_ARRIVE_EVENT, {
        detail: { kind, amount: Number(amount) || 0 }
    }));
}

/**
 * Computes a well-proportioned particle count (6..10) from a diamond reward value.
 */
export function getDiamondBurstCount(diamondsReward = 0) {
    const amount = Number(diamondsReward) || 0;
    if (amount >= 50) return 10;
    if (amount >= 30) return 8;
    if (amount >= 15) return 7;
    return 6;
}

/**
 * Computes a well-proportioned star particle count (5..10) from an XP reward value.
 */
export function getXpBurstCount(xpReward = 0) {
    const amount = Number(xpReward) || 0;
    if (amount >= 60) return 10;
    if (amount >= 35) return 8;
    if (amount >= 20) return 7;
    return 6;
}

/**
 * Stores a one-time pending map diamond burst payload in sessionStorage so
 * returning to /learn launches diamonds directly from the completed node.
 */
export function queueMapDiamondReward({ completedNodeId, diamondsEarned, userId = null } = {}) {
    if (typeof window === "undefined" || typeof window.sessionStorage === "undefined") return null;
    const nodeId = typeof completedNodeId === "string" ? completedNodeId.trim() : "";
    const diamonds = Number(diamondsEarned) || 0;
    if (!nodeId || diamonds <= 0) return null;
    const payload = {
        token: `${nodeId}:${diamonds}:${Date.now()}`,
        completedNodeId: nodeId,
        diamondsEarned: diamonds,
        userId: userId || null,
        createdAt: Date.now()
    };
    try {
        window.sessionStorage.setItem(MAP_REWARD_STORAGE_KEY, JSON.stringify(payload));
    } catch {
        // Ignore storage quota/privacy mode failures
    }
    return payload;
}

/**
 * Reads (without consuming) any valid one-time pending map diamond reward for the active user.
 */
export function peekMapDiamondReward(userId = null) {
    if (typeof window === "undefined" || typeof window.sessionStorage === "undefined") return null;
    try {
        const raw = window.sessionStorage.getItem(MAP_REWARD_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.completedNodeId !== "string" || !(Number(parsed.diamondsEarned) > 0)) {
            window.sessionStorage.removeItem(MAP_REWARD_STORAGE_KEY);
            return null;
        }
        if (parsed.createdAt && Date.now() - Number(parsed.createdAt) > MAP_REWARD_TTL_MS) {
            window.sessionStorage.removeItem(MAP_REWARD_STORAGE_KEY);
            return null;
        }
        if (parsed.userId && userId && parsed.userId !== userId) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

/**
 * Clears any pending one-time map diamond reward from sessionStorage.
 */
export function clearMapDiamondReward() {
    if (typeof window === "undefined" || typeof window.sessionStorage === "undefined") return;
    try {
        window.sessionStorage.removeItem(MAP_REWARD_STORAGE_KEY);
    } catch {
        // Ignore storage errors
    }
}
