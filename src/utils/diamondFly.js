export const DIAMOND_FLY_EVENT = "duoclongo:diamond-fly";
const MAP_REWARD_STORAGE_KEY = "duoclongo:pending-map-diamond-reward";
const MAP_REWARD_TTL_MS = 5 * 60 * 1000;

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
    const normalizedRect = fromRect && typeof fromRect.left === "number" && typeof fromRect.top === "number"
        ? {
            left: fromRect.left,
            top: fromRect.top,
            width: Number(fromRect.width) || 0,
            height: Number(fromRect.height) || 0
        }
        : null;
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
