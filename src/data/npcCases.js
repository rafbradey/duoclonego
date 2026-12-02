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
        introDialogue: "Hello! I am sorting incoming stock. Can you help separate these similar-looking labels before they go into the cabinets?",
        diamondsReward: 35, xpReward: 20,
        questions: [
            spotter("npc_storage_hydralazine", "lasa_002", "The stock request reads hydrALAZINE. A nearby carton reads hydrOXYzine, and the assistant has paused restocking to check the full label.", ["buPROPion", "busPIRone"]),
            spotter("npc_storage_prednisone", "lasa_003", "An inventory slip requests predniSONE. The prednisoLONE carton is in the adjacent bay; verify the name before choosing a bin.", ["clonazePAM", "cloNIDine"]),
            spotter("npc_storage_bupropion", "lasa_001", "The delivery sheet names buPROPion. Two look-alike shelf labels, buPROPion and busPIRone, need independent verification.", ["predniSONE", "prednisoLONE"]),
            spotter("npc_storage_clonazepam", "lasa_005", "A replenishment request specifies clonazePAM. The assistant notices a cloNIDine pack in the same sorting tray and asks you to verify the label.", ["ALPRAZolam", "LORazepam"])
        ]
    },
    npc_shelving_nurse: {
        introDialogue: "I have a medication handoff to verify. Help me complete the distinguishing Tall Man letters before this label reaches the preparation area.",
        diamondsReward: 40, xpReward: 25,
        questions: [
            rescue("npc_nurse_dopamine", "lasa_010", "b", "A handoff names dopamine. The nurse pauses beside the look-alike infusion labels to verify its distinguishing letters.", { dosage: "IV infusion · concentration per verified order", quantity: "1 labeled infusion bag", indication: "Hemodynamic support handoff" }),
            rescue("npc_nurse_carboplatin", "lasa_015", "a", "The oncology handoff names carboplatin. Confirm the Tall Man segment before selecting a shelf bay beside cisplatin.", { dosage: "IV preparation · individualized dose on signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology protocol verification" }),
            rescue("npc_nurse_vinblastine", "lasa_018", "a", "A signed oncology worksheet names vinblastine. The nurse requests a Tall Man check to distinguish the neighboring vincristine label.", { dosage: "IV-only preparation · dose per signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology handoff verification" }),
            rescue("npc_nurse_docetaxel", "lasa_016", "a", "A handoff names docetaxel. The shelf divider must distinguish it from paclitaxel before preparation proceeds.", { dosage: "IV infusion · dose per signed protocol", quantity: "1 labeled infusion preparation", indication: "Oncology protocol verification" })
        ]
    },
    npc_counter_pharmacist: {
        introDialogue: "Could you double-check this shelf pick with me? We must match the complete prescription order before dispensing.",
        diamondsReward: 45, xpReward: 30,
        questions: [
            defense("npc_counter_cefazolin", "lasa_026", "A cefTRIAXone package has reached the verification tray for an order naming ceFAZolin. The pharmacist has stopped the pick for review.", "Antimicrobial order verification", "Injection · strength per signed order", "1 labeled preparation", ["cefoTEtan", "cefOXitin"]),
            defense("npc_counter_glipizide", "lasa_012", "A glyBURIDE shelf label was selected beside the requested glipiZIDE. Verify the written name rather than accepting the similar ending.", "Diabetes medication reconciliation", "Oral tablet · strength per signed order", "30 tablets on the training order", ["metFORMIN", "metroNIDAZOLE"]),
            defense("npc_counter_chlorpromazine", "lasa_029", "The prescription names chlorproMAZINE, but the tray contains a chlorproPAMIDE label. Resolve the look-alike selection before release.", "Medication-name verification", "Oral tablet · strength per signed order", "20 tablets on the training order", ["clomiPHENE", "clomiPRAMINE"]),
            defense("npc_counter_metformin", "lasa_013", "The pharmacist has an order for metFORMIN and a metroNIDAZOLE shelf pick. Compare the full names at the terminal.", "Diabetes medication reconciliation", "Oral tablet · strength and formulation per signed order", "30 tablets on the training order", ["glipiZIDE", "glyBURIDE"])
        ]
    },
    npc_booth_patient: {
        introDialogue: "I heard a medication name on the phone and want to be sure I understood it. Could we listen and confirm the label together?",
        diamondsReward: 50, xpReward: 35,
        questions: [
            acoustic("npc_patient_zyprexa", "lasa_043", "A patient is unsure which of two similar-sounding brand names was mentioned. Listen with them and verify the name before comparing the written label.", ["LaMICtal", "LaMISil"]),
            acoustic("npc_patient_topamax", "lasa_044", "A patient asks you to repeat a name heard in a phone conversation. Use the recording to distinguish the brand before the final label check.", ["ZyPREXA", "ZyrTEC"]),
            acoustic("npc_patient_lamictal", "lasa_042", "The patient has written down two sound-alike names. Listen to the recorded name, then choose the matching label for read-back.", ["TopAMAX", "Toprol-XL"]),
            acoustic("npc_patient_prilosec", "lasa_046", "A patient wants to confirm the name they heard at the clinic. Identify the recording and compare the full name with the prescription label.", ["SeroQUEL", "SineQUAN"])
        ]
    }
};

export const NPC_CASES = Object.fromEntries(PHARMACY_ZONES.map((zone) => [zone.npcPin.id, {
    ...zone.npcPin, unitId: zone.unitId, zoneName: zone.zoneName, ...definitions[zone.npcPin.id]
}]));
