import lasaData from "./lasaData.json" with { type: "json" };
import { PHARMACY_ZONES } from "./pharmacyZones.js";

// Authored training scenarios, not case reports or prescribing recommendations.
// Names come from the existing FDA/ISMP dataset; WHO supplies the verification framework.
const WHO_SOURCE = "https://www.who.int/publications/m/item/patient-safety-solution-look-alike-sound-alike-medication-names";
const pair = (id) => lasaData.entries.find((entry) => entry.id === id);
function questionBase(id, lasaId, scenario, explanation) {
    const entry = pair(lasaId);
    return { id, lasaId, scenario, explanation, source: entry.source,
        sourceCitation: entry.sourceCitation, sourceUrl: entry.sourceUrl, safetySourceUrl: WHO_SOURCE,
        pairDisplay: `${entry.tallManName} / ${entry.confusedTallManName}` };
}
function spotter(id, lasaId, scenario, distractors) {
    const entry = pair(lasaId);
    return { ...questionBase(id, lasaId, scenario,
        `The stock request names ${entry.tallManName}. Compare its complete label with ${entry.confusedTallManName}; similar spelling or packaging does not make the medicines interchangeable. Keep the bins separate and verify the full name before restocking.`),
        type: "multiple_choice", prompt: "Which medication label matches the stock request exactly?",
        choices: [entry.tallManName, entry.confusedTallManName, ...distractors],
        correctAnswer: entry.tallManName, relatedDrug: entry.tallManName };
}
function rescue(id, lasaId, side, scenario, orderContext) {
    const entry = pair(lasaId);
    const name = side === "b" ? entry.confusedTallManName : entry.tallManName;
    const match = name.match(/[A-Z]{2,}/);
    return { ...questionBase(id, lasaId, scenario,
        `Use ${name} on the handoff label. The emphasized segment distinguishes this name from its LASA partner. Confirm the complete drug name, formulation, and original order before preparing it.`),
        type: "tall_man", scaffold: true, prompt: "Complete the distinguishing Tall Man segment on the order label.",
        prefix: name.slice(0, match.index), expectedSegment: match[0], suffix: name.slice(match.index + match[0].length),
        standardName: name.toLowerCase(), tallManName: name, correctAnswer: name, relatedDrug: name, orderContext };
}
function defense(id, lasaId, scenario, indication, dosage, quantity, distractors) {
    const entry = pair(lasaId);
    return { ...questionBase(id, lasaId, scenario,
        `Verify ${entry.tallManName} against the signed order; reject the ${entry.confusedTallManName} shelf substitution. Check the full medication name, strength, formulation, and quantity before dispensing. A matching indication alone is insufficient.`),
        type: "dispensing_defense", prompt: "Which shelf label matches the medication named in the prescription order?",
        choices: [entry.tallManName, entry.confusedTallManName, ...distractors], correctAnswer: entry.tallManName, relatedDrug: entry.tallManName,
        rxOrder: { patientLabel: "Simulated Adult Outpatient · Verification Desk", prescriber: "Dr. M. Reyes, MD (simulation)",
            indication, orderedText: `Medication ordered: ${entry.tallManName}. Verify the complete name against the shelf pick.`,
            dosage, quantity, alertNote: "LASA verification checkpoint · Training order" } };
}
function acoustic(id, lasaId, scenario, distractors) {
    const entry = pair(lasaId);
    return { ...questionBase(id, lasaId, scenario,
        `The recording says ${entry.tallManName}, not ${entry.confusedTallManName}. Ask the patient to read back the full name and compare it with the written label; clarify a discrepancy with the pharmacy before use.`),
        type: "sound_alike", subtype: "acoustic_mcq", prompt: "Listen to the recorded medication name. Which label did you hear?",
        audioDrugId: `${lasaId}_a`, medicationId: `${lasaId}_a`, canonicalDrugId: `${lasaId}_a`,
        spokenDrug: entry.tallManName, correctAnswer: entry.tallManName, relatedDrug: entry.tallManName,
        choices: [entry.tallManName, entry.confusedTallManName, ...distractors] };
}

const definitions = {
    npc_storage_assistant: {
        pillyCue: "Compare the full name on the stock request before choosing a look-alike label.",
        reactions: { npcCorrect: "Thanks! I can restock the correct medication with confidence.", npcIncorrect: "Let’s pause the stock tray and check that complete name again.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "Hello! I am sorting incoming stock. Can you help separate these similar-looking labels before they go into the cabinets?",
        diamondsReward: 35, xpReward: 20,
        questions: [
            spotter("npc_storage_hydralazine", "lasa_002", "The request reads hydrALAZINE; the nearby carton reads hydrOXYzine. Help Alex verify the full label.", ["buPROPion", "busPIRone"]),
            spotter("npc_storage_prednisone", "lasa_003", "The slip requests predniSONE; prednisoLONE sits in the next bay. Verify the name before choosing a bin.", ["clonazePAM", "cloNIDine"]),
            spotter("npc_storage_bupropion", "lasa_001", "The delivery sheet names buPROPion. Two look-alike shelf labels, buPROPion and busPIRone, need independent verification.", ["predniSONE", "prednisoLONE"]),
            spotter("npc_storage_clonazepam", "lasa_005", "The request specifies clonazePAM, but a cloNIDine pack shares the tray. Help Alex verify the label.", ["ALPRAZolam", "LORazepam"])
        ]
    },
    npc_shelving_nurse: {
        pillyCue: "Use the exact Tall Man capitalization on the distinguishing syllable before the handoff.",
        reactions: { npcCorrect: "That distinguishing label is ready for a careful handoff.", npcIncorrect: "We should verify those distinguishing letters before this label goes further.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "Help me verify this handoff. Complete the Tall Man letters before the label reaches the preparation area.",
        diamondsReward: 40, xpReward: 25,
        questions: [
            rescue("npc_nurse_dopamine", "lasa_010", "b", "A handoff names dopamine. The nurse pauses beside the look-alike infusion labels to verify its distinguishing letters.", { dosage: "IV infusion · concentration per verified order", quantity: "1 labeled infusion bag", indication: "Hemodynamic support handoff" }),
            rescue("npc_nurse_carboplatin", "lasa_015", "a", "The oncology handoff names carboplatin. Confirm the Tall Man segment before selecting a shelf bay beside cisplatin.", { dosage: "IV preparation · individualized dose on signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology protocol verification" }),
            rescue("npc_nurse_vinblastine", "lasa_018", "a", "The worksheet names vinblastine. Check its Tall Man letters against the neighboring vincristine label.", { dosage: "IV-only preparation · dose per signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology handoff verification" }),
            rescue("npc_nurse_docetaxel", "lasa_016", "a", "A handoff names docetaxel. The shelf divider must distinguish it from paclitaxel before preparation proceeds.", { dosage: "IV infusion · dose per signed protocol", quantity: "1 labeled infusion preparation", indication: "Oncology protocol verification" })
        ]
    },
    npc_counter_pharmacist: {
        pillyCue: "Match every part of the signed order to the shelf pick; an indication alone is not enough.",
        reactions: { npcCorrect: "Thank you for the independent prescription check.", npcIncorrect: "Let’s hold this shelf pick and compare it with the signed order.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "Could you double-check this shelf pick with me? We must match the complete prescription order before dispensing.",
        diamondsReward: 45, xpReward: 30,
        questions: [
            defense("npc_counter_cefazolin", "lasa_026", "The order names ceFAZolin, but cefTRIAXone reached the tray. The pharmacist has stopped the pick for review.", "Antimicrobial order verification", "Injection · strength per signed order", "1 labeled preparation", ["cefoTEtan", "cefOXitin"]),
            defense("npc_counter_glipizide", "lasa_012", "The order requests glipiZIDE, but the pick reads glyBURIDE. Check the full written name, beyond the similar ending.", "Diabetes medication reconciliation", "Oral tablet · strength per signed order", "30 tablets on the training order", ["metFORMIN", "metroNIDAZOLE"]),
            defense("npc_counter_chlorpromazine", "lasa_029", "The order names chlorproMAZINE; the tray reads chlorproPAMIDE. Resolve this mismatch before release.", "Medication-name verification", "Oral tablet · strength per signed order", "20 tablets on the training order", ["clomiPHENE", "clomiPRAMINE"]),
            defense("npc_counter_metformin", "lasa_013", "The pharmacist has an order for metFORMIN and a metroNIDAZOLE shelf pick. Compare the full names at the terminal.", "Diabetes medication reconciliation", "Oral tablet · strength and formulation per signed order", "30 tablets on the training order", ["glipiZIDE", "glyBURIDE"])
        ]
    },
    npc_booth_patient: {
        pillyCue: "Replay the spoken name, then confirm it against the written label with read-back.",
        reactions: { npcCorrect: "Thank you. I can now read that medication name back clearly.", npcIncorrect: "I’m still unsure of that name. Let’s listen and check the label once more.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "I heard a medication name by phone. Could we listen and confirm the label together?",
        diamondsReward: 50, xpReward: 35,
        questions: [
            acoustic("npc_patient_zyprexa", "lasa_043", "Two brand names sound similar to the patient. Listen together, then verify the name against the written label.", ["LaMICtal", "LaMISil"]),
            acoustic("npc_patient_topamax", "lasa_044", "The patient asks about a name heard by phone. Replay it to distinguish the brand before the final label check.", ["ZyPREXA", "ZyrTEC"]),
            acoustic("npc_patient_lamictal", "lasa_042", "The patient noted two sound-alike names. Listen to the recording and choose the matching label for read-back.", ["TopAMAX", "Toprol-XL"]),
            acoustic("npc_patient_prilosec", "lasa_046", "Confirm the name the patient heard at the clinic. Listen, then compare the full name with the prescription label.", ["SeroQUEL", "SineQUAN"])
        ]
    }
};


// The original sixteen clinical cases retain their full rationales in the checkpoint pools.
const extraCases = {
    npc_storage_assistant: [
        spotter("npc_storage_tramadol", "lasa_004", "Alex holds the last stockroom release for traMADol. Check the nearby look-alike labels before sign-off.", ["buPROPion", "busPIRone"]),
        spotter("npc_storage_clozapine_audit", "lasa_007", "The final tray holds clonazePAM and cloZAPine. Verify Alex’s clonazePAM request before Storage clearance.", ["predniSONE", "prednisoLONE"])
    ],
    npc_shelving_nurse: [
        rescue("npc_nurse_epinephrine", "lasa_019", "a", "Sam pauses an IV handoff for epinephrine. Complete its distinguishing letters before the label leaves the shelf.", { dosage: "IV preparation · concentration per verified order", quantity: "1 labeled preparation", indication: "Emergency handoff verification" }),
        rescue("npc_nurse_daunorubicin", "lasa_017", "a", "Sam’s final high-alert divider names daunorubicin. Check its Tall Man letters against the protocol before sign-off.", { dosage: "IV preparation · individualized dose per signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology protocol verification" })
    ],
    npc_counter_pharmacist: [
        defense("npc_counter_cefotetan", "lasa_027", "Jordan holds the final antimicrobial pick for cefoTEtan. Independently verify its full name before sign-off.", "Antimicrobial order verification", "Injection · strength per signed order", "1 labeled preparation", ["ceFAZolin", "cefTRIAXone"]),
        defense("npc_counter_clomiphene", "lasa_030", "The final order names clomiPHENE; clomiPRAMINE sits nearby. Compare the full label before Jordan’s sign-off.", "Medication-name reconciliation", "Oral tablet · strength per signed order", "20 tablets on the training order", ["chlorproMAZINE", "chlorproPAMIDE"])
    ],
    npc_booth_patient: [
        acoustic("npc_patient_seroquel", "lasa_045", "Taylor rehearses the final read-back. Listen before distinguishing SeroQUEL from its sound-alike partner.", ["ZyPREXA", "ZyrTEC"]),
        acoustic("npc_patient_dexamethasone", "lasa_050", "For final sign-off, confirm Taylor’s spoken steroid name. Listen, then match the complete written label.", ["LaMICtal", "LaMISil"])
    ]
};
const poolIndices = [[0, 1], [2, 3], [4, 5]];
const rewards = [[[20, 15], [25, 15], [30, 20]], [[20, 15], [25, 20], [35, 25]], [[25, 20], [30, 20], [40, 30]], [[25, 20], [35, 25], [45, 35]]];
const narrative = [
    [
        ["Morning, Intern! Pilly says you have a sharp eye. Help me settle this first delivery before the cabinets fill up.", "Storage check-in with Alex: compare every syllable before choosing an intake bin."],
        ["Our rush shipment has mixed trays today. Pilly and I need your calm second check before we restock.", "Alex’s Storage rush audit rewards a deliberate pause: verify the request despite the delivery pressure."],
        ["Last stockroom audit, Intern. Show Pilly and me that these high-risk labels are ready for clearance.", "Alex’s Storage sign-off is your Unit Mastery readiness check. Pass this verification to earn clearance for the capstone."]
    ],
    [
        ["Welcome to the handoff shelf. Pilly can watch while we make these emergency labels unmistakable.", "Shelving check-in with Sam: preserve exact Tall Man case before an IV handoff."],
        ["The oncology bay is busy, but our dividers must stay precise. Let’s give these labels an unhurried look.", "Sam’s Shelving escalation involves cytotoxic labels. Confirm the distinguishing letters against the signed protocol."],
        ["These are our final high-alert dividers. Pilly and I are ready to sign off your shelf-safety preparation.", "Sam’s Shelving sign-off checks high-alert Tall Man labels. Verify correctly to gain Unit Mastery clearance."]
    ],
    [
        ["Good morning, Intern. Pilly suggested we start with an independent check of the oral-tablet queue.", "Counter check-in with Jordan: compare the signed order with the complete shelf label."],
        ["The queue is growing and I have held two suspicious picks. Join Pilly and me at the verification terminal.", "Help Jordan stop a rushed Counter mismatch. A familiar indication never replaces a full-name check."],
        ["One final independent check before I sign your counter rotation. Let’s keep this last pick as careful as the first.", "Jordan’s Counter sign-off tests dispensing defense. Verify the full prescription to gain Unit Mastery clearance."]
    ],
    [
        ["Hello again. Pilly said we could listen together; I would like to get this phone name right.", "Booth check-in with Taylor: replay the spoken name and confirm a complete label with read-back."],
        ["My clinic refill notes have two similar names. Could you and Pilly help me compare what I heard with the label?", "Help Taylor check the refill note. Listen patiently and clarify the sound-alike names before accepting it."],
        ["I feel more confident now. For our final consultation, can we check these last names with Pilly before you sign off?", "Taylor’s Booth sign-off checks safe read-back. Pass the final consultation to gain Unit Mastery clearance."]
    ]
];
const reactions = [
    ["That intake bin is ready for restocking.", "The rush tray is sorted safely now.", "Your final stockroom audit is verified."],
    ["That emergency handoff label is clear.", "Our oncology dividers now distinguish the right names.", "The final high-alert shelf check is complete."],
    ["The morning queue pick matches its order.", "We caught the peak-hour tray mismatch together.", "The final counter pick is independently verified."],
    ["I can read back that first phone name now.", "My refill note makes sense after that check.", "I’m ready to repeat the final consultation name clearly."]
];
export const LEGACY_NPC_ALIASES = Object.fromEntries(PHARMACY_ZONES.map((zone) => [zone.npcPin.characterId, zone.npcPin.id]));
export const NPC_CASES = Object.fromEntries(PHARMACY_ZONES.flatMap((zone, zoneIndex) => {
    const baseId = zone.npcPin.characterId;
    const old = definitions[baseId].questions;
    const extra = extraCases[baseId];
    const ordered = zoneIndex === 1 ? [old[0], extra[0], old[1], old[3], old[2], extra[1]] : zoneIndex === 2 ? [old[1], old[3], old[0], old[2], ...extra] : [...old, ...extra];
    return zone.npcPins.map((pin, index) => [pin.id, { ...pin, unitId: zone.unitId, zoneName: zone.zoneName,
        introDialogue: narrative[zoneIndex][index][0], pillyCue: narrative[zoneIndex][index][1],
        reactions: { npcCorrect: reactions[zoneIndex][index],
            npcIncorrect: `${pin.sceneTitle}: let’s hold this ${zoneIndex === 3 ? "read-back" : "handoff"} and verify the name once more.`,
            pillyCorrect: `${pin.sceneTitle} verified—${pin.name.split(" (")[0]} can proceed with confidence.`,
            pillyIncorrect: `${pin.sceneTitle}: let’s review the distinction together. A second check protects the patient.` },
        diamondsReward: rewards[zoneIndex][index][0], xpReward: rewards[zoneIndex][index][1],
        questions: poolIndices[index].map((i) => ordered[i]) }]);
}));
