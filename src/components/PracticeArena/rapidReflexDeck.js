import lasaPairsRaw from "../../data/lasaPairs.json";
import { getDistinguishingSegments, buildWarmupTiles, isAllLowercaseBaselineDrug } from "../../utils/orthographicDiff.js";
import { decomposeTallMan, isTypingAnswerWithinLimit } from "../../services/questionGenerator.js";

export const CHALLENGE_TYPE_OPTIONS = [
    {
        id: "segment",
        label: "TML Segment Spot",
        example: "Tap the distinguishing Tall Man letters, e.g., hydr vs. ALAZINE"
    },
    {
        id: "spelling",
        label: "Multiple Choice Spelling",
        example: "Pick the official Tall Man spelling among look-alike distractors"
    },
    {
        id: "typing",
        label: "Typing Challenge",
        example: "Type the missing Tall Man letters with exact capitalization"
    },
    {
        id: "partner",
        label: "Look-Alike Partner Match",
        example: "Pick the confusable look-alike partner for the target drug"
    }
];

export const ALL_CHALLENGE_TYPES = CHALLENGE_TYPE_OPTIONS.map((opt) => opt.id);

const pairsByNormId = new Map(
    (lasaPairsRaw.pairs || []).map((p) => [String(p.id).toLowerCase().replace("-", "_"), p])
);

const ALL_CANONICAL_DRUG_NAMES = Array.from(
    new Set(
        (lasaPairsRaw.pairs || []).flatMap((p) => [
            p.drugA?.tallManName,
            p.drugB?.tallManName
        ].filter(Boolean))
    )
);

function shuffleList(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildFallbackCapVariant(tallManName) {
    const lower = String(tallManName || "").toLowerCase();
    if (lower.length < 4) return tallManName.toUpperCase();
    const alt1 = lower.slice(0, 3).toUpperCase() + lower.slice(3);
    if (alt1 !== tallManName) return alt1;
    return lower.slice(0, lower.length - 3) + lower.slice(lower.length - 3).toUpperCase();
}

function resolveTypingPromptParts(targetTallMan, peerTallMan) {
    const decomp = decomposeTallMan(targetTallMan);
    if (decomp?.expectedSegment && /[A-Z]{2,}/.test(decomp.expectedSegment) && (decomp.prefix || decomp.suffix)) {
        return decomp;
    }
    const diffSeg = getDistinguishingSegments(targetTallMan, peerTallMan).find((s) => s.isDiff);
    if (diffSeg?.text && /[A-Z]/.test(diffSeg.text)) {
        const idx = targetTallMan.indexOf(diffSeg.text);
        if (idx >= 0) {
            const prefix = targetTallMan.slice(0, idx);
            const suffix = targetTallMan.slice(idx + diffSeg.text.length);
            if (prefix || suffix) {
                return { prefix, expectedSegment: diffSeg.text, suffix };
            }
        }
    }
    return null;
}

export function buildReflexDeck(scopedPairs = [], enabledKinds = ALL_CHALLENGE_TYPES) {
    const kindSet = new Set(Array.isArray(enabledKinds) && enabledKinds.length > 0 ? enabledKinds : ALL_CHALLENGE_TYPES);
    const records = (scopedPairs || [])
        .map((entry) => {
            if (entry?.drugA?.tallManName && entry?.drugB?.tallManName) return entry;
            return pairsByNormId.get(String(entry?.id || "").toLowerCase().replace("-", "_"));
        })
        .filter(Boolean);
    const source = records.length > 0 ? records : (lasaPairsRaw.pairs || []);
    const rounds = [];

    source.forEach((pair, idx) => {
        const sides = [
            { target: pair.drugA, peer: pair.drugB, rawDistractors: pair.tallManDistractorsA || [] },
            { target: pair.drugB, peer: pair.drugA, rawDistractors: pair.tallManDistractorsB || [] }
        ];
        for (const { target, peer, rawDistractors } of sides) {
            if (!target?.tallManName || !peer?.tallManName) continue;

            // 1. TML Segment Spot (never ask to spot Tall Man letters on an all-lowercase drug)
            if (kindSet.has("segment")) {
                if (isAllLowercaseBaselineDrug(target.tallManName)) {
                    rounds.push({
                        id: `${pair.id}_low_${target.genericName}_${idx}`,
                        lasaId: pair.id,
                        kind: "lowercase_spot",
                        target,
                        peer,
                        choices: shuffleList([target.tallManName, peer.tallManName]),
                        riskSummary: pair.riskSummary
                    });
                } else {
                    const tiles = buildWarmupTiles(target.tallManName, peer.tallManName);
                    rounds.push({
                        id: `${pair.id}_seg_${target.genericName}_${idx}`,
                        lasaId: pair.id,
                        kind: "segment",
                        target,
                        peer,
                        tiles,
                        riskSummary: pair.riskSummary
                    });
                }
            }

            // 2. Multiple Choice Spelling
            if (kindSet.has("spelling")) {
                const spellingSet = [target.tallManName];
                const preferredCapWrong = rawDistractors.find((d) => d && !spellingSet.includes(d));
                spellingSet.push(preferredCapWrong || buildFallbackCapVariant(target.tallManName));
                if (!spellingSet.includes(peer.tallManName)) {
                    spellingSet.push(peer.tallManName);
                } else {
                    const extraCapWrong = rawDistractors.find((d) => d && !spellingSet.includes(d))
                        || `${target.tallManName.toUpperCase()}`;
                    spellingSet.push(extraCapWrong);
                }
                rounds.push({
                    id: `${pair.id}_spell_${target.genericName}_${idx}`,
                    lasaId: pair.id,
                    kind: "spelling",
                    target,
                    peer,
                    choices: shuffleList(spellingSet.slice(0, 3)),
                    riskSummary: pair.riskSummary
                });
            }

            // 3. Look-Alike Partner Match
            if (kindSet.has("partner")) {
                const partnerChoices = [peer.tallManName];
                const partnerPool = shuffleList([
                    ...(pair.distractors || []),
                    ...ALL_CANONICAL_DRUG_NAMES
                ]);
                for (const candidate of partnerPool) {
                    if (partnerChoices.length >= 3) break;
                    if (
                        candidate &&
                        candidate.toLowerCase() !== target.tallManName.toLowerCase() &&
                        !partnerChoices.some((existing) => existing.toLowerCase() === candidate.toLowerCase())
                    ) {
                        partnerChoices.push(candidate);
                    }
                }
                rounds.push({
                    id: `${pair.id}_partner_${target.genericName}_${idx}`,
                    lasaId: pair.id,
                    kind: "partner",
                    target,
                    peer,
                    choices: shuffleList(partnerChoices.slice(0, 3)),
                    riskSummary: pair.riskSummary
                });
            }

            // 4. Typing Challenge (strict <= 20-char cap; never ask to type Tall Man capitals on all-lowercase drugs)
            if (kindSet.has("typing") && !isAllLowercaseBaselineDrug(target.tallManName)) {
                const decomp = resolveTypingPromptParts(target.tallManName, peer.tallManName);
                const canType = Boolean(
                    decomp?.expectedSegment &&
                    /[A-Z]/.test(decomp.expectedSegment) &&
                    isTypingAnswerWithinLimit(decomp.expectedSegment) &&
                    isTypingAnswerWithinLimit(target.tallManName)
                );
                if (canType) {
                    rounds.push({
                        id: `${pair.id}_type_${target.genericName}_${idx}`,
                        lasaId: pair.id,
                        kind: "typing",
                        target,
                        peer,
                        prefix: decomp.prefix,
                        expectedSegment: decomp.expectedSegment.toUpperCase(),
                        suffix: decomp.suffix,
                        riskSummary: pair.riskSummary
                    });
                } else if (!kindSet.has("segment")) {
                    const tiles = buildWarmupTiles(target.tallManName, peer.tallManName);
                    rounds.push({
                        id: `${pair.id}_seg_fb_${target.genericName}_${idx}`,
                        lasaId: pair.id,
                        kind: "segment",
                        target,
                        peer,
                        tiles,
                        riskSummary: pair.riskSummary
                    });
                }
            }
        }
    });

    // Edge-case fallback if a tiny pool had typing-only and neither side had canonical capitals
    if (rounds.length === 0 && kindSet.has("typing") && source.length > 0) {
        source.forEach((pair, idx) => {
            if (!pair?.drugA?.tallManName || !pair?.drugB?.tallManName) return;
            if (!isTypingAnswerWithinLimit(pair.drugA.tallManName)) {
                const tiles = buildWarmupTiles(pair.drugA.tallManName, pair.drugB.tallManName);
                rounds.push({
                    id: `${pair.id}_seg_lenfb_${idx}`,
                    lasaId: pair.id,
                    kind: "segment",
                    target: pair.drugA,
                    peer: pair.drugB,
                    tiles,
                    riskSummary: pair.riskSummary
                });
                return;
            }
            const seg = pair.drugA.tallManName.slice(0, Math.min(4, pair.drugA.tallManName.length));
            rounds.push({
                id: `${pair.id}_type_fb_${idx}`,
                lasaId: pair.id,
                kind: "typing",
                target: pair.drugA,
                peer: pair.drugB,
                prefix: "",
                expectedSegment: seg.toUpperCase(),
                suffix: pair.drugA.tallManName.slice(seg.length),
                riskSummary: pair.riskSummary
            });
        });
    }

    const shuffled = shuffleList(rounds);

    // Spread rounds so adjacent cards never repeat the same pair when >= 2 distinct pairs exist
    const distinctPairs = new Set(shuffled.map((r) => r.lasaId)).size;
    if (distinctPairs >= 2 && shuffled.length > 2) {
        const arranged = [];
        const remaining = [...shuffled];
        while (remaining.length > 0) {
            const lastId = arranged.length > 0 ? arranged[arranged.length - 1].lasaId : null;
            const pickIdx = remaining.findIndex((item) => item.lasaId !== lastId);
            const chosenIdx = pickIdx !== -1 ? pickIdx : 0;
            arranged.push(remaining.splice(chosenIdx, 1)[0]);
        }
        return arranged;
    }

    return shuffled;
}
