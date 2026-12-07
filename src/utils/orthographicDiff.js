import lasaPairsRaw from "../data/lasaPairs.json" with { type: "json" };

const pairsList = Array.isArray(lasaPairsRaw) ? lasaPairsRaw : (lasaPairsRaw.pairs || lasaPairsRaw.entries || []);

const drugMetaIndex = new Map();
for (const pair of pairsList) {
    for (const side of ["drugA", "drugB"]) {
        const drug = pair?.[side];
        if (!drug) continue;
        const entry = {
            pairId: pair.id,
            tallManName: drug.tallManName || drug.genericName || "",
            genericName: drug.genericName || drug.tallManName || "",
            classOrIndication: drug.classOrIndication || "",
            riskSummary: pair.riskSummary || ""
        };
        for (const candidate of [drug.tallManName, drug.genericName]) {
            const key = String(candidate || "").trim().toLowerCase();
            if (key && !drugMetaIndex.has(key)) {
                drugMetaIndex.set(key, entry);
            }
        }
    }
}

/**
 * Resolves metadata (canonical Tall Man spelling + plain-English purpose)
 * for any medication name in the 50-pair LASA catalog.
 *
 * @param {string} drugName
 * @returns {{ pairId: string, tallManName: string, genericName: string, classOrIndication: string, riskSummary: string } | null}
 */
export function lookupLasaDrugMeta(drugName = "") {
    const key = String(drugName || "").trim().toLowerCase();
    if (!key) return null;
    return drugMetaIndex.get(key) || null;
}

/**
 * Returns true when a medication's official FDA/ISMP name is written entirely
 * in lowercase with zero Tall Man uppercase letters (e.g., `morphine` paired
 * with `HYDROmorphone`).
 *
 * @param {string} drugName
 * @returns {boolean}
 */
export function isAllLowercaseBaselineDrug(drugName = "") {
    const raw = String(drugName || "").trim();
    return Boolean(raw && !/[A-Z]/.test(raw));
}

/**
 * Splits a drug name into orthographic tokens highlighting its distinguishing
 * Tall Man letters (Lohmeyer et al., 2023; Bhat & Gutzwiller, 2026).
 *
 * All-lowercase baseline drugs (e.g., `morphine` paired with `HYDROmorphone`)
 * return a single uniform non-highlighted token so they are never given fake
 * mid-word highlights.
 *
 * Falls back to exact prefix/suffix orthographic diff against `peerName` for
 * brand-name pairs without mid-word Tall Man runs (e.g., Humalog vs Humulin R).
 *
 * @param {string} name
 * @param {string} [peerName=""]
 * @returns {Array<{ text: string, isDiff: boolean }>}
 */
export function getDistinguishingSegments(name = "", peerName = "") {
    const raw = String(name || "");
    if (!raw) return [];

    // 0. All-lowercase official baseline drugs stay uniform with no fake highlight
    if (isAllLowercaseBaselineDrug(raw)) {
        return [{ text: raw, isDiff: false }];
    }

    // 1. Canonical Tall Man runs (2+ consecutive capitals, or capitals after lowercase)
    const regex = /([A-Z]{2,}|(?<=[a-z])[A-Z]+)/g;
    const tokens = [];
    let lastIndex = 0;
    let match;
    let foundTallMan = false;

    while ((match = regex.exec(raw)) !== null) {
        foundTallMan = true;
        if (match.index > lastIndex) {
            tokens.push({ text: raw.slice(lastIndex, match.index), isDiff: false });
        }
        tokens.push({ text: match[0], isDiff: true });
        lastIndex = regex.lastIndex;
    }

    if (foundTallMan) {
        if (lastIndex < raw.length) {
            tokens.push({ text: raw.slice(lastIndex), isDiff: false });
        }
        return tokens;
    }

    // 2. Orthographic diff fallback against peer drug name
    const peer = String(peerName || "");
    if (peer && peer.toLowerCase() !== raw.toLowerCase()) {
        const a = raw.toLowerCase();
        const b = peer.toLowerCase();
        let prefixLen = 0;
        const maxPrefix = Math.min(a.length, b.length);
        while (prefixLen < maxPrefix && a[prefixLen] === b[prefixLen]) {
            prefixLen += 1;
        }
        let suffixLen = 0;
        const maxSuffix = Math.min(a.length - prefixLen, b.length - prefixLen);
        while (suffixLen < maxSuffix && a[a.length - 1 - suffixLen] === b[b.length - 1 - suffixLen]) {
            suffixLen += 1;
        }
        const diffStart = prefixLen;
        const diffEnd = raw.length - suffixLen;
        if (diffEnd > diffStart) {
            const diffTokens = [];
            if (diffStart > 0) diffTokens.push({ text: raw.slice(0, diffStart), isDiff: false });
            diffTokens.push({ text: raw.slice(diffStart, diffEnd), isDiff: true });
            if (diffEnd < raw.length) diffTokens.push({ text: raw.slice(diffEnd), isDiff: false });
            return diffTokens;
        }
    }

    return [{ text: raw, isDiff: true }];
}

/**
 * Builds interactive tappable letter-chunk tiles for Pair Preview and Rapid Reflex drills,
 * guaranteeing at least two chunks and one `isTarget: true` distinguishing chunk.
 *
 * @param {string} drugName
 * @param {string} [peerName=""]
 * @returns {Array<{ id: string, text: string, isTarget: boolean }>}
 */
export function buildWarmupTiles(drugName = "", peerName = "") {
    const raw = String(drugName || "").trim();
    if (!raw) return [];
    if (isAllLowercaseBaselineDrug(raw)) {
        return [
            {
                id: "seg_lowercase_confirm",
                text: `${raw} (all lowercase)`,
                isTarget: true,
                isAllLowercaseConfirm: true
            }
        ];
    }
    const segs = getDistinguishingSegments(raw, peerName);
    if (segs.length >= 2 && segs.some((seg) => seg.isDiff)) {
        return segs.map((seg, i) => ({
            id: `seg_${i}`,
            text: seg.text,
            isTarget: Boolean(seg.isDiff)
        }));
    }
    const splitAt = Math.max(1, Math.floor(raw.length / 2));
    return [
        { id: "seg_0", text: raw.slice(0, splitAt), isTarget: false },
        { id: "seg_1", text: raw.slice(splitAt), isTarget: true }
    ];
}
