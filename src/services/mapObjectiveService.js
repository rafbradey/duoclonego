import { getUnitMasteryStatus, isLevelUnlocked } from "./lessonService.js";
import { getNpcCaseById, isNpcAvailable } from "./npcService.js";
import { getZoneByUnitId, getZoneNpcPins } from "../data/pharmacyZones.js";

const completed = (user, id) => (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
const routeFor = (unit, level) => level.type === "unit_mastery" || level.isMasteryLevel ? `/unit/${unit.id}/mastery` : `/lesson/${level.id}`;

// Presentation priority only: eligibility always comes from the existing progression services.
export function getCurrentZoneObjective({ unit, unitIdx = 0, zone, user, isUnitUnlocked, allUnits = [] }) {
    if (!unit || !zone) return null;
    if (!isUnitUnlocked) return { kind: "locked_zone", badge: "ZONE LOCKED", title: `Earn 24/24 ★ Platinum in Zone ${unitIdx}`,
        ctaLabel: `Go to Zone ${unitIdx}`, targetZoneIdx: Math.max(0, unitIdx - 1) };
    const pins = getZoneNpcPins(zone);
    const pending = (pin) => !(user?.completed_npcs || []).includes(pin.id) && isNpcAvailable(pin, unit, user, isUnitUnlocked).available;
    const signOff = pins.find((pin) => pin.gatesMastery && pending(pin));
    if (signOff) return { kind: "npc", badge: "PRE-MASTERY SIGN-OFF", title: `${signOff.name.split(" (")[0]} · ${signOff.sceneTitle}`, ctaLabel: `Meet ${signOff.name.split(" (")[0]}`, pin: signOff };
    const checkpoint = pins.find((pin) => !pin.gatesMastery && pending(pin) && !completed(user, unit.levels[pin.unlockAfterLevelIndex]?.id));
    if (checkpoint) return { kind: "npc", badge: checkpoint.checkpointLabel, title: `${checkpoint.name.split(" (")[0]} · +${getNpcCaseById(checkpoint.id)?.diamondsReward || 0} 💎`, ctaLabel: `Assist ${checkpoint.name.split(" (")[0]}`, pin: checkpoint };
    const levels = unit.levels || [];
    const nextIndex = levels.findIndex((level) => !completed(user, level.id) && isLevelUnlocked(level, user));
    if (nextIndex >= 0) {
        const level = levels[nextIndex];
        const mastery = level.type === "unit_mastery" || level.isMasteryLevel;
        return { kind: "stage", badge: mastery ? "UNIT MASTERY" : `STAGE ${nextIndex + 1}`, title: level.title,
            ctaLabel: mastery ? "Start Mastery" : `Start Stage ${nextIndex + 1}`, route: routeFor(unit, level), level };
    }
    if (!getUnitMasteryStatus(unit, user).isUnitMastered) {
        const index = levels.findIndex((level) => Number(user?.level_stars?.[level.id] || 0) < 4 || !Number.isFinite(Number(user?.level_stars?.[level.id])));
        const level = levels[index];
        if (!level || !isLevelUnlocked(level, user)) return null;
        const raw = Number(user?.level_stars?.[level.id]);
        const stars = Number.isFinite(raw) ? Math.max(0, Math.min(4, raw)) : 0;
        const displayStars = Math.min(3, stars);
        return { kind: "stage", badge: `STAGE ${index + 1} · ${displayStars}/3 ★`, title: `${level.title} · Replay for 3★ Platinum`,
            ctaLabel: `Continue: Stage ${index + 1}`, route: routeFor(unit, level), level, stars };
    }
    if (unitIdx + 1 < allUnits.length) {
        const nextZone = getZoneByUnitId(allUnits[unitIdx + 1].id);
        return { kind: "next_zone", badge: "24/24 ★ MASTERED", title: `Ready for Zone ${unitIdx + 2}: ${nextZone?.zoneName || allUnits[unitIdx + 1].title}`,
            ctaLabel: `Enter ${nextZone?.zoneName || allUnits[unitIdx + 1].title}`, targetZoneIdx: unitIdx + 1 };
    }
    return { kind: "all_complete", badge: "96/96 ★ CLEARANCE", title: "Full LASA Safety Clearance Earned!", ctaLabel: "Practice Hub", route: "/practice" };
}

export function buildSmoothFloorSegmentPath(from, to, prev = from, next = to) {
    const tension = 0.22;
    const c1 = { x: from.x + (to.x - prev.x) * tension, y: from.y + (to.y - prev.y) * tension };
    const c2 = { x: to.x - (next.x - from.x) * tension, y: to.y - (next.y - from.y) * tension };
    return `M ${from.x} ${from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${to.x} ${to.y}`;
}
