import assert from "node:assert/strict";
import * as cms from "../src/services/cmsService.js";
import { allLevels, allUnits } from "../src/data/levels/index.js";
import { NPC_CASES } from "../src/data/npcCases.js";
import { getLevelById } from "../src/services/lessonService.js";
import { getMasteryLevelByUnitId } from "../src/services/unitService.js";
import { getNpcCaseById } from "../src/services/npcService.js";
import { publishCustomZone, deleteCustomZone, buildClassStageLesson, encodeClassZonePayload, decodeClassZonePayload } from "../src/services/classZoneService.js";
const original = cms.exportCurriculumJson(), baseline = JSON.stringify(allLevels), npcBaseline = JSON.stringify(NPC_CASES);
try {
    cms.resetCmsOverrides();
    const seedPairs = cms.getEffectiveLasaPairRecords();
    assert.equal(seedPairs.length, 50);
    const zoneDraft = { title: "Optional safety tip practice", backdropKey: "storage", drillMode: "mixed" };
    for (const pair of seedPairs) {
        const name = drug => drug.isBrand ? drug.brandName : drug.genericName;
        const check = cms.validateLasaPairDraft({ drugA: name(pair.drugA), drugB: name(pair.drugB), tallManA: pair.drugA.tallManName, tallManB: pair.drugB.tallManName, level: pair.level, confusionType: pair.confusionType, highAlert: Boolean(pair.highAlert), riskSummary: pair.riskSummary });
        assert.ok(check.valid, `${pair.id}: ${JSON.stringify(check.errors)}`);
        const result = publishCustomZone({ ...zoneDraft, pairRefs: [pair.id] });
        assert.ok(result.ok, `${pair.id}: ${result.error}`);
        assert.equal(result.manifest.code.length, 6);
        const encoded = encodeClassZonePayload(result.manifest);
        assert.ok(encoded.ok);
        assert.ok(decodeClassZonePayload(encoded.payload).ok);
        assert.deepEqual(result.manifest.pairRefs, [pair.id], "Unedited seed pairs retain compact references");
        deleteCustomZone(result.manifest.code);
    }
    const quick = cms.upsertCustomLasaPair({ drugA: "Celebrex", drugB: "Celexa", level: 1, confusionType: "lookalike_only", highAlert: false });
    assert.ok(quick.ok);
    const savedQuick = cms.loadCmsOverrides().customPairs[quick.id];
    assert.equal(savedQuick.riskSummary, ""); assert.equal(savedQuick.tallManA, "Celebrex"); assert.equal(savedQuick.tallManB, "Celexa");
    assert.ok(cms.importCurriculumJson(cms.exportCurriculumJson()).ok);
    const quickRecord = cms.getEffectiveLasaPairRecords().find(p => p.id === quick.id);
    assert.equal(quickRecord.distinguishingFeature, cms.DEFAULT_CLINICAL_SAFETY_TIP);
    const publishedQuick = publishCustomZone({ ...zoneDraft, pairRefs: ["lasa_009", quick.id] });
    assert.ok(publishedQuick.ok, publishedQuick.error);
    for (const mode of ["mixed", "spotter", "tall_man", "audio"]) {
        const lesson = buildClassStageLesson({ ...publishedQuick.manifest, drillMode: mode }, "stage_1");
        assert.ok(lesson.questions.every(q => q.feedbackFact && q.riskSummary));
    }
    deleteCustomZone(publishedQuick.manifest.code);
    assert.equal(cms.validateLasaPairDraft({ ...savedQuick, tallManA: "Other" }).valid, false);
    assert.equal(cms.validateLasaPairDraft({ ...savedQuick, riskSummary: 1 }).valid, false);
    assert.equal(cms.validateLasaPairDraft({ ...savedQuick, tallManA: "celebrex", tallManB: "CELEXA" }).valid, true);
    cms.resetCmsOverrides();
    const level = allLevels[0], seed = cms.getEffectiveStageQuestions(level.id)[0];
    assert.ok(cms.upsertStageQuestion({...seed,prompt:"Which medication label should we verify carefully?"}).ok);
    assert.match((await getLevelById(level.id)).questions.find(q=>q.id===seed.id).prompt,/verify carefully/);
    const added = cms.upsertStageQuestion({...seed,id:undefined,prompt:"Which full medicine name is the correct label?"}); assert.ok(added.ok);
    assert.ok(cms.archiveStageQuestion(level.id,added.id).ok); assert.ok(cms.restoreStageQuestion(added.id).ok);assert.ok(cms.deleteCustomStageQuestion(added.id).ok);
    cms.revertStageQuestion(seed.id); assert.equal((await getLevelById(level.id)).questions[0].prompt,level.questions[0].prompt);
    const activityId = seed.activityId;
    if (level.activities.length > 1) { while (cms.getEffectiveStageQuestions(level.id).filter(q=>q.activityId===activityId).length > 1) { const q=cms.getEffectiveStageQuestions(level.id).find(q=>q.activityId===activityId); assert.ok(cms.archiveStageQuestion(level.id,q.id).ok); } assert.equal(cms.archiveStageQuestion(level.id,cms.getEffectiveStageQuestions(level.id).find(q=>q.activityId===activityId).id).ok,false); }
    for (const q of cms.getEffectiveStageQuestions(level.id)) cms.archiveStageQuestion(level.id,q.id);
    const remaining=cms.getEffectiveStageQuestions(level.id); assert.ok(remaining.length>=3);assert.equal(cms.archiveStageQuestion(level.id,remaining[0].id).ok,false);
    cms.resetCmsOverrides();
    const mastery=allUnits[0].masteryLevel, mq=cms.getEffectiveStageQuestions(mastery.id)[0];
    assert.ok(cms.upsertStageQuestion({...mq,prompt:"Type the distinguishing capitals for this medication."}).ok);assert.match((await getMasteryLevelByUnitId(allUnits[0].id)).questions.find(q=>q.id===mq.id).prompt,/distinguishing capitals/);
    for(const [name,prefix,segment,suffix] of [["predniSONE","predni","SONE",""],["DEPO-Medrol","","DEPO","-Medrol"],["Toprol-XL","Toprol-","XL",""]])assert.deepEqual(cms.decomposeTallManSegments(name),{prefix,expectedSegment:segment,suffix});
    const typed=cms.upsertStageQuestion({...seed,id:undefined,type:"tall_man",tallManName:"DEPO-Medrol"});assert.ok(typed.ok);const tq=cms.getEffectiveStageQuestions(level.id).find(q=>q.id===typed.id);assert.equal(tq.suffix,"-Medrol");assert.equal(tq.standardName,"depo-medrol");assert.equal(tq.correctAnswer,"DEPO-Medrol");
    assert.equal(cms.validateStageQuestionDraft({...seed,type:"tall_man",tallManName:"prednisone"}).valid,false);
    const npc=Object.values(NPC_CASES)[0], q=npc.questions[0];
    assert.ok(cms.upsertNpcDialogue(npc.id,{...npc,introDialogue:"I need your help to verify this intake delivery."}).ok);assert.match(getNpcCaseById(npc.id).introDialogue,/intake delivery/);
    assert.ok(cms.upsertNpcCaseQuestion(npc.id,{...q,evidenceDoc:{...q.evidenceDoc,note:{label:"Receiving Note",value:"Independently check the name before shelving this carton."}}}).ok);
    assert.match(getNpcCaseById(npc.id).questions[0].evidenceDoc.note.value,/Independently/);
    const newCase=cms.upsertNpcCaseQuestion(npc.id,{...q,id:undefined});assert.ok(newCase.ok);assert.ok(cms.deleteCustomNpcCaseQuestion(npc.id,newCase.id).ok);
    assert.ok(cms.archiveNpcCaseQuestion(npc.id,q.id).ok);assert.equal(cms.archiveNpcCaseQuestion(npc.id,npc.questions[1].id).ok,false);cms.restoreNpcCaseQuestion(npc.id,q.id);
    const jordan=Object.values(NPC_CASES).find(n=>n.questions[0].type==="dispensing_defense"), jq=jordan.questions[0];
    assert.ok(cms.upsertNpcCaseQuestion(jordan.id,{...jq,correctAnswer:jq.choices[1],evidenceDoc:{...jq.evidenceDoc,fields:jq.evidenceDoc.fields.map(f=>f.label==="Qty"?{...f,value:"42 tablets"}:f)}}).ok);
    const updated=getNpcCaseById(jordan.id).questions[0];assert.ok(updated.rxOrder.orderedText.includes(jq.choices[1]));assert.equal(updated.rxOrder.quantity,"42 tablets");
    const taylor=Object.values(NPC_CASES).find(n=>n.questions[0].type==="sound_alike"), aq=taylor.questions[0];assert.ok(cms.upsertNpcCaseQuestion(taylor.id,{...aq,audioDrugId:"bad",scenario:"I need help listening to the clinic recording carefully."}).ok);assert.equal(getNpcCaseById(taylor.id).questions[0].audioDrugId,aq.audioDrugId);
    assert.ok(cms.upsertCustomLasaPair({drugA:"prednisone",drugB:"prednisolone",tallManA:"predniSONE",tallManB:"prednisoLONE",level:1,confusionType:"lookalike_only",highAlert:false,riskSummary:"Confusing the two steroids may cause inappropriate dosing and treatment failure."}).ok);
    const exported=cms.exportCurriculumJson();cms.resetCmsOverrides();assert.ok(cms.importCurriculumJson(exported).ok);assert.equal(cms.getEffectiveLasaDataEntries().length,51);assert.ok(Object.keys(cms.loadCmsOverrides().customQuestions).length>0);const broken=JSON.parse(exported);Object.values(broken.overrides.customQuestions)[0].prompt="";assert.equal(cms.importCurriculumJson(JSON.stringify(broken)).ok,false);assert.match(getNpcCaseById(npc.id).introDialogue,/intake delivery/);assert.equal(cms.importCurriculumJson('{"app":"LASA-Quest","schemaVersion":1,"overrides":{}}').ok,false);
    cms.revertNpcDialogue(npc.id);cms.revertNpcCaseQuestion(npc.id,q.id);assert.equal(getNpcCaseById(npc.id).introDialogue,npc.introDialogue);
    cms.resetCmsOverrides();assert.deepEqual(cms.loadCmsOverrides().customQuestions,{});assert.equal(JSON.stringify(allLevels),baseline);assert.equal(JSON.stringify(NPC_CASES),npcBaseline);
    console.log("Phase 5B passed: all 50 seed publishes, optional Tall Man/tips, names-only pair publish, stage/NPC CRUD, guards, runtime overlays, Tall Man masks, slip/Rx/audio integrity, backup/reset and seed immutability.");
} finally { cms.importCurriculumJson(original); }
