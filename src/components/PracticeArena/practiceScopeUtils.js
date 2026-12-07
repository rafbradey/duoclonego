import { getLasaCurriculumZones } from "../../services/drugService.js";
import { isLevelUnlocked } from "../../services/lessonService.js";

function normPairId(id) {
    return String(id || "").trim().toLowerCase().replace("-", "_");
}

/**
 * Computes unlocked Zones, Stages, and LASA pair IDs for Practice Arena drills
 * using the exact same progression unlock rules as the Pharmacy Map (`/learn`).
 *
 * @param {Object|null} user
 */
export function getUnlockedPracticeScope(user) {
    const rawZones = getLasaCurriculumZones();
    const unlockedPairIds = new Set();
    const unlockedStageIds = new Set();

    const zones = rawZones.map((zone, zIdx) => {
        const stages = (zone.stages || []).map((stage, sIdx) => {
            const isUnlocked = isLevelUnlocked(stage.levelId, user);
            const normalizedPairs = (stage.pairIds || []).map(normPairId);
            if (isUnlocked) {
                unlockedStageIds.add(stage.levelId);
                normalizedPairs.forEach((pid) => unlockedPairIds.add(pid));
            }
            const lockReason = isUnlocked
                ? ""
                : stage.isMastery
                    ? `Complete all Zone ${zone.zoneNumber} stages first`
                    : sIdx === 0 && zIdx > 0
                        ? `Master Zone ${zone.zoneNumber - 1} first`
                        : `Complete Stage ${stage.stageNumber - 1} first`;
            return {
                ...stage,
                isUnlocked,
                lockReason,
                normalizedPairIds: normalizedPairs
            };
        });

        const isUnlocked = stages.some((s) => s.isUnlocked);
        const zoneUnlockedPairs = new Set();
        stages.forEach((s) => {
            if (s.isUnlocked) s.normalizedPairIds.forEach((pid) => zoneUnlockedPairs.add(pid));
        });

        return {
            ...zone,
            isUnlocked,
            lockReason: isUnlocked ? "" : `Master Zone ${zone.zoneNumber - 1} first`,
            unlockedPairIds: zoneUnlockedPairs,
            stages
        };
    });

    return {
        zones,
        unlockedPairIds,
        unlockedStageIds,
        unlockedStageCount: unlockedStageIds.size
    };
}

/**
 * Filters LASA pair entries strictly to unlocked curriculum stages matching the
 * selected Zone and Stage scope. Locked Zones/Stages safely fall back to all unlocked pairs.
 */
export function filterUnlockedPairsByScope(allEntries = [], user = null, zoneValue = "all", stageValue = "all") {
    const scope = getUnlockedPracticeScope(user);
    const entries = Array.isArray(allEntries) ? allEntries : [];
    const zoneKey = String(zoneValue ?? "all").trim();
    const stageKey = String(stageValue ?? "all").trim();

    let allowedIds = scope.unlockedPairIds;
    let scopeLabel = "All Unlocked Pairs";

    if (zoneKey && zoneKey !== "all") {
        const matchedZone = scope.zones.find(
            (z) => z.isUnlocked && (String(z.zoneNumber) === zoneKey || String(z.unitId) === zoneKey)
        );
        if (matchedZone) {
            allowedIds = matchedZone.unlockedPairIds;
            scopeLabel = `Zone ${matchedZone.zoneNumber}: ${matchedZone.zoneName}`;

            if (stageKey && stageKey !== "all") {
                const matchedStage = matchedZone.stages.find(
                    (s) => s.isUnlocked && (String(s.stageNumber) === stageKey || String(s.levelId) === stageKey)
                );
                if (matchedStage) {
                    allowedIds = new Set(matchedStage.normalizedPairIds);
                    scopeLabel = `Zone ${matchedZone.zoneNumber}: ${matchedZone.zoneName} · ${matchedStage.label}`;
                }
            }
        }
    }

    const filtered = entries.filter((entry) => allowedIds.has(normPairId(entry?.id)));
    return {
        pairs: filtered,
        scopeLabel,
        scope
    };
}
