/**
 * LASA-Quest — Prototype 4: Original LASA-Quest UI + Mascot First-Time Onboarding & Level-Aware Guide
 * Preserves the exact original /learn and /lesson UI while adding:
 *   1. First-Time Player Welcome Tour on /learn (Spotlight + Animated Hand/Arrow Pointers)
 *   2. Everyday Mascot Companion Dock in Area "1" (Right Rail below Pharmacy Student card)
 *   3. Level-Specific In-Lesson Mascot Task Briefing, Visual UI Pointers, Live Hints & Feedback Drawer Reactions
 *
 * Isolated inside prototypes/guided-original/ — zero impact on src/
 */

window.LASA_GUIDED_ORIGINAL_DATA = {
  user: {
    displayName: "Pharmacy Student",
    handle: "@pharmacy_student",
    streak: 1,
    hearts: 3,
    maxHearts: 5,
    diamonds: 1370
  },

  unit1: {
    id: "unit_001",
    sectionBadge: "SECTION 1 • UNIT 1",
    title: "Look-Alike Drug Stems & Generic Confusions",
    dividerMessage: "ISMP & FDA Foundational Look-Alike Generic Confusions",
    guidebookPairs: [
      { primary: "buPROPion", counterpart: "busPIRone", note: "Antidepressant vs. Anxiolytic" },
      { primary: "hydrALAZINE", counterpart: "hydrOXYzine", note: "Vasodilator (BP) vs. Antihistamine (Sedation)" },
      { primary: "predniSONE", counterpart: "prednisoLONE", note: "Oral Prodrug vs. Active Liquid Steroid" },
      { primary: "clonazePAM", counterpart: "cloNIDine", note: "Benzodiazepine vs. Antihypertensive" },
      { primary: "traMADol", counterpart: "traZODone", note: "Opioid Analgesic vs. Antidepressant" }
    ]
  },

  /**
   * First-Time Player Spotlight Tour Steps on /learn
   */
  onboardingSteps: [
    {
      stepNumber: 1,
      targetElement: "area_1_mascot",
      expression: "greeting",
      emote: "👋",
      headline: "Welcome to LASA-Quest!",
      text: "Hi! I'm Pilly, your Companion-Mentor. I'll guide you through Look-Alike & Sound-Alike medication safety!",
      ctaLabel: "Show Me Around ▶"
    },
    {
      stepNumber: 2,
      targetElement: "guidebook_btn",
      expression: "mentor",
      emote: "📖",
      headline: "Check the Unit Guidebook Anytime",
      text: "Before starting a unit, you can tap GUIDEBOOK on the green banner to preview the drug pairs and Tall Man rules.",
      ctaLabel: "Next: Your First Level ▶"
    },
    {
      stepNumber: 3,
      targetElement: "level_001_node",
      expression: "excited",
      emote: "👈",
      headline: "Start Your First Level!",
      text: "Click on Level 1 (Supported LASA Pair Recognition) right now—I'll meet you inside and show you your task!",
      ctaLabel: "Launch Level 1 Now 🚀"
    }
  ],

  /**
   * All 6 Canonical Levels in Unit 1 — Each with its own Level-Aware Mascot Briefing,
   * Visual Pointer Target, Contextual Hint, and Actual Original Question Card Mechanic!
   */
  levels: [
    {
      id: "level_001",
      code: "1.1",
      levelNumber: 1,
      title: "Supported LASA Pair Recognition",
      defaultState: "completed",
      firstTimeState: "active", // In First-Time mode, Level 1 is the active pulsing starting node!
      stars: 3,
      xp: 10,
      mechanicType: "multiple_choice",
      area1PreviewNote: "Level 1 teaches basic visual & audio recognition of look-alike drug pairs.",
      lessonBriefing: {
        headline: "Level 1 Task: LASA Pair Recognition",
        text: "Your task: Differentiate look-alike drug names! Tap the 🔊 speaker icon first to hear how the drug sounds, then select its confusable counterpart.",
        pointerTarget: "audio_btn",
        pointerLabel: "👈 Tap 🔊 to hear pronunciation!"
      },
      mascotHint: "Hint: Look for the drug that shares the 'hydr-' prefix and '-zine' suffix with hydrALAZINE!",
      question: {
        scenario: "Outpatient Shelf Check: Two 25 mg stock bottles share the same prefix and suffix.",
        prompt: "Which medication is the documented Look-Alike / Sound-Alike (LASA) counterpart most frequently confused with hydrALAZINE?",
        audioDrug: "hydralazine",
        choices: [
          "hydrOXYzine",
          "buPROPion",
          "prednisoLONE",
          "cloNIDine"
        ],
        correctAnswer: "hydrOXYzine",
        explanation: "hydrALAZINE (vasodilator for hypertension) and hydrOXYzine (antihistamine for itching/anxiety) share identical 'hydr-' prefixes and '-zine' suffixes.",
        riskSummary: "Accidental substitution of hydrOXYzine for hydrALAZINE leaves severe hypertension untreated while causing unexpected CNS sedation."
      }
    },

    {
      id: "level_002",
      code: "1.2",
      levelNumber: 2,
      title: "Tall Man Lettering: Batch A",
      defaultState: "completed",
      firstTimeState: "locked",
      stars: 4, // Platinum 100%
      xp: 15,
      mechanicType: "tall_man_mcq",
      area1PreviewNote: "Level 2 introduces official FDA/ISMP Tall Man Lettering uppercase conventions.",
      lessonBriefing: {
        headline: "Level 2 Task: Spot the Tall Man Letters",
        text: "Your task: Choose the official ISMP Tall Man spelling! Tall Man lettering uses UPPERCASE letters to spotlight the exact middle syllables that differ.",
        pointerTarget: "choices_grid",
        pointerLabel: "👆 Compare the UPPERCASE stems!"
      },
      mascotHint: "Hint: Compare 'buPROPion' vs 'busPIRone'. Only the distinguishing middle stem ('PROP') is capitalized!",
      question: {
        scenario: "ISMP Table 1 Standard Verification: Emphasizing distinguishing generic syllables.",
        prompt: "Select the official FDA / ISMP Tall Man lettering representation for the antidepressant bupropion (commonly confused with buspirone):",
        audioDrug: "bupropion",
        choices: [
          "buPROPion",
          "BUpropion",
          "bupropION",
          "BUPROPION"
        ],
        correctAnswer: "buPROPion",
        explanation: "ISMP capitalizes only the distinguishing middle segment: buPROPion vs busPIRone.",
        riskSummary: "Confusing buPROPion (antidepressant with seizure risk on overdose) and busPIRone (anxiolytic) leads to therapeutic failure or toxicity."
      }
    },

    {
      id: "level_003",
      code: "1.3",
      levelNumber: 3,
      title: "Tall Man Batch B & Acoustic Discrimination",
      defaultState: "active", // Active pulsing teal node in the user's screenshot!
      firstTimeState: "locked",
      stars: 0,
      xp: 15,
      mechanicType: "sound_alike",
      area1PreviewNote: "Up Next (Level 3): Practice acoustic discrimination of sound-alike verbal prescription orders!",
      lessonBriefing: {
        headline: "Level 3 Task: Sound-Alike Audio Order",
        text: "Your task: Listen to the spoken prescription order and pick the exact drug you heard! If it sounds fast, tap '0.75x Slow' to hear every syllable clearly.",
        pointerTarget: "sound_deck",
        pointerLabel: "👈 Tap to play spoken order (or 0.75x Slow)!"
      },
      mascotHint: "Hint: Listen to the ending syllable! Does it end in '-NID-ine' (cloNIDine) or '-ze-PAM' (clonazePAM)?",
      question: {
        subtype: "read_back",
        prompt: "Listen to the incoming telephone order and select the exact medication spoken for read-back verification:",
        audioDrug: "clonidine",
        spokenDrug: "cloNIDine",
        choices: [
          "cloNIDine",
          "clonazePAM",
          "clomiPHENE",
          "clomiPRAMINE"
        ],
        correctAnswer: "cloNIDine",
        explanation: "The spoken order is cloNIDine (C-L-O-N-I-D-I-N-E), an antihypertensive alpha-2 agonist.",
        riskSummary: "Over noisy hospital telephone lines, cloNIDine (blood pressure) and clonazePAM (benzodiazepine) sound remarkably similar; Joint Commission requires spelled-out read-back."
      }
    },

    {
      id: "level_004",
      code: "1.4",
      levelNumber: 4,
      title: "Guided Tall Man Retrieval",
      defaultState: "locked",
      firstTimeState: "locked",
      stars: 0,
      xp: 15,
      mechanicType: "tall_man_guided",
      area1PreviewNote: "Level 4 trains active recall by typing the distinguishing uppercase Tall Man segment.",
      lessonBriefing: {
        headline: "Level 4 Task: Type the Tall Man Letters",
        text: "Your task: Type the missing UPPERCASE Tall Man segment into the framed input box! Watch the live preview update as you type.",
        pointerTarget: "tm_input",
        pointerLabel: "⌨️ Type 'ALAZINE' here (or click a quick tile)!"
      },
      mascotHint: "Hint: For hydralazine (vs. hydrOXYzine), the prefix is 'hydr' and the distinguishing Tall Man ending is 'ALAZINE'!",
      question: {
        standardName: "hydralazine",
        audioDrug: "hydralazine",
        prefix: "hydr",
        expectedSegment: "ALAZINE",
        suffix: "",
        correctAnswer: "hydrALAZINE",
        explanation: "In hydrALAZINE, the entire '-ALAZINE' segment is capitalized to contrast with hydrOXYzine.",
        riskSummary: "Active retrieval of Tall Man segments builds durable visual vigilance when checking shelf bottles."
      }
    },

    {
      id: "level_005",
      code: "1.5",
      levelNumber: 5,
      title: "Pair Consolidation & Read-Back",
      defaultState: "locked",
      firstTimeState: "locked",
      stars: 0,
      xp: 15,
      mechanicType: "matching",
      area1PreviewNote: "Level 5 consolidates all Unit 1 pairs through interactive two-column pair matching.",
      lessonBriefing: {
        headline: "Level 5 Task: Match Confusable Pairs",
        text: "Your task: Tap a Primary Medication in the left column, then tap its look-alike / sound-alike counterpart in the right column until all 3 pairs are matched!",
        pointerTarget: "matching_grid",
        pointerLabel: "👆 Tap Left drug, then tap Right counterpart!"
      },
      mascotHint: "Hint: Match similar prefixes together: buPROPion <-> busPIRone, hydrALAZINE <-> hydrOXYzine, predniSONE <-> prednisoLONE!",
      question: {
        prompt: "Tap the matching Look-Alike / Sound-Alike medication pairs:",
        pairs: [
          { left: "buPROPion", right: "busPIRone" },
          { left: "hydrALAZINE", right: "hydrOXYzine" },
          { left: "predniSONE", right: "prednisoLONE" }
        ],
        correctAnswer: "All 3 Unit 1 LASA Pairs Matched",
        explanation: "Every matched pair shares high orthographic and phonetic similarity documented in the ISMP Confused Drug Names list.",
        riskSummary: "Rapid pair association helps pharmacists recognize high-risk shelf neighbors immediately."
      }
    },

    {
      id: "level_001_mastery",
      code: "1.M",
      levelNumber: "M",
      title: "Unit 1 Mastery Challenge",
      isMastery: true,
      defaultState: "locked",
      firstTimeState: "locked",
      stars: 0,
      xp: 25,
      mechanicType: "tall_man_mastery",
      area1PreviewNote: "Unit 1 Capstone: Unscaffolded mastery check to unlock Unit 2!",
      lessonBriefing: {
        headline: "Unit 1 Mastery Capstone: Unassisted Recall",
        text: "Capstone task: Type the FULL medication name with exact case-sensitive Tall Man lettering—no prefix or suffix scaffolds this time! You've got this!",
        pointerTarget: "tm_mastery_input",
        pointerLabel: "🏆 Type full Tall Man name (e.g. predniSONE)"
      },
      mascotHint: "Capstone Tip: For prednisone (vs. prednisoLONE), keep 'predni' lowercase and capitalize 'SONE' -> predniSONE!",
      question: {
        standardName: "prednisone",
        audioDrug: "prednisone",
        expectedFull: "predniSONE",
        correctAnswer: "predniSONE",
        explanation: "predniSONE capitalizes 'SONE' to distinguish the oral prodrug from active prednisoLONE.",
        riskSummary: "In pediatric and hepatic-impairment patients, confusing predniSONE and prednisoLONE alters active corticosteroid bioavailability."
      }
    }
  ]
};
