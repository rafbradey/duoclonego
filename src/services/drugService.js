import { getEffectiveLasaDataEntries } from "./cmsService.js";
import lasaData from "../data/lasaData.json" with { type: "json" };
import { allUnits } from "../data/levels/index.js";
import { PHARMACY_ZONES } from "../data/pharmacyZones.js";

let cachedCurriculumZones = null;
let cachedPairZoneMap = null;

function normalizePairKey(pairId) {
    return String(pairId || "").trim().toLowerCase().replace("-", "_");
}

function extractLevelPairIdsNormalized(lvl) {
    const set = new Set();
    if (Array.isArray(lvl?.questions)) {
        for (const q of lvl.questions) {
            if (q?.lasaId) set.add(normalizePairKey(q.lasaId));
            if (Array.isArray(q?.pairs)) {
                for (const p of q.pairs) {
                    if (p?.lasaId) set.add(normalizePairKey(p.lasaId));
                }
            }
        }
    }
    if (set.size === 0 && Array.isArray(lvl?.lasaPairIds)) {
        for (const id of lvl.lasaPairIds) {
            if (id) set.add(normalizePairKey(id));
        }
    }
    return Array.from(set);
}

function buildZoneMetaIndexes() {
    if (cachedCurriculumZones && cachedPairZoneMap) {
        return { zones: cachedCurriculumZones, pairMap: cachedPairZoneMap };
    }

    const zones = PHARMACY_ZONES.map((zone, idx) => {
        const unit = allUnits.find((u) => u.id === zone.unitId) || allUnits[idx] || null;
        const unitLevels = Array.isArray(unit?.levels) ? unit.levels : [];
        const stages = unitLevels.map((lvl, sIdx) => {
            const isMastery = Boolean(lvl.isMasteryLevel || lvl.type === "unit_mastery");
            return {
                stageNumber: sIdx + 1,
                isMastery,
                levelId: lvl.id,
                label: isMastery ? "Mastery" : `Stage ${sIdx + 1}`,
                title: lvl.title || (isMastery ? "Unit Mastery" : `Stage ${sIdx + 1}`),
                pairIds: extractLevelPairIdsNormalized(lvl)
            };
        });
        const stageCount = stages.length || 6;
        const instructionalStages = stages.filter((s) => !s.isMastery);
        const pairIds = (unit?.lasaPairs || []).map((p) => p?.id).filter(Boolean);

        return {
            zoneNumber: idx + 1,
            zoneKey: zone.zoneKey,
            unitId: zone.unitId,
            zoneName: zone.zoneName,
            stageCount,
            instructionalStageCount: instructionalStages.length || 5,
            stages,
            pairIds
        };
    });

    const pairMap = new Map();
    zones.forEach((zoneMeta) => {
        const instructional = zoneMeta.stages.filter((s) => !s.isMastery);

        zoneMeta.pairIds.forEach((rawId) => {
            const key = normalizePairKey(rawId);
            const matchedStages = instructional
                .filter((stage) => stage.pairIds.includes(key))
                .map((stage) => stage.stageNumber);
            const minStage = matchedStages.length ? Math.min(...matchedStages) : 1;
            const maxStage = matchedStages.length ? Math.max(...matchedStages) : zoneMeta.instructionalStageCount;
            const stageRange = minStage === maxStage ? `Stage ${minStage}` : `Stages ${minStage}–${maxStage}`;
            const meta = {
                zoneNumber: zoneMeta.zoneNumber,
                zoneKey: zoneMeta.zoneKey,
                unitId: zoneMeta.unitId,
                zoneName: zoneMeta.zoneName,
                stages: matchedStages.length ? matchedStages : Array.from({ length: zoneMeta.instructionalStageCount }, (_, i) => i + 1),
                stageRange,
                badgeLabel: `Zone ${zoneMeta.zoneNumber} · ${zoneMeta.zoneName}`,
                detailLabel: `Zone ${zoneMeta.zoneNumber}: ${zoneMeta.zoneName} · ${stageRange}`
            };
            pairMap.set(key, meta);
        });
    });

    cachedCurriculumZones = zones;
    cachedPairZoneMap = pairMap;
    return { zones, pairMap };
}

/**
 * Returns the 4 Pharmacy Zone curriculum descriptors (with stage & pair coverage).
 *
 * @returns {Array<Object>}
 */
export function getLasaCurriculumZones() {
    return buildZoneMetaIndexes().zones;
}

/**
 * Returns Stage filter descriptors for a Zone ("all" aggregates Stages 1..5 + Mastery across all 4 zones).
 *
 * @param {string|number} [zoneFilter="all"]
 * @returns {Array<Object>}
 */
export function getLasaStageFilters(zoneFilter = "all") {
    const { zones } = buildZoneMetaIndexes();
    const filterKey = String(zoneFilter ?? "all").trim().toLowerCase();
    if (filterKey && filterKey !== "all") {
        const matchedZone = zones.find(
            (z) =>
                String(z.zoneNumber) === filterKey ||
                String(z.unitId).toLowerCase() === filterKey ||
                String(z.zoneKey).toLowerCase() === filterKey
        );
        return matchedZone ? matchedZone.stages : [];
    }

    const bucketMap = new Map();
    for (const z of zones) {
        for (const s of z.stages) {
            if (!bucketMap.has(s.stageNumber)) {
                bucketMap.set(s.stageNumber, {
                    stageNumber: s.stageNumber,
                    isMastery: s.isMastery,
                    levelId: `stage_${s.stageNumber}`,
                    label: s.label,
                    title: s.isMastery ? "Unit Mastery across all Zones" : `${s.label} across all Zones`,
                    pairSet: new Set()
                });
            }
            const bucket = bucketMap.get(s.stageNumber);
            for (const pid of s.pairIds) bucket.pairSet.add(pid);
        }
    }
    return Array.from(bucketMap.values())
        .sort((a, b) => a.stageNumber - b.stageNumber)
        .map(({ pairSet, ...rest }) => ({ ...rest, pairIds: Array.from(pairSet) }));
}

/**
 * Resolves the Zone and Stage metadata for a LASA pair ID (handling `lasa_001` or `lasa-001`).
 *
 * @param {string} pairId
 * @returns {Object|null}
 */
export function getPairZoneStageMeta(pairId) {
    if (!pairId) return null;
    const { pairMap } = buildZoneMetaIndexes();
    return pairMap.get(normalizePairKey(pairId)) || null;
}

/**
 * Filters LASA entries by Pharmacy Zone, Stage, and search query
 * (matching drug names, risk text, citation, ID, or zone/stage title).
 *
 * @param {Array<Object>} entries
 * @param {string} [query=""]
 * @param {string|number} [zoneFilter="all"]
 * @param {string|number} [stageFilter="all"]
 * @returns {Array<Object>}
 */
export function filterLasaEntriesByZone(entries, query = "", zoneFilter = "all", stageFilter = "all") {
    const cleanQuery = typeof query === "string" ? query.trim().toLowerCase() : "";
    const tokens = cleanQuery.split(/\s+/).filter(Boolean);
    const filterKey = String(zoneFilter ?? "all").trim().toLowerCase();
    const stageKey = String(stageFilter ?? "all").trim().toLowerCase();

    let allowedStagePairs = null;
    if (stageKey && stageKey !== "all") {
        const stageDefs = getLasaStageFilters(zoneFilter);
        const matchedStage = stageDefs.find(
            (s) =>
                String(s.stageNumber) === stageKey ||
                s.label.toLowerCase() === stageKey ||
                String(s.levelId || "").toLowerCase() === stageKey
        );
        allowedStagePairs = new Set(matchedStage ? matchedStage.pairIds : []);
    }

    return (Array.isArray(entries) ? entries : []).filter((entry) => {
        if (!entry) return false;
        const meta = getPairZoneStageMeta(entry.id);
        if (filterKey && filterKey !== "all") {
            if (!meta) return false;
            const matchesZone =
                String(meta.zoneNumber) === filterKey ||
                String(meta.unitId).toLowerCase() === filterKey ||
                String(meta.zoneKey).toLowerCase() === filterKey;
            if (!matchesZone) return false;
        }
        if (allowedStagePairs && !allowedStagePairs.has(normalizePairKey(entry.id))) {
            return false;
        }
        if (tokens.length === 0) return true;
        const haystack = [
            "drugName",
            "confusedDrugName",
            "tallManName",
            "confusedTallManName",
            "genericName",
            "confusedGenericName",
            "riskSummary",
            "sourceCitation",
            "source",
            "id"
        ]
            .map((field) => (typeof entry[field] === "string" ? entry[field] : ""))
            .concat(meta ? [`zone ${meta.zoneNumber}`, meta.zoneName, meta.stageRange] : [])
            .join(" ")
            .toLowerCase();
        return tokens.every((token) => haystack.includes(token));
    });
}

/**
 * Retrieves all LASA entries in the database.
 * @returns {Promise<Array>} Array of LASA relationship entries
 */
export async function getAllLasaEntries() {
    return getEffectiveLasaDataEntries();
}

/**
 * Retrieves a single LASA entry by its stable ID.
 * @param {string} id - Stable identifier (e.g., 'lasa-001')
 * @returns {Promise<Object|null>} The LASA entry or null if not found
 */
export async function getLasaById(id) {
    if (!id) return null;
    const normalizedId = String(id).replace("-", "_");
    const entry = getEffectiveLasaDataEntries().find((e) => e.id === id || e.id === normalizedId || e.id === String(id).replace("_", "-"));
    return entry || null;
}

/**
 * Retrieves the list of defined learning progression levels.
 * @returns {Promise<Array>} Array of level definitions
 */
export async function getLevels() {
    return lasaData.levels;
}

/**
 * Retrieves a level by its numeric ID, populating its associated LASA entries.
 * @param {number|string} levelId - Level ID (e.g., 1)
 * @returns {Promise<Object|null>} Level with populated entries array, or null
 */
export async function getLevelById(levelId) {
    const numericId = Number(levelId);
    const level = lasaData.levels.find((l) => l.id === numericId);
    if (!level) return null;

    const entries = getEffectiveLasaDataEntries().filter((e) => e.level === numericId);
    return {
        ...level,
        entries
    };
}

/**
 * Retrieves all LASA entries belonging to a given learning level.
 * @param {number|string} levelId - Level ID (e.g., 1)
 * @returns {Promise<Array>} Entries belonging to the level
 */
export async function getLasaEntriesByLevel(levelId) {
    const numericId = Number(levelId);
    return getEffectiveLasaDataEntries().filter((e) => e.level === numericId);
}

/**
 * Searches LASA entries by drug name or confused drug name.
 * @param {string} query - Search term
 * @returns {Promise<Array>} Matching LASA entries
 */
export function filterLasaEntries(entries, query = "", level = "all") {
    const cleanQuery = typeof query === "string" ? query.trim().toLowerCase() : "";
    const tokens = cleanQuery.split(/\s+/).filter(Boolean);
    return (Array.isArray(entries) ? entries : []).filter((entry) => {
        if (!entry || (level !== "all" && String(entry.level) !== String(level))) return false;
        const text = ["drugName", "confusedDrugName", "tallManName", "confusedTallManName", "genericName", "confusedGenericName", "riskSummary", "sourceCitation", "source", "id"]
            .map((field) => typeof entry[field] === "string" ? entry[field] : "").join(" ").toLowerCase();
        return tokens.every((token) => text.includes(token));
    });
}

export async function searchLasaEntries(query) {
    if (!query || typeof query !== "string") return [];
    return filterLasaEntries(getEffectiveLasaDataEntries(), query);
}

/**
 * Retrieves source and research metadata.
 * @returns {Promise<Object>} Citation and source metadata
 */
export async function getSourceMetadata() {
    return lasaData.source;
}
