import lasaData from "./lasaData.json" with { type: "json" };
import { PHARMACY_ZONES } from "./pharmacyZones.js";

// Authored training scenarios, not case reports or prescribing recommendations.
// Names come from the existing FDA/ISMP dataset; WHO supplies the verification framework.
const WHO_SOURCE = "https://www.who.int/publications/m/item/patient-safety-solution-look-alike-sound-alike-medication-names";
const pair = (id) => lasaData.entries.find((entry) => entry.id === id);
const evidenceDocs = {
    npc_storage_hydralazine: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1042", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "hydrALAZINE", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "25 mg oral tablets" },
            { label: "Carton Qty", value: "6 cartons (600 tabs)" },
            { label: "Storage Bin", value: "Bay A-04 · Cardiovascular" }
        ],
        note: { label: "Receiving Note", value: "Separate from antihistamine tray before shelving." }
    },
    npc_storage_prednisone: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1047", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "predniSONE", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "10 mg oral tablets" },
            { label: "Carton Qty", value: "4 cartons (400 tabs)" },
            { label: "Storage Bin", value: "Bay A-09 · Corticosteroids" }
        ],
        note: { label: "Receiving Note", value: "Verify oral prodrug form prior to stockroom putaway." }
    },
    npc_storage_bupropion: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1118", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "buPROPion", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "150 mg XL tablets" },
            { label: "Carton Qty", value: "5 cartons (300 tabs)" },
            { label: "Storage Bin", value: "Bay B-12 · CNS / Mood" }
        ],
        note: { label: "Receiving Note", value: "High-confusion stem; do not co-locate with anxiolytics." }
    },
    npc_storage_clonazepam: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1124", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "clonazePAM", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "0.5 mg oral tablets" },
            { label: "Carton Qty", value: "3 cartons (300 tabs)" },
            { label: "Storage Bin", value: "Vault C-02 · Controlled" }
        ],
        note: { label: "Receiving Note", value: "Controlled intake; confirm full name before vault log." }
    },
    npc_storage_tramadol: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1189", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "traMADol", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "50 mg oral tablets" },
            { label: "Carton Qty", value: "4 cartons (400 tabs)" },
            { label: "Storage Bin", value: "Vault C-05 · Analgesics" }
        ],
        note: { label: "Receiving Note", value: "Controlled analgesic; dual-check against sleep-aid stock." }
    },
    npc_storage_clozapine_audit: {
        documentType: "Stockroom Intake Manifest", docId: "REQ-1193", statusStamp: "PENDING VERIFICATION",
        fields: [
            { label: "Ordered Drug", value: "clonazePAM", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "1 mg oral tablets" },
            { label: "Carton Qty", value: "2 cartons (200 tabs)" },
            { label: "Storage Bin", value: "Vault C-02 · Controlled" }
        ],
        note: { label: "Receiving Note", value: "Mandatory pre-clearance audit; keep separate from REMS stock." }
    },
    npc_nurse_dopamine: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-204A", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "dopamine", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV infusion · premix bag (1 bag)" },
            { label: "Alert Class", value: "High-Alert Vasopressor" }
        ],
        note: { label: "Handoff Note", value: "Apply Tall Man bin tag prior to ICU ward handoff." }
    },
    npc_nurse_epinephrine: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-208E", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "epinephrine", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV / IM emergency ampoule (1 prep)" },
            { label: "Alert Class", value: "High-Alert Emergency" }
        ],
        note: { label: "Handoff Note", value: "Verify distinguishing capitalization before crash-cart lock." }
    },
    npc_nurse_carboplatin: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-241C", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "carboplatin", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV oncology prep · patient-specific" },
            { label: "Alert Class", value: "High-Alert Cytotoxic" }
        ],
        note: { label: "Handoff Note", value: "Do not intermix with platinum analogs; confirm Tall Man tag." }
    },
    npc_nurse_docetaxel: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-244D", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "docetaxel", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV oncology infusion (1 labeled bag)" },
            { label: "Alert Class", value: "High-Alert Cytotoxic" }
        ],
        note: { label: "Handoff Note", value: "Separate taxane bays; Tall Man divider required pre-prep." }
    },
    npc_nurse_vinblastine: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-289V", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "vinblastine", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV-only vinca alkaloid (1 prep)" },
            { label: "Alert Class", value: "Fatal-Dose High-Alert" }
        ],
        note: { label: "Handoff Note", value: "IV-only warning; apply Tall Man shelf label before release." }
    },
    npc_nurse_daunorubicin: {
        documentType: "Shelf Restock Pick-Ticket", docId: "BIN-295A", statusStamp: "TALL MAN REQUIRED",
        fields: [
            { label: "Restock Target", value: "daunorubicin", isFocal: true, isTallMan: false },
            { label: "Dosage Form", value: "IV anthracycline prep · protocol dose" },
            { label: "Alert Class", value: "High-Alert Cytotoxic" }
        ],
        note: { label: "Handoff Note", value: "Cumulative cardiotoxicity class; confirm Tall Man bin label." }
    },
    npc_counter_glipizide: {
        documentType: "Simulated Prescription Order", docId: "RX-30412", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "glipiZIDE", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "5 mg oral tablets" },
            { label: "Qty", value: "30 tablets" },
            { label: "Sig / Directions", value: "Take 1 tablet by mouth daily before breakfast." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "Type 2 diabetes refill; confirm sulfonylurea name." }
    },
    npc_counter_metformin: {
        documentType: "Simulated Prescription Order", docId: "RX-30419", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "metFORMIN", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "500 mg oral tablets" },
            { label: "Qty", value: "30 tablets" },
            { label: "Sig / Directions", value: "Take 1 tablet by mouth twice daily with meals." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "Routine glycemic control; verify oral biguanide." }
    },
    npc_counter_cefazolin: {
        documentType: "Simulated Prescription Order", docId: "RX-30854", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "ceFAZolin", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "1 g IV injection vial" },
            { label: "Qty", value: "1 labeled prep" },
            { label: "Sig / Directions", value: "Administer IV per surgical prophylaxis order." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "First-gen cephalosporin; confirm exact spectrum." }
    },
    npc_counter_chlorpromazine: {
        documentType: "Simulated Prescription Order", docId: "RX-30861", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "chlorproMAZINE", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "25 mg oral tablets" },
            { label: "Qty", value: "20 tablets" },
            { label: "Sig / Directions", value: "Take 1 tablet by mouth as directed at bedtime." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "Behavioral health refill; verify full generic name." }
    },
    npc_counter_cefotetan: {
        documentType: "Simulated Prescription Order", docId: "RX-31207", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "cefoTEtan", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "1 g IV injection vial" },
            { label: "Qty", value: "1 labeled prep" },
            { label: "Sig / Directions", value: "Infuse IV per hospital antimicrobial protocol." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "Second-gen cephamycin; verify dosing interval." }
    },
    npc_counter_clomiphene: {
        documentType: "Simulated Prescription Order", docId: "RX-31215", statusStamp: "HOLD FOR RPH CHECK",
        fields: [
            { label: "Prescribed Medication", value: "clomiPHENE", isFocal: true, isTallMan: true },
            { label: "Strength / Form", value: "50 mg oral tablets" },
            { label: "Qty", value: "20 tablets" },
            { label: "Sig / Directions", value: "Take 1 tablet by mouth daily for 5 days." },
            { label: "Patient", value: "Simulated Adult Outpatient" },
            { label: "Prescriber", value: "Dr. M. Reyes, MD" }
        ],
        note: { label: "Prescriber Note", value: "Fertility regimen; reject look-alike tricyclic pick." }
    },
    npc_patient_zyprexa: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4012", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Phone Refill Inquiry" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "Patient unsure between allergy & CNS sound-alikes. Replay recording and confirm label." }
    },
    npc_patient_topamax: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4018", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Phone Refill Inquiry" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "Verify spoken brand name before dispensing migraine vs. beta-blocker therapy." }
    },
    npc_patient_lamictal: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4055", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Walk-In Refill Check" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "Clarify spoken seizure vs. antifungal brand name via patient read-back." }
    },
    npc_patient_prilosec: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4061", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Walk-In Refill Check" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "Confirm spoken GI vs. antidepressant name before patient sign-off." }
    },
    npc_patient_seroquel: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4091", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Final Counseling Check" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "High-risk psychiatric sound-alike; perform full verbal read-back." }
    },
    npc_patient_dexamethasone: {
        documentType: "Outpatient Read-Back Slip", docId: "CON-4098", statusStamp: "AUDIO READ-BACK",
        fields: [
            { label: "Patient", value: "Taylor M. · Outpatient" },
            { label: "Visit Type", value: "Final Counseling Check" },
            { label: "Spoken Order Audio", isAudio: true }
        ],
        note: { label: "Counseling Check Note", value: "Verify spoken steroid vs. ICU sedative name before clearance sign-off." }
    }
};
function questionBase(id, lasaId, scenario, explanation) {
    const entry = pair(lasaId);
    return { id, lasaId, scenario, evidenceDoc: evidenceDocs[id], explanation, source: entry.source,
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
            spotter("npc_storage_hydralazine", "lasa_002", "Hold on—there’s a hydrOXYzine carton sitting right next to this pallet. Check the intake sheet for what was ordered.", ["buPROPion", "busPIRone"]),
            spotter("npc_storage_prednisone", "lasa_003", "This delivery bay has prednisoLONE stacked beside our intake crate. Check the manifest before we bin these cartons.", ["clonazePAM", "cloNIDine"]),
            spotter("npc_storage_bupropion", "lasa_001", "The rush shipment dumped two similar trays together—one says busPIRone. Check the manifest so we sort the right one.", ["predniSONE", "prednisoLONE"]),
            spotter("npc_storage_clonazepam", "lasa_005", "A cloNIDine pack slipped onto this rush tray. Take a look at our intake sheet and verify which label belongs here.", ["ALPRAZolam", "LORazepam"])
        ]
    },
    npc_shelving_nurse: {
        pillyCue: "Use the exact Tall Man capitalization on the distinguishing syllable before the handoff.",
        reactions: { npcCorrect: "That distinguishing label is ready for a careful handoff.", npcIncorrect: "We should verify those distinguishing letters before this label goes further.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "Help me verify this handoff. Complete the Tall Man letters before the label reaches the preparation area.",
        diamondsReward: 40, xpReward: 25,
        questions: [
            rescue("npc_nurse_dopamine", "lasa_010", "b", "I paused by the vasoactive shelf—dobutamine sits right next door. Check the pick-ticket before we print the label.", { dosage: "IV infusion · concentration per verified order", quantity: "1 labeled infusion bag", indication: "Hemodynamic support handoff" }),
            rescue("npc_nurse_carboplatin", "lasa_015", "a", "Oncology bay is packed today and cisplatin shares this rack. Check the pick-ticket before labeling the divider.", { dosage: "IV preparation · individualized dose on signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology protocol verification" }),
            rescue("npc_nurse_vinblastine", "lasa_018", "a", "High-alert sign-off: vincristine sits one shelf up. Inspect the pick-ticket before confirming the Tall Man tag.", { dosage: "IV-only preparation · dose per signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology handoff verification" }),
            rescue("npc_nurse_docetaxel", "lasa_016", "a", "Paclitaxel is stocked right beside this bay. Review the pick-ticket so we mark the taxane shelf divider cleanly.", { dosage: "IV infusion · dose per signed protocol", quantity: "1 labeled infusion preparation", indication: "Oncology protocol verification" })
        ]
    },
    npc_counter_pharmacist: {
        pillyCue: "Match every part of the signed order to the shelf pick; an indication alone is not enough.",
        reactions: { npcCorrect: "Thank you for the independent prescription check.", npcIncorrect: "Let’s hold this shelf pick and compare it with the signed order.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "Could you double-check this shelf pick with me? We must match the complete prescription order before dispensing.",
        diamondsReward: 45, xpReward: 30,
        questions: [
            defense("npc_counter_cefazolin", "lasa_026", "Afternoon rush—a cefTRIAXone vial landed on this tray. Inspect the signed order so we catch the mismatch.", "Antimicrobial order verification", "Injection · strength per signed order", "1 labeled preparation", ["cefoTEtan", "cefOXitin"]),
            defense("npc_counter_glipizide", "lasa_012", "I held a glyBURIDE bottle pulled from the shelf. Review the signed Rx order so we dispense the exact medication.", "Diabetes medication reconciliation", "Oral tablet · strength per signed order", "30 tablets on the training order", ["metFORMIN", "metroNIDAZOLE"]),
            defense("npc_counter_chlorpromazine", "lasa_029", "I stopped a chlorproPAMIDE pick at the terminal. Check the signed Rx order—never rely on the prefix alone.", "Medication-name verification", "Oral tablet · strength per signed order", "20 tablets on the training order", ["clomiPHENE", "clomiPRAMINE"]),
            defense("npc_counter_metformin", "lasa_013", "Someone pulled metroNIDAZOLE for this queue basket. Check the signed Rx order carefully before we clear the pick.", "Diabetes medication reconciliation", "Oral tablet · strength and formulation per signed order", "30 tablets on the training order", ["glipiZIDE", "glyBURIDE"])
        ]
    },
    npc_booth_patient: {
        pillyCue: "Replay the spoken name, then confirm it against the written label with read-back.",
        reactions: { npcCorrect: "Thank you. I can now read that medication name back clearly.", npcIncorrect: "I’m still unsure of that name. Let’s listen and check the label once more.",
            pillyCorrect: "Excellent safety check!", pillyIncorrect: "A careful second check protects the patient." },
        introDialogue: "I heard a medication name by phone. Could we listen and confirm the label together?",
        diamondsReward: 50, xpReward: 35,
        questions: [
            acoustic("npc_patient_zyprexa", "lasa_043", "I wrote down what the clinic said on the phone, but two brand names sound so close. Can we replay it together?", ["LaMICtal", "LaMISil"]),
            acoustic("npc_patient_topamax", "lasa_044", "The nurse mentioned my prescription over a noisy line. Could you listen with me so I pick up the right bottle?", ["ZyPREXA", "ZyrTEC"]),
            acoustic("npc_patient_lamictal", "lasa_042", "My clinic note got smudged and two brand names sound nearly identical. Let’s listen before I take anything home.", ["TopAMAX", "Toprol-XL"]),
            acoustic("npc_patient_prilosec", "lasa_046", "I heard the doctor say a brand name starting with P, and I don’t want to mix it up. Can we check the audio?", ["SeroQUEL", "SineQUAN"])
        ]
    }
};


// The original sixteen clinical cases retain their full rationales in the checkpoint pools.
const extraCases = {
    npc_storage_assistant: [
        spotter("npc_storage_tramadol", "lasa_004", "Last stockroom crate before sign-off—traZODone sits right across the aisle. Check the manifest for our intake item.", ["buPROPion", "busPIRone"]),
        spotter("npc_storage_clozapine_audit", "lasa_007", "Final tray audit! Both clonazePAM and cloZAPine labels came in today—check the manifest to verify this bin request.", ["predniSONE", "prednisoLONE"])
    ],
    npc_shelving_nurse: [
        rescue("npc_nurse_epinephrine", "lasa_019", "a", "Emergency cart refill! Ephedrine vials are one divider over—review this pick-ticket so our Tall Man tag is exact.", { dosage: "IV preparation · concentration per verified order", quantity: "1 labeled preparation", indication: "Emergency handoff verification" }),
        rescue("npc_nurse_daunorubicin", "lasa_017", "a", "Final oncology divider check—doxorubicin is in the adjacent bin. Review the pick-ticket for our last Tall Man tag.", { dosage: "IV preparation · individualized dose per signed protocol", quantity: "1 patient-specific preparation", indication: "Oncology protocol verification" })
    ],
    npc_counter_pharmacist: [
        defense("npc_counter_cefotetan", "lasa_027", "Pre-mastery counter check: compare this antimicrobial tray against the signed order before we release it.", "Antimicrobial order verification", "Injection · strength per signed order", "1 labeled preparation", ["ceFAZolin", "cefTRIAXone"]),
        defense("npc_counter_clomiphene", "lasa_030", "Last verification before sign-off—clomiPRAMINE was staged nearby. Check the signed Rx order to clear the pick.", "Medication-name reconciliation", "Oral tablet · strength per signed order", "20 tablets on the training order", ["chlorproMAZINE", "chlorproPAMIDE"])
    ],
    npc_booth_patient: [
        acoustic("npc_patient_seroquel", "lasa_045", "I’m getting much better at read-back! Let’s listen to this clinic recording together to confirm the exact brand.", ["ZyPREXA", "ZyrTEC"]),
        acoustic("npc_patient_dexamethasone", "lasa_050", "Last check before you finish your booth rotation—can we replay this long medication name and match the label?", ["LaMICtal", "LaMISil"])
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
