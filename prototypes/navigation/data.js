/**
 * LASA-Quest Interactive Navigation Prototype Data
 * Grounded 100% in canonical curriculum metadata from src/data/levels/index.js
 * Isolated prototype dataset — does not modify or connect to production storage.
 */

window.LASA_PROTO_DATA = {
  player: {
    name: "Alex Rivera",
    roleTitle: "Clinical Pharmacy Intern",
    avatarEmoji: "🧑‍⚕️",
    level: 7,
    xp: 640,
    nextLevelXp: 800,
    hearts: 5,
    maxHearts: 5,
    diamonds: 385,
    streakDays: 12
  },

  units: [
    {
      id: "unit_001",
      unitNumber: 1,
      sectionId: "section-1",
      sectionTitle: "Section 1: Foundations",
      title: "SECTION 1 • UNIT 1",
      wingName: "Wing 1: Community Dispensary",
      wingShort: "Community Dispensary",
      environmentName: "Outpatient / Community Pharmacy & Main Dispensary",
      description: "Look-Alike Drug Stems & Generic Confusions",
      subtitle: "Differentiate foundational generic drug pairs (buPROPion/busPIRone, hydrALAZINE/hydrOXYzine, predniSONE/prednisoLONE) using Tall Man lettering.",
      unitMessage: "ISMP & FDA Foundational Look-Alike Generic Confusions",
      color: "#2dab69",
      colorDark: "#1e7e4b",
      colorSoft: "rgba(45, 171, 105, 0.16)",
      colorGlow: "rgba(45, 171, 105, 0.45)",
      wingIcon: "🏥",
      status: "completed", // In default state, Unit 1 is completed, Unit 2 is active
      progressText: "6 / 6 Levels Mastered",
      progressPercent: 100,
      campusCoords: { x: 18, y: 62 },
      mascotIntro: "Welcome to the Main Dispensary! Fast-moving outpatient shelves are where look-alike generic stems love to hide.",
      mascotHints: [
        "Tip: Compare 'hydrALAZINE' (vasodilator) vs 'hydrOXYzine' (antihistamine). Watch that middle capitalized stem!",
        "Clinical Rule: 'predniSONE' and 'prednisoLONE' sit side-by-side on liquid shelves. Always check the suffix before pouring!",
        "Try tapping any completed node here to review how we sorted the outpatient dispensary shelves."
      ],
      lasaPairs: [
        { id: "lasa_001", primary: "buPROPion", counterpart: "busPIRone", risk: "Antidepressant vs. anxiolytic; seizure risk on overdose." },
        { id: "lasa_002", primary: "hydrALAZINE", counterpart: "hydrOXYzine", risk: "Vasodilator vs. antihistamine; severe hypotension or sedation." },
        { id: "lasa_003", primary: "predniSONE", counterpart: "prednisoLONE", risk: "Prodrug vs. active metabolite; pediatric dosing discrepancies." },
        { id: "lasa_004", primary: "traMADol", counterpart: "traZODone", risk: "Opioid analgesic vs. antidepressant; sedation & serotonin risk." },
        { id: "lasa_005", primary: "clonazePAM", counterpart: "cloNIDine", risk: "Benzodiazepine vs. antihypertensive; severe bradycardia." }
      ],
      landmarks: [
        { id: "lm_u1_1", name: "Main Dispensary Window", icon: "🏪", side: "left", nearNode: 1, desc: "Patient drop-off & outpatient verification terminal" },
        { id: "lm_u1_2", name: "Fast-Mover Medication Shelves", icon: "🗄️", side: "right", nearNode: 2, desc: "Alphabetized stock bottles where look-alike generics sit close together" },
        { id: "lm_u1_3", name: "Prescription Verification Counter", icon: "📋", side: "left", nearNode: 4, desc: "Barcode scanner, Tall Man label printer & telephone handset" },
        { id: "lm_u1_4", name: "Controlled Storage Cabinets", icon: "🔐", side: "right", nearNode: 5, desc: "Double-locked drawer for psychotropic & sedative look-alikes" }
      ],
      levels: [
        {
          id: "level_001",
          levelNumber: 1,
          title: "Supported LASA Pair Recognition",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 10,
          activityType: "Interactive Shelf Inspection + Multiple Choice",
          scenarioTitle: "Morning Stock Check at Shelf 4",
          scenarioDesc: "Two stock bottles of hydrALAZINE and hydrOXYzine were returned to the same outpatient bin. Help Pharmacist Sarah separate them before morning rush.",
          learningObjective: "Recognize documented Look-Alike / Sound-Alike medication counterparts with visual and auditory pronunciation support.",
          samplePair: { primary: "hydrALAZINE", counterpart: "hydrOXYzine" }
        },
        {
          id: "level_002",
          levelNumber: 2,
          title: "Tall Man Lettering: Batch A",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 4, // Platinum
          xp: 15,
          activityType: "Label Highlighter + Tall Man Construction",
          scenarioTitle: "Relabeling the Fast-Mover Bins",
          scenarioDesc: "Use the Tall Man label printer at the Prescription Counter to highlight the distinguishing uppercase letters on buPROPion and busPIRone.",
          learningObjective: "Recognize the correct ISMP/FDA Tall Man lettering representation for foundational drug stems.",
          samplePair: { primary: "buPROPion", counterpart: "busPIRone" }
        },
        {
          id: "level_003",
          levelNumber: 3,
          title: "Tall Man Batch B & Acoustic Discrimination",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 15,
          activityType: "Triage Phone Audio + Pair Matching",
          scenarioTitle: "Noisy Outpatient Call-In",
          scenarioDesc: "A clinic nurse calls in a verbal prescription over background lobby noise. Listen closely to distinguish clonazePAM from cloNIDine.",
          learningObjective: "Differentiate look-alike Tall Man forms and discriminate spoken sound-alike medications.",
          samplePair: { primary: "clonazePAM", counterpart: "cloNIDine" }
        },
        {
          id: "level_004",
          levelNumber: 4,
          title: "Guided Tall Man Retrieval",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 15,
          activityType: "Guided Label Reconstruction",
          scenarioTitle: "Smudged Pediatric Discharge Slip",
          scenarioDesc: "A liquid steroid prescription has a blurred suffix. Reconstruct the exact Tall Man casing for predniSONE vs prednisoLONE.",
          learningObjective: "Retrieve and input distinguishing Tall Man uppercase segments from memory.",
          samplePair: { primary: "predniSONE", counterpart: "prednisoLONE" }
        },
        {
          id: "level_005",
          levelNumber: 5,
          title: "Pair Consolidation & Read-Back",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 4,
          xp: 15,
          activityType: "Drag-and-Drop Bin Sorting + Verbal Read-Back",
          scenarioTitle: "End-of-Shift Cabinet Audit",
          scenarioDesc: "Organize five mixed outpatient baskets and perform a formal Joint Commission telephone read-back verification.",
          learningObjective: "Reinforce pair associations and verify oral prescription statements through accurate verbal read-back.",
          samplePair: { primary: "traMADol", counterpart: "traZODone" }
        },
        {
          id: "level_001_mastery",
          levelNumber: "M",
          title: "Unit 1 Mastery Challenge",
          type: "unit_mastery",
          isMasteryLevel: true,
          state: "completed",
          stars: 4,
          xp: 25,
          activityType: "Unassisted Capstone Dispensary Shift",
          scenarioTitle: "Chief Pharmacist Sign-Off: Main Dispensary",
          scenarioDesc: "Complete a full unassisted verification shift across all Unit 1 generic stems to earn your Oncology & Critical Care Wing clearance!",
          learningObjective: "Demonstrate complete unassisted mastery across all Unit 1 LASA pairs and Tall Man terms.",
          samplePair: { primary: "hydrALAZINE", counterpart: "hydrOXYzine" }
        }
      ]
    },

    {
      id: "unit_002",
      unitNumber: 2,
      sectionId: "section-1",
      sectionTitle: "Section 1: Foundations",
      title: "SECTION 1 • UNIT 2",
      wingName: "Wing 2: Oncology & Critical Care",
      wingShort: "Oncology & Triage Wing",
      environmentName: "Oncology Cleanroom & Resuscitation / Triage Bay",
      description: "High-Alert & Oncology/Critical Care Pairs",
      subtitle: "Differentiate critical antineoplastics and high-risk look-alikes (CARBOplatin/CISplatin, vinBLAStine/vinCRIStine, epiNEPHrine/ePHEDrine) using verified Tall Man lettering.",
      unitMessage: "High-Alert Antineoplastic & Resuscitation Pairs",
      color: "#3b82f6",
      colorDark: "#1d4ed8",
      colorSoft: "rgba(59, 130, 246, 0.16)",
      colorGlow: "rgba(59, 130, 246, 0.48)",
      wingIcon: "🧪",
      status: "active",
      progressText: "4 / 6 Levels Completed • Active Wing",
      progressPercent: 67,
      campusCoords: { x: 46, y: 32 },
      mascotIntro: "We're inside the Oncology Cleanroom & Resuscitation Bay! Every vial here is High-Alert—let's perform dual independent checks together.",
      mascotHints: [
        "High-Alert Warning: 'vinCRIStine' and 'vinBLAStine' share the Vinca alkaloid stem, but vincristine has strict fatal neurotoxicity dose caps!",
        "Cleanroom Tip: Before compounding taxanes, always verify 'DOCEtaxel' vs 'PACLitaxel' against the patient's BSA schedule.",
        "Crash Cart Alert: 'epiNEPHrine' and 'ePHEDrine' vials often sit in adjacent emergency drawers. Look for the 'NEPH' vs 'PHED' Tall Man letters!"
      ],
      lasaPairs: [
        { id: "lasa_014", primary: "acetaZOLAMIDE", counterpart: "acetoHEXAMIDE", risk: "Carbonic anhydrase inhibitor vs. sulfonylurea; severe hypoglycemia." },
        { id: "lasa_015", primary: "CARBOplatin", counterpart: "CISplatin", risk: "Platinum antineoplastics; lethal nephrotoxicity and ototoxicity if confused." },
        { id: "lasa_016", primary: "DOCEtaxel", counterpart: "PACLitaxel", risk: "Antineoplastic taxanes with distinct dosing & premedication protocols." },
        { id: "lasa_017", primary: "DAUNOrubicin", counterpart: "DOXOrubicin", risk: "Anthracyclines; cumulative cardiotoxicity and severe myelosuppression." },
        { id: "lasa_018", primary: "vinBLAStine", counterpart: "vinCRIStine", risk: "Vinca alkaloids; fractionated dose difference causes fatal neurotoxicity." },
        { id: "lasa_019", primary: "epiNEPHrine", counterpart: "ePHEDrine", risk: "Vasoactive emergency agents; dramatic potency & receptor differences." }
      ],
      landmarks: [
        { id: "lm_u2_1", name: "Oncology Preparation Hood", icon: "🔬", side: "left", nearNode: 1, desc: "Negative-pressure laminar airflow hood for chemotherapy verification" },
        { id: "lm_u2_2", name: "ISO-5 Sterile Cleanroom", icon: "🛡️", side: "right", nearNode: 2, desc: "Dual-check pass-through window for taxanes & platinum vials" },
        { id: "lm_u2_3", name: "Emergency Resuscitation Bay", icon: "⚡", side: "left", nearNode: 4, desc: "Crash-cart tray with vasoactive syringe slots (epiNEPHrine / ePHEDrine)" },
        { id: "lm_u2_4", name: "High-Alert Quarantine Vault", icon: "☣️", side: "right", nearNode: 5, desc: "Red-bordered auxiliary warning lockbox for anthracyclines & Vinca alkaloids" }
      ],
      levels: [
        {
          id: "level_006",
          levelNumber: 1,
          title: "Supported Oncology & Resuscitation Recognition",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 10,
          activityType: "Cleanroom Pass-Through Tray Inspection",
          scenarioTitle: "Platinum Protocol Double-Check",
          scenarioDesc: "Inspect the pass-through tray inside the Oncology Preparation Area and separate CARBOplatin from CISplatin before compounding begins.",
          learningObjective: "Recognize high-alert antineoplastic and critical care look-alike pairs.",
          samplePair: { primary: "CARBOplatin", counterpart: "CISplatin" }
        },
        {
          id: "level_007",
          levelNumber: 2,
          title: "High-Alert Tall Man: Batch A",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 4,
          xp: 15,
          activityType: "High-Alert Auxiliary Sticker & Tall Man Tagging",
          scenarioTitle: "Taxane & Anthracycline Labeling",
          scenarioDesc: "Apply High-Alert warning tags and verify the Tall Man capitalization on DOCEtaxel/PACLitaxel and DAUNOrubicin/DOXOrubicin.",
          learningObjective: "Differentiate high-risk oncology stems through Tall Man lettering.",
          samplePair: { primary: "DOCEtaxel", counterpart: "PACLitaxel" }
        },
        {
          id: "level_008",
          levelNumber: 3,
          title: "High-Alert Tall Man Batch B & Acoustic Discrimination",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 15,
          activityType: "Resuscitation Bay Audio Order + Rapid Match",
          scenarioTitle: "Code Blue Crash Cart Callout",
          scenarioDesc: "Dr. Vance calls out a vasoactive order during an emergency triage transfer. Distinguish epiNEPHrine from ePHEDrine under pressure.",
          learningObjective: "Acoustically discriminate high-risk sound-alikes and recognize critical Tall Man distinctions.",
          samplePair: { primary: "epiNEPHrine", counterpart: "ePHEDrine" }
        },
        {
          id: "level_009",
          levelNumber: 4,
          title: "Guided High-Alert Retrieval",
          type: "level",
          isMasteryLevel: false,
          state: "completed",
          stars: 3,
          xp: 15,
          activityType: "Cleanroom Hood Tall Man Construction",
          scenarioTitle: "Vinca Alkaloid Safety Lock",
          scenarioDesc: "Complete the independent Tall Man verification log for vinBLAStine vs vinCRIStine before unlocking the High-Alert vault.",
          learningObjective: "Retrieve critical antineoplastic and vasoactive Tall Man segments.",
          samplePair: { primary: "vinBLAStine", counterpart: "vinCRIStine" }
        },
        {
          id: "level_010",
          levelNumber: 5,
          title: "Critical Care Consolidation & Read-Back",
          type: "level",
          isMasteryLevel: false,
          state: "current",
          stars: 0,
          xp: 15,
          activityType: "Crash-Cart Tray Drag-and-Drop + Telephone Read-Back",
          scenarioTitle: "Oncology & Triage Shift Hand-Off",
          scenarioDesc: "Sort the high-alert staging shelf and complete the verbal read-back check with Attending Dr. Vance.",
          learningObjective: "Verify critical care verbal orders through structured oral read-back.",
          samplePair: { primary: "DAUNOrubicin", counterpart: "DOXOrubicin" }
        },
        {
          id: "level_002_mastery",
          levelNumber: "M",
          title: "Unit 2 Mastery Challenge",
          type: "unit_mastery",
          isMasteryLevel: true,
          state: "available", // Ready to test Mastery Simulation in prototypes!
          stars: 0,
          xp: 25,
          activityType: "Capstone Cleanroom & Crash-Cart Dual Verification",
          scenarioTitle: "Capstone Clearance: High-Alert & Oncology Wing",
          scenarioDesc: "Demonstrate unassisted mastery across all Unit 2 high-alert oncology and resuscitation pairs to unlock Wing 3 (Inpatient & ICU Ward)!",
          learningObjective: "Demonstrate unassisted mastery on high-alert medications.",
          samplePair: { primary: "CARBOplatin", counterpart: "CISplatin" }
        }
      ]
    },

    {
      id: "unit_003",
      unitNumber: 3,
      sectionId: "section-1",
      sectionTitle: "Section 1: Foundations",
      title: "SECTION 1 • UNIT 3",
      wingName: "Wing 3: Inpatient & ICU Ward",
      wingShort: "Inpatient & ICU Ward",
      environmentName: "Inpatient Ward, IV Preparation Room & Surgical ICU Step-Down",
      description: "Suffix Distinctions & Antimicrobial/CNS Look-Alikes",
      subtitle: "Distinguish subtle suffix variations in cephalosporins, psychotropics, and critical care sedatives (ceFAZolin/cefTRIAXone, fentaNYL/SUFentanil).",
      unitMessage: "Antimicrobial Suffixes & Psychotropic Look-Alikes",
      color: "#a855f7",
      colorDark: "#7e22ce",
      colorSoft: "rgba(168, 85, 247, 0.16)",
      colorGlow: "rgba(168, 85, 247, 0.45)",
      wingIcon: "💉",
      status: "locked",
      progressText: "0 / 6 Levels • Unlocks after Unit 2 Mastery",
      progressPercent: 0,
      campusCoords: { x: 74, y: 58 },
      mascotIntro: "This is the Inpatient Ward & Surgical ICU Step-Down! Cephalosporin IV bags and potent opioid infusions demand eagle-eyed suffix checks.",
      mascotHints: [
        "ICU Alert: 'SUFentanil' is up to 10 times more potent than 'fentaNYL'. Always verify the 'SUF' prefix during surgical step-down transfers!",
        "Cephalosporin Rule: 'ceFAZolin', 'cefTAZidime', and 'cefTRIAXone' all start with 'cef-' — Tall Man lettering spotlights the middle stem!",
        "Complete Unit 2 Mastery (or click 'Simulate Mastery Win') to unlock this wing!"
      ],
      lasaPairs: [
        { id: "lasa_026", primary: "ceFAZolin", counterpart: "cefTRIAXone", risk: "1st-gen vs. 3rd-gen cephalosporin; spectrum failure in CNS sepsis." },
        { id: "lasa_027", primary: "cefoTEtan", counterpart: "cefOXitin", risk: "Cephamycins; coagulopathy/bleeding risk with NMTT side chain." },
        { id: "lasa_028", primary: "cefTAZidime", counterpart: "cefTRIAXone", risk: "Pseudomonas coverage mismatch in critically ill ICU patients." },
        { id: "lasa_029", primary: "chlorproMAZINE", counterpart: "chlorproPAMIDE", risk: "Antipsychotic vs. sulfonylurea; profound protracted hypoglycemia." },
        { id: "lasa_030", primary: "fentaNYL", counterpart: "SUFentanil", risk: "10-fold synthetic opioid potency difference; fatal respiratory arrest." }
      ],
      landmarks: [
        { id: "lm_u3_1", name: "Inpatient Nursing Station", icon: "🛏️", side: "left", nearNode: 1, desc: "Central acute-care telemetry & chart hand-off desk" },
        { id: "lm_u3_2", name: "Sterile IV Admixture Station", icon: "💧", side: "right", nearNode: 2, desc: "Hanging IV piggyback rack for cephalosporin antibiotics" },
        { id: "lm_u3_3", name: "Ward Medication Trolley", icon: "🛒", side: "left", nearNode: 4, desc: "Unit-dose cassette drawers for morning inpatient rounds" },
        { id: "lm_u3_4", name: "Surgical ICU Step-Down Bay", icon: "🫀", side: "right", nearNode: 5, desc: "Smart infusion pumps for fentaNYL vs SUFentanil sedation" }
      ],
      levels: [
        {
          id: "level_011",
          levelNumber: 1,
          title: "Supported Antimicrobial & CNS Recognition",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 10,
          activityType: "IV Piggyback Rack Inspection",
          scenarioTitle: "Morning IV Piggyback Verification",
          scenarioDesc: "Check the hanging antibiotic bags in the IV Preparation Room to ensure ceFAZolin and cefTRIAXone are routed to the right patients.",
          learningObjective: "Recognize antimicrobial suffix variations and sedative look-alikes.",
          samplePair: { primary: "ceFAZolin", counterpart: "cefTRIAXone" }
        },
        {
          id: "level_012",
          levelNumber: 2,
          title: "Antimicrobial & CNS Tall Man: Batch A",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "IV Bag Label Tall Man Construction",
          scenarioTitle: "Cephalosporin Stem Audit",
          scenarioDesc: "Verify Tall Man labels across cefoTEtan/cefOXitin and cefTAZidime/cefTRIAXone before loading the ward trolley.",
          learningObjective: "Differentiate antimicrobial prefixes and suffixes with Tall Man lettering.",
          samplePair: { primary: "cefoTEtan", counterpart: "cefOXitin" }
        },
        {
          id: "level_013",
          levelNumber: 3,
          title: "Antimicrobial Tall Man Batch B & Acoustic Discrimination",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "ICU Intercom Audio + Pair Matching",
          scenarioTitle: "Surgical Step-Down Sedation Transfer",
          scenarioDesc: "Nurse Alex calls over the ICU intercom to confirm an infusion pump changeover between fentaNYL and SUFentanil.",
          learningObjective: "Discriminate spoken sound-alikes and recognize subtle antimicrobial suffix differences.",
          samplePair: { primary: "fentaNYL", counterpart: "SUFentanil" }
        },
        {
          id: "level_014",
          levelNumber: 4,
          title: "Guided Suffix & Stem Retrieval",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "Unit-Dose Trolley Label Entry",
          scenarioTitle: "Unit-Dose Cassette Check",
          scenarioDesc: "Type the distinguishing suffix segments for chlorproMAZINE vs chlorproPAMIDE in the inpatient cassette drawer.",
          learningObjective: "Retrieve distinguishing segments for confusable cephalosporins and sedatives.",
          samplePair: { primary: "chlorproMAZINE", counterpart: "chlorproPAMIDE" }
        },
        {
          id: "level_015",
          levelNumber: 5,
          title: "Antimicrobial Consolidation & Read-Back",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "IV Trolley Sorting + Verbal Read-Back",
          scenarioTitle: "Sepsis Protocol Rapid Hand-Off",
          scenarioDesc: "Match five inpatient antimicrobial and sedative pairs and perform verbal read-back verification.",
          learningObjective: "Verify oral antimicrobial and opioid prescriptions through verbal read-back.",
          samplePair: { primary: "cefTAZidime", counterpart: "cefTRIAXone" }
        },
        {
          id: "level_003_mastery",
          levelNumber: "M",
          title: "Unit 3 Mastery Challenge",
          type: "unit_mastery",
          isMasteryLevel: true,
          state: "locked",
          stars: 0,
          xp: 25,
          activityType: "Unassisted ICU & Inpatient Rounds Capstone",
          scenarioTitle: "Capstone Clearance: Inpatient & Surgical ICU",
          scenarioDesc: "Complete unassisted ICU rounds across all Unit 3 antimicrobial and CNS look-alikes to unlock Wing 4!",
          learningObjective: "Demonstrate unassisted mastery across all Unit 3 pairs.",
          samplePair: { primary: "fentaNYL", counterpart: "SUFentanil" }
        }
      ]
    },

    {
      id: "unit_004",
      unitNumber: 4,
      sectionId: "section-2",
      sectionTitle: "Section 2: Advanced Differentiation",
      title: "SECTION 2 • UNIT 1 (UNIT 4)",
      wingName: "Wing 4: Specialty & Cold-Chain Clinic",
      wingShort: "Specialty & Cold-Chain",
      environmentName: "Specialty Clinic, Cold-Chain Insulin Vault & Discharge Counseling Wing",
      description: "Brand Name Confusions & Specialized Formulations",
      subtitle: "Differentiate high-risk brand look-alikes (Humalog/Humulin R, NovoLOG/NovoLIN R, ZyPREXA/ZyrTEC, TopAMAX/Toprol-XL) documented in ISMP MERP.",
      unitMessage: "High-Risk Brand Name Look-Alikes & Sound-Alikes",
      color: "#ec4899",
      colorDark: "#be185d",
      colorSoft: "rgba(236, 72, 153, 0.16)",
      colorGlow: "rgba(236, 72, 153, 0.45)",
      wingIcon: "❄️",
      status: "locked",
      progressText: "0 / 6 Levels • Unlocks after Unit 3 Mastery",
      progressPercent: 0,
      campusCoords: { x: 82, y: 24 },
      mascotIntro: "Welcome to the Specialty Clinic & Cold-Chain Vault! Rapid-acting and regular insulins look nearly identical inside a frosted fridge—let's keep them segregated!",
      mascotHints: [
        "Cold-Chain Alert: 'Humalog' (rapid-acting) vs 'Humulin R' (regular) and 'NovoLOG' vs 'NovoLIN R' have drastically different onset profiles!",
        "Brand Look-Alike Warning: 'ZyPREXA' (antipsychotic) and 'ZyrTEC' (antihistamine) share the 'Zy-' prefix—confusing them causes dangerous sedation and falls!",
        "Counseling Tip: Always check indication when verifying 'TopAMAX' (migraine/seizure) vs 'Toprol-XL' (beta-blocker)."
      ],
      lasaPairs: [
        { id: "lasa_039", primary: "Humalog", counterpart: "Humulin R", risk: "Rapid-acting vs. short-acting regular insulin; severe hypoglycemia." },
        { id: "lasa_040", primary: "NovoLOG", counterpart: "NovoLIN R", risk: "Insulin aspart vs. regular human insulin; onset & peak mismatch." },
        { id: "lasa_041", primary: "Lantus", counterpart: "Lente", risk: "Basal glargine vs. intermediate insulin; nocturnal hypoglycemic shock." },
        { id: "lasa_042", primary: "LaMICtal", counterpart: "LaMISil", risk: "Anticonvulsant vs. antifungal; loss of seizure control & SJS risk." },
        { id: "lasa_043", primary: "ZyPREXA", counterpart: "ZyrTEC", risk: "Antipsychotic vs. allergy tablet; severe sedation and orthostatic falls." }
      ],
      landmarks: [
        { id: "lm_u4_1", name: "Specialty Outpatient Reception", icon: "🩺", side: "left", nearNode: 1, desc: "Endocrinology & neurology specialty intake counter" },
        { id: "lm_u4_2", name: "Cold-Chain Refrigerator (2°C–8°C)", icon: "🧊", side: "right", nearNode: 2, desc: "Temperature-monitored glass fridge for insulin vials & pens" },
        { id: "lm_u4_3", name: "Segregated Insulin Vault", icon: "💉", side: "left", nearNode: 4, desc: "Color-coded Rapid-Acting (-LOG) vs Regular (-LIN R) dividers" },
        { id: "lm_u4_4", name: "Discharge Counseling Booth", icon: "🗣️", side: "right", nearNode: 5, desc: "Private consultation desk for patient teach-back & brand check" }
      ],
      levels: [
        {
          id: "level_016",
          levelNumber: 1,
          title: "Supported Brand & Insulin Recognition",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 10,
          activityType: "Cold-Chain Fridge Shelf Inspection",
          scenarioTitle: "Cold-Chain Insulin Segregation",
          scenarioDesc: "Open the 4°C Cold-Chain Refrigerator and separate Humalog/NovoLOG rapid-acting pens from Humulin R/NovoLIN R vials.",
          learningObjective: "Recognize documented brand-name and insulin look-alike / sound-alike pairs.",
          samplePair: { primary: "NovoLOG", counterpart: "NovoLIN R" }
        },
        {
          id: "level_017",
          levelNumber: 2,
          title: "Brand Name Tall Man: Batch A",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "Brand Bin Tall Man Tagging",
          scenarioTitle: "Neurology & Allergy Shelf Separation",
          scenarioDesc: "Apply ISMP Table 3 Tall Man labels to LaMICtal/LaMISil and ZyPREXA/ZyrTEC in the Specialty Clinic dispensary.",
          learningObjective: "Differentiate high-risk brand names through ISMP Table 3 Tall Man lettering.",
          samplePair: { primary: "ZyPREXA", counterpart: "ZyrTEC" }
        },
        {
          id: "level_018",
          levelNumber: 3,
          title: "Brand Tall Man Batch B & Acoustic Discrimination",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "Clinic Phone Audio + Pair Matching",
          scenarioTitle: "Outpatient Refill Voice Message",
          scenarioDesc: "Listen to a voicemail refill request and distinguish TopAMAX from Toprol-XL by checking the clinical indication.",
          learningObjective: "Acoustically discriminate look-alike brand names like ZyPREXA/ZyrTEC and TopAMAX/Toprol-XL.",
          samplePair: { primary: "TopAMAX", counterpart: "Toprol-XL" }
        },
        {
          id: "level_019",
          levelNumber: 4,
          title: "Guided Brand Retrieval",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "Discharge Label Reconstruction",
          scenarioTitle: "Discharge Pen Verification",
          scenarioDesc: "Enter the exact Tall Man uppercase letters for NovoLOG vs NovoLIN R on the patient's discharge instruction card.",
          learningObjective: "Retrieve and input distinguishing brand-name Tall Man segments.",
          samplePair: { primary: "NovoLOG", counterpart: "NovoLIN R" }
        },
        {
          id: "level_020",
          levelNumber: 5,
          title: "Brand Consolidation & Telephone Read-Back",
          type: "level",
          isMasteryLevel: false,
          state: "locked",
          stars: 0,
          xp: 15,
          activityType: "Counseling Tray Drag-and-Drop + Read-Back",
          scenarioTitle: "Discharge Counseling Teach-Back",
          scenarioDesc: "Verify five brand-name prescriptions at the Discharge Counseling Booth and complete telephone read-back.",
          learningObjective: "Verify outpatient brand medication orders through telephone read-back.",
          samplePair: { primary: "LaMICtal", counterpart: "LaMISil" }
        },
        {
          id: "level_004_mastery",
          levelNumber: "M",
          title: "Unit 4 Mastery Challenge",
          type: "unit_mastery",
          isMasteryLevel: true,
          state: "locked",
          stars: 0,
          xp: 25,
          activityType: "Medical Center Grand Capstone Shift",
          scenarioTitle: "Senior Medication Safety Officer Certification",
          scenarioDesc: "Demonstrate unassisted mastery across all Unit 4 brand and insulin look-alike pairs to complete the Medical Center curriculum!",
          learningObjective: "Demonstrate unassisted mastery across all Unit 4 brand pairs.",
          samplePair: { primary: "Humalog", counterpart: "Humulin R" }
        }
      ]
    }
  ],

  supportingSections: {
    practice: {
      title: "Practice Hub • Leitner Spaced Repetition",
      icon: "🏋️",
      subtitle: "Heart-safe retrieval drills that reinforce your 4-stage Leitner memory boxes and refill stamina (+1 ❤️ & +10 💎).",
      cards: [
        { title: "Daily Spaced Review (Due Now)", badge: "8 Pairs Due", desc: "Leitner Box 1–3 pairs scheduled for optimal memory consolidation today.", color: "#2bb696", actionText: "Start Due Review" },
        { title: "Mistakes Clinic", badge: "2 Recent", desc: "Targeted remediation on DAUNOrubicin / DOXOrubicin and epiNEPHrine / ePHEDrine.", color: "#f0b429", actionText: "Review Mistakes" },
        { title: "Sound-Alike Audio Read-Back Drill", badge: "100 Neural Clips", desc: "Practice telephone prescription read-back at 1.0x and 0.75x speed.", color: "#3b82f6", actionText: "Launch Audio Drill" },
        { title: "Quick 60-Second Rapid Match", badge: "+1 ❤️ Refill", desc: "Fast orthographic discrimination sprint across unlocked units.", color: "#a855f7", actionText: "Start Quick Drill" }
      ]
    },
    quests: {
      title: "Daily Safety Quests & Milestones",
      icon: "🏆",
      subtitle: "Complete daily clinical vigilance missions to earn bonus XP and Diamonds.",
      cards: [
        { title: "Complete 1 High-Alert Oncology Level", badge: "1 / 1 • Ready to Claim!", desc: "Reward: +30 XP & +20 💎", color: "#2dab69", actionText: "Claim Bounty" },
        { title: "Score 100% Accuracy (Platinum Tier) on Any Level", badge: "In Progress (0 / 1)", desc: "Reward: +40 XP & +25 💎", color: "#3b82f6", actionText: "Go to Unit Map" },
        { title: "Verify 5 Telephone Read-Back Orders", badge: "3 / 5 Verified", desc: "Reward: +25 XP & +15 💎", color: "#a855f7", actionText: "Continue Audio Practice" }
      ]
    },
    shop: {
      title: "Apothecary Supply Shop & Themes",
      icon: "🛍️",
      subtitle: "Spend earned Diamonds (💎 385 available) on stamina refills, streak protection, and clinical themes.",
      cards: [
        { title: "Full Heart Stamina Refill", badge: "5 / 5 Hearts Full", desc: "Instantly restore all 5 Hearts (or practice for free in Practice Hub).", color: "#ea2b2b", actionText: "50 💎 (Full)" },
        { title: "Streak Freeze Syringe", badge: "Equipped (2/2)", desc: "Protects your 12-day clinical safety streak if you miss a shift.", color: "#38bdf8", actionText: "100 💎" },
        { title: "Cleanroom Neon & Apothecary Themes", badge: "15 Themes", desc: "Unlock Rare, Epic, and Legendary color palettes for your HUD & maps.", color: "#ec4899", actionText: "Browse Themes" }
      ]
    },
    profile: {
      title: "Intern Clinical Profile & Credentials",
      icon: "🧑‍⚕️",
      subtitle: "Alex Rivera • Clinical Pharmacy Intern (Level 7) • Mapúa Medication Safety Cohort",
      cards: [
        { title: "Clinical Vigilance Stats", badge: "12-Day Streak 🔥", desc: "10 / 24 Levels Completed • 26 / 50 ISMP Pairs Mastered • 94% Read-Back Accuracy", color: "#2bb696", actionText: "View Detailed Analytics" },
        { title: "Earned Safety Badges", badge: "7 / 12 Unlocked", desc: "Tall Man Vanguard • Cleanroom Guardian • Platinum First-Responder", color: "#f0b429", actionText: "Inspect Badges" },
        { title: "Avatar & Title Customization", badge: "Option C Active", desc: "Switch portrait identity: Clinical Intern, Pharmacist, Attending MD, or Triage RN.", color: "#3b82f6", actionText: "Customize Avatar" }
      ]
    }
  },

  comparisonMatrix: [
    {
      area: "Time to reach next lesson",
      optA: "Instant (0 extra clicks). Opens directly onto the active Unit Map with the current node pulsing.",
      optB: "2 steps (1 extra click). Opens on the Medical Center Campus first; player clicks a wing to enter its Unit Map.",
      optC: "Instant (0 extra clicks). Opens directly onto the active Unit Map, with a 1-tap 'View Medical Center Campus' zoom toggle."
    },
    {
      area: "World-building & spatial sense",
      optA: "Moderate. Each unit map is richly illustrated, but the 4 wings feel like separate chapters in a carousel/drawer.",
      optB: "Very High. Every session begins with a bird's-eye view of the entire 4-Wing Medical Center Campus.",
      optC: "Very High. Combines the focused regional map with the connected 4-Wing Medical Center Campus on demand and during unit transitions."
    },
    {
      area: "Navigation simplicity",
      optA: "Familiar header bar with Prev/Next arrows and a 'View All 4 Regions' modal list.",
      optB: "Strict 2-tier hierarchy (Campus Hub -> Wing Map -> Level), always requiring a 'Back to Campus' tap to switch wings.",
      optC: "Seamless bi-directional zoom toggle between the active Unit Map and the Campus Overview."
    },
    {
      area: "Unit discovery & big picture",
      optA: "Discovered by clicking '< Prev / Next >' or opening the 'View All 4 Regions' drawer.",
      optB: "All 4 clinical wings and their unlock connections are immediately visible on the landing screen.",
      optC: "Visible anytime via the prominent 'View Medical Center Campus' header button AND automatically spotlighted on Unit Mastery."
    },
    {
      area: "Progression & milestone celebration",
      optA: "Linear chapter advance; completing node 6 switches the carousel to the next unit map.",
      optB: "Completing a wing updates the wing badge on the Campus Hub when you return to it.",
      optC: "Cinematic Unit Mastery Transition: completing Node 6 zooms out to the Campus Map, animates the pathway unlocking the next wing, and guides you in."
    },
    {
      area: "Mascot Companion-Mentor integration",
      optA: "Mascot stands beside your active level node and offers unit tips & level briefings.",
      optB: "Mascot greets you at the Campus Plaza entrance, then accompanies you inside the selected wing.",
      optC: "Mascot lives beside your active node for instant hints, acts as Campus tour guide when zoomed out, and leads the wing-unlock celebration."
    },
    {
      area: "Mobile portrait usability",
      optA: "Very compact header bar; minimal vertical chrome above the 6-node winding path.",
      optB: "Requires tapping through the Campus screen before reaching the portrait level path on mobile.",
      optC: "Immediate portrait level path on launch, with a responsive 1-tap toggle to view the Campus map cleanly."
    },
    {
      area: "Visual flexibility",
      optA: "Best if units have no spatial relationship to one another.",
      optB: "Best if the macro campus map is more important than quick daily drills.",
      optC: "Supports both rapid daily micro-learning sessions and macro medical-center world exploration."
    },
    {
      area: "Overall strengths",
      optA: "Fastest minimalist switching; lowest UI complexity.",
      optB: "Strongest sense of entering a physical building with four distinct departments.",
      optC: "Zero-friction daily learning + full Medical Center world-building + dramatic Unit Mastery wing-unlock payoff."
    },
    {
      area: "Potential weaknesses",
      optA: "Weakest sense of a single connected persistent world; switching units feels like flipping pages.",
      optB: "The extra Campus Hub screen on every visit can create friction for frequent 3-minute micro-learning sessions.",
      optC: "Requires maintaining both the Unit Map view and the Campus Overview toggle state (slightly more UI state than A alone)."
    }
  ]
};
