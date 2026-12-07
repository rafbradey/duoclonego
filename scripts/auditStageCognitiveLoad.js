import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allUnits, allLevels } from "../src/data/levels/index.js";
import lasaData from "../src/data/lasaData.json" with { type: "json" };
import lasaPairsRaw from "../src/data/lasaPairs.json" with { type: "json" };
import audioMapping from "../src/data/audioMapping.json" with { type: "json" };
import { prepareSessionLesson } from "../src/services/lessonEngine.js";
import {
    getNewTermsForLesson,
    buildTermBriefingCard,
    buildMicroChunkPlan,
    MAX_PAIRS_PER_CYCLE,
    buildZoneMasteryInterleavedQuestions
} from "../src/services/termPrimerService.js";
import { resolveDrugCategoryCue } from "../src/utils/drugCategoryCue.js";
import { getDistinguishingSegments, isAllLowercaseBaselineDrug } from "../src/utils/orthographicDiff.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const FORBIDDEN_JARGON = /\b(intern|student|educator|clinical admin)\b/i;

function extractQuestionPairs(questions = []) {
    const ids = new Set();
    for (const q of questions) {
        if (q?.lasaId) ids.add(String(q.lasaId).trim());
        if (q?.pairId) ids.add(String(q.pairId).trim());
        if (q?.type === "matching" && Array.isArray(q.pairs)) {
            for (const p of q.pairs) {
                if (p?.lasaId) ids.add(String(p.lasaId).trim());
            }
        }
    }
    return ids;
}

const failures = [];
const pairsList = Array.isArray(lasaPairsRaw) ? lasaPairsRaw : (lasaPairsRaw.pairs || lasaPairsRaw.entries || []);
const dataById = new Map((lasaData.entries || []).map((entry) => [entry.id, entry]));

// 1. Audit all 24 curriculum stages (regular stages micro-chunking + Unit Mastery coverage)
let regularStageCount = 0;
let masteryStageCount = 0;

for (const unit of allUnits) {
    const zoneRegularPairs = new Set();

    for (const level of unit.normalLevels) {
        regularStageCount += 1;
        for (const id of extractQuestionPairs(level.questions)) {
            zoneRegularPairs.add(id);
        }

        const prepared = prepareSessionLesson(level);
        const cards = getNewTermsForLesson(prepared, {}, { includeKnown: true }).map(buildTermBriefingCard);
        const plan = buildMicroChunkPlan(prepared, cards, { rawPoolQuestions: level.questions });

        if (plan.orderedQuestions.length < prepared.questions.length) {
            failures.push(`Stage ${level.id}: dropped questions (${plan.orderedQuestions.length} < ${prepared.questions.length})`);
        }
        if (plan.cycles.length === 0) {
            failures.push(`Stage ${level.id}: produced 0 micro-preview cycles when Pair Preview is ON`);
        }
        for (const cycle of plan.cycles) {
            if (cycle.cards.length < 1 || cycle.cards.length > MAX_PAIRS_PER_CYCLE) {
                failures.push(`Stage ${level.id} Cycle ${cycle.cycleNumber}: expected 1..${MAX_PAIRS_PER_CYCLE} pairs, got ${cycle.cards.length}`);
            }
        }
        for (const card of cards) {
            const previews = plan.cycles.filter(cycle => cycle.cards.some(item => item.id === card.id));
            const firstQuestion = plan.orderedQuestions.findIndex(q => extractQuestionPairs([q]).has(card.id));
            if (previews.length !== 1 || previews[0].triggerIndex > firstQuestion) {
                failures.push(`Stage ${level.id}: pair ${card.id} must be previewed exactly once before its first question`);
            }
        }

        const offPlan = buildMicroChunkPlan(prepared, [], { rawPoolQuestions: level.questions });
        if (offPlan.cycles.length !== 0) {
            failures.push(`Stage ${level.id}: Pair Preview OFF must yield 0 preview cycles`);
        }
    }

    // Verify Unit Mastery covers every unique pair taught across its Zone
    if (!unit.masteryLevel) {
        failures.push(`Unit ${unit.id}: missing Unit Mastery stage`);
    } else {
        masteryStageCount += 1;
        const masteryPairs = extractQuestionPairs(buildZoneMasteryInterleavedQuestions(unit.masteryLevel, unit));
        const missing = [...zoneRegularPairs].filter((id) => !masteryPairs.has(id));
        if (missing.length > 0) {
            failures.push(`Unit ${unit.id} Mastery (${unit.masteryLevel.id}): missing zone pairs [${missing.join(", ")}]`);
        }
    }
}

// Matching-only runs can introduce more pairs than fit in a single preview.
// All batches must finish at the same question index before the board opens.
const capstoneCards = Array.from({ length: 5 }, (_, i) => ({ id: `fixture_${i}` }));
const matchingOnly = { questions: [{ id: "matching-only", type: "matching", pairs: capstoneCards.map(card => ({ lasaId: card.id })) }] };
const capstonePlan = buildMicroChunkPlan(matchingOnly, capstoneCards);
assert.deepEqual(capstonePlan.cycles.map(cycle => cycle.cards.length), [2, 2, 1]);
assert.deepEqual(capstonePlan.cycles.flatMap(cycle => cycle.pairIds), capstoneCards.map(card => card.id));
assert.ok(capstonePlan.cycles.every(cycle => cycle.triggerIndex === 0));
assert.equal(capstonePlan.orderedQuestions.length, 1);

// 2. Audit all 50 LASA pairs: Tall Man segments, audio keys & files, concise plain-English riskSummary, category cue
let auditedPairs = 0;
for (const pair of pairsList) {
    auditedPairs += 1;
    const entry = dataById.get(pair.id);
    const nameA = pair.drugA?.tallManName || entry?.tallManName || "";
    const nameB = pair.drugB?.tallManName || entry?.confusedTallManName || "";
    const riskSummary = (entry?.riskSummary || pair.riskSummary || "").trim();

    // Check Tall Man run or distinct orthographic diff segments (all-lowercase baseline drugs like morphine must have zero fake highlight)
    const segsA = getDistinguishingSegments(nameA, nameB);
    const segsB = getDistinguishingSegments(nameB, nameA);
    const hasDiffA = segsA.some((s) => s.isDiff);
    const hasDiffB = segsB.some((s) => s.isDiff);
    const lowerA = isAllLowercaseBaselineDrug(nameA);
    const lowerB = isAllLowercaseBaselineDrug(nameB);
    const validA = lowerA ? !hasDiffA : hasDiffA;
    const validB = lowerB ? !hasDiffB : hasDiffB;
    if (!nameA || !nameB || nameA.toLowerCase() === nameB.toLowerCase() || !validA || !validB || (!hasDiffA && !hasDiffB)) {
        failures.push(`Pair ${pair.id}: invalid Tall Man / orthographic diff pair (${nameA} vs ${nameB})`);
    }

    // Check audio keys and MP3 files on disk
    for (const side of ["a", "b"]) {
        const audioKey = `${pair.id}_${side}`;
        const relAudio = audioMapping[audioKey];
        if (!relAudio) {
            failures.push(`Pair ${pair.id}: missing audioMapping entry for ${audioKey}`);
        } else {
            const absPath = path.join(ROOT, "public", relAudio.replace(/^\/+/, ""));
            try {
                await access(absPath);
            } catch {
                failures.push(`Pair ${pair.id}: missing audio file on disk (${absPath})`);
            }
        }
    }

    // Check concise 1-line plain-English distinction (zero dense paragraphs or role jargon)
    if (!riskSummary || riskSummary.length > 145 || riskSummary.includes("\n")) {
        failures.push(`Pair ${pair.id}: riskSummary must be a concise 1-line tip <= 145 chars (got ${riskSummary.length} chars)`);
    }
    if (FORBIDDEN_JARGON.test(riskSummary)) {
        failures.push(`Pair ${pair.id}: forbidden jargon in riskSummary: "${riskSummary}"`);
    }

    // Check dual-coding category cue resolution
    const cueA = resolveDrugCategoryCue(pair.drugA?.classOrIndication, nameA);
    const cueB = resolveDrugCategoryCue(pair.drugB?.classOrIndication, nameB);
    if (!cueA?.id || !cueB?.id) {
        failures.push(`Pair ${pair.id}: failed to resolve dual-coding category cues`);
    }
}

// 3. Verify all 4 celebratory Pilly dance sprites exist on disk
for (let i = 1; i <= 4; i += 1) {
    const spritePath = path.join(ROOT, "public", "assets", "pilly", "dance", `dance-${i}.png`);
    try {
        await access(spritePath);
    } catch {
        failures.push(`Missing dance sprite: ${spritePath}`);
    }
}

assert.equal(allLevels.length, regularStageCount + masteryStageCount, "All curriculum stages accounted for");

if (failures.length > 0) {
    console.error("Stage Cognitive-Load Audit FAILED:\n - " + failures.join("\n - "));
    process.exitCode = 1;
} else {
    console.log(
        `Stage Cognitive-Load Audit PASSED: ${regularStageCount} regular stages (all <= ${MAX_PAIRS_PER_CYCLE} pairs/cycle), `
        + `${masteryStageCount} Unit Mastery stages (100% zone pair coverage), ${auditedPairs} LASA pairs (Tall Man + audio + 1-line plain copy + category cues), and 4 dance sprites verified.`
    );
}
