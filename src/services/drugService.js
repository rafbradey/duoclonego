import { getEffectiveLasaDataEntries } from "./cmsService.js";
import lasaData from "../data/lasaData.json" with { type: "json" };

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
