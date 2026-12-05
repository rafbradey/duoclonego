const env = (typeof import.meta !== "undefined" && import.meta.env)
    ? import.meta.env
    : (globalThis.process?.env || {});

/**
 * Returns true when Beta features (e.g., Class Codes & Custom Class Zones)
 * are enabled. Production builds strictly default to false unless
 * VITE_ENABLE_BETA="true" is explicitly set at build time.
 */
export function isBetaEnabled() {
    if (env.VITE_ENABLE_BETA === "true") return true;
    if (env.VITE_ENABLE_BETA === "false") return false;
    if (env.PROD) return false;
    if (typeof window !== "undefined") {
        try {
            const localOverride = window.localStorage?.getItem("lasa_beta");
            if (localOverride === "true") return true;
            if (localOverride === "false") return false;
        } catch {
            // Ignore storage restrictions
        }
    }
    return Boolean(env.DEV);
}

export const FEATURE_FLAGS = {
    get classZones() {
        return isBetaEnabled();
    }
};
