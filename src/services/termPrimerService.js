import { getEffectiveLasaPairRecords, DEFAULT_CLINICAL_SAFETY_TIP, decomposeTallManSegments } from "./cmsService.js";

const cleanIds = values => [...new Set(values.filter(id => typeof id === "string" && id.trim()).map(id => id.trim()))];

export function getKnownLasaPairIds(user) {
    const records = user?.srs_records && typeof user.srs_records === "object" ? user.srs_records : {};
    return new Set(cleanIds([...(Array.isArray(user?.seen_lasa_pairs) ? user.seen_lasa_pairs : []),
        ...Object.keys(records), ...Object.values(records).map(record => record?.lasaId)]));
}

export function extractLessonPairIds(lesson) {
    const ids = cleanIds((Array.isArray(lesson?.questions) ? lesson.questions : []).flatMap(q => [q?.lasaId, q?.pairId,
        ...(q?.type === "matching" && Array.isArray(q.pairs) ? q.pairs.map(pair => pair?.lasaId) : [])]));
    return ids.length ? ids : cleanIds(Array.isArray(lesson?.lasaPairIds) ? lesson.lasaPairIds : []);
}

export function getNewTermsForLesson(lesson, user, { includeKnown = false } = {}) {
    if (!lesson || lesson.isPractice || lesson.isTrial || lesson.isClassZone) return [];
    const known = getKnownLasaPairIds(user);
    const records = new Map(getEffectiveLasaPairRecords({ includeArchived: true }).map(pair => [pair.id, pair]));
    return extractLessonPairIds(lesson).filter(id => includeKnown || !known.has(id)).map(id => records.get(id)).filter(Boolean);
}

export function buildTermBriefingCard(pairRecord) {
    const drug = side => {
        const value = pairRecord[`drug${side}`];
        return { tallManName: value.tallManName, genericName: value.genericName,
            classOrIndication: value.classOrIndication || "", segments: decomposeTallManSegments(value.tallManName),
            canonicalAudioId: `${pairRecord.id}_${side.toLowerCase()}` };
    };
    return { id: pairRecord.id, drugA: drug("A"), drugB: drug("B"),
        confusionLabel: pairRecord.verifiedSoundAlike ? "Look-Alike & Sound-Alike" : "Look-Alike Pair",
        highAlert: Boolean(pairRecord.highAlert), clinicalAnchor: (pairRecord.riskSummary || "").trim() || DEFAULT_CLINICAL_SAFETY_TIP };
}
