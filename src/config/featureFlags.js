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

/**
 * @deprecated Formal study assessments moved to external Paper / Google Docs
 * (25-item Pre-Test, Immediate Post-Test, 1-Week Follow-Up Test, and 16-item PSSUQ).
 * In production builds, `/assessment/*` routes redirect to `/learn` unless
 * `?legacyAssessment=1` or `VITE_ENABLE_LEGACY_ASSESSMENTS="true"` is explicitly set.
 */
export function isLegacyAssessmentRouteAllowed(search = "") {
    if (env.VITE_ENABLE_LEGACY_ASSESSMENTS === "true") return true;
    if (env.VITE_ENABLE_LEGACY_ASSESSMENTS === "false") return false;
    const rawSearch = search || (typeof window !== "undefined" ? window.location.search : "");
    if (rawSearch) {
        try {
            const params = new URLSearchParams(rawSearch);
            if (params.get("legacyAssessment") === "1") return true;
        } catch {
            // Ignore malformed query strings
        }
    }
    return !env.PROD;
}

export function isLegacyAssessmentAdminDefaultOpen(search = "") {
    const rawSearch = search || (typeof window !== "undefined" ? window.location.search : "");
    if (rawSearch) {
        try {
            const params = new URLSearchParams(rawSearch);
            if (params.get("legacyAssessment") === "1") return true;
        } catch {
            // Ignore malformed query strings
        }
    }
    return false;
}

export const FEATURE_FLAGS = {
    get classZones() {
        return isBetaEnabled();
    },
    get cohortCode() {
        return isBetaEnabled();
    },
    get legacyInAppAssessments() {
        return isLegacyAssessmentRouteAllowed();
    }
};
