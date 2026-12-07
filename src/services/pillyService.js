import { classifyQuestionDriver } from "./analyticsService.js";
import { getUnitMasteryStatus } from "./lessonService.js";
import { ZONE_NARRATIVE_BEATS, MILESTONE_NARRATIVE_BEATS } from "../data/pillyScripts.js";

export function shouldStartOnboarding({ pathname, user, loading = false, modalOpen = false }) {
    return pathname === "/learn" && !loading && Boolean(user) && !user.has_completed_onboarding && !modalOpen;
}

export function shouldStartNpcWelcomeGuide({ pathname, user, loading = false, modalOpen = false }) {
    const completedCount = Array.isArray(user?.completed_lessons) ? user.completed_lessons.length : 0;
    return pathname === "/learn" && !loading && Boolean(user) && !user.has_completed_onboarding && completedCount === 0 && !modalOpen;
}

export function resolveOnboardingTarget(step, root = document) {
    return [step.targetSelector, step.mobileTargetSelector].filter(Boolean).map((selector) => root.querySelector(selector)).find((node) => {
        if (!node || !node.getClientRects().length) return false;
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(node).visibility !== "hidden";
    }) || null;
}

export function getPendingNarrativeBeat({ pathname, user, units, zone, isUnitUnlocked, loading = false, modalOpen = false, onboardingActive = false }) {
    if (pathname !== "/learn" || loading || !user?.has_completed_onboarding || modalOpen || onboardingActive) return null;
    const seen = new Set(user.seen_narrative_beats || []);
    const milestone = MILESTONE_NARRATIVE_BEATS.milestone_all_zones_mastered;
    if (units?.length === 4 && units.every((unit) => getUnitMasteryStatus(unit, user).isUnitMastered) && !seen.has(milestone.beatId)) return milestone;
    const beat = zone && ZONE_NARRATIVE_BEATS[zone.zoneKey];
    return isUnitUnlocked && beat && !seen.has(beat.beatId) ? beat : null;
}

// Shared with the dialogue's timer/click handlers so reveal and advance stay distinct.
export function advancePillyDialogue(state, lines, { hideContinueButton = false, reducedMotion = false } = {}) {
    const line = lines[state.lineIndex] || { text: "" };
    if (!reducedMotion && state.revealed < line.text.length) return { state: { ...state, revealed: line.text.length }, complete: false };
    if (hideContinueButton) return { state, complete: false };
    return state.lineIndex < lines.length - 1
        ? { state: { lineIndex: state.lineIndex + 1, revealed: 0 }, complete: false }
        : { state, complete: true };
}

export function getSpotlightGeometry(rect, viewportWidth, viewportHeight, padding = 6) {
    const left = Math.min(viewportWidth, Math.max(0, rect.left - padding));
    const top = Math.min(viewportHeight, Math.max(0, rect.top - padding));
    const right = Math.max(0, Math.min(viewportWidth, rect.right + padding));
    const bottom = Math.max(0, Math.min(viewportHeight, rect.bottom + padding));
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top),
        dialoguePosition: rect.top + rect.height / 2 > viewportHeight * 0.52 ? "top" : "bottom" };
}


export function hasSeenGuide(user, guideId) {
    return Boolean(Object.hasOwn(user?.seen_guides || {}, guideId) && user.seen_guides[guideId] || (guideId === "learn" && user?.has_completed_onboarding));
}

export function shouldShowGuide({ user, guideId, loading = false, modalOpen = false, enabled = true }) {
    return Boolean(enabled && !loading && user && guideId && !modalOpen && !hasSeenGuide(user, guideId));
}

export function getChallengeModeGuideId({ lesson, question, user } = {}) {
    if ((lesson?.isMasteryLevel || lesson?.type === "unit_mastery") && !hasSeenGuide(user, "mode_unit_mastery")) return "mode_unit_mastery";
    return question ? `mode_${classifyQuestionDriver(question)}` : null;
}

export function hasCompletedTutorial(user) {
    if (!user) return false;
    const completedLessons = Array.isArray(user.completed_lessons) ? user.completed_lessons : [];
    return Boolean(user.seen_guides?.safe_trial_completed || completedLessons.length > 0);
}
