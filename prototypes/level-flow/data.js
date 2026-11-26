/**
 * LASA-Quest — Phase 2: Core Level Flow & Pacing Architecture Demo
 * Compares:
 *   Option 1: "Bookend" Flow (Story Intro -> Continuous Exercise Queue -> Story Outro)
 *   Option 2: "3-Beat Clinical Shift" Flow (3 Connected Station Encounters per Level)
 *   Option 3: "Free-Form Room Exploration" Flow (Open Room Overview — Clear 3 Stations in Any Order)
 *
 * Uses confirmed Variant C (Integrated Environmental Visual Novel) + "Show More, Say Less"
 * Isolated inside prototypes/level-flow/ — zero impact on main application.
 */

window.LASA_LEVEL_FLOW_DATA = {
  levelMeta: {
    unitTitle: "Unit 1 • Community Pharmacy Dispensary",
    levelTitle: "Level 1.3 — Morning Rush at the Main Dispensary",
    unitColor: "#2dab69",
    xpReward: 20,
    diamondReward: 65
  },

  expressions: {
    greeting: {
      id: "greeting",
      label: "Ready",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#2dab69",
      emote: "👋",
      animClass: "expr-greeting"
    },
    concerned: {
      id: "concerned",
      label: "Alert!",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#f59e0b",
      emote: "❗",
      animClass: "expr-concerned"
    },
    investigating: {
      id: "investigating",
      label: "Inspecting",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#a855f7",
      emote: "🔎",
      animClass: "expr-investigating"
    },
    mentor: {
      id: "mentor",
      label: "Coaching",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#2bb696",
      emote: "💡",
      animClass: "expr-mentor"
    },
    excited: {
      id: "excited",
      label: "Cheering!",
      sprite: "../../src/assets/mascot/mascot_energy.png",
      color: "#f0b429",
      emote: "🌟",
      animClass: "expr-excited"
    },
    encouraging: {
      id: "encouraging",
      label: "Supportive",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#60a5fa",
      emote: "💙",
      animClass: "expr-encouraging"
    }
  },

  /**
   * The 3 Clinical Encounters / Stations that make up this Level
   * Each uses a distinct existing LASA-Quest activity mechanic inside the Variant C environment!
   */
  encounters: [
    {
      id: "enc_1",
      number: 1,
      stationName: "Station 1: Shelf Bin H-14",
      stationShort: "Bin H-14 Dispensing",
      stationIcon: "🗄️",
      pairLabel: "hydrALAZINE vs hydrOXYzine",
      activityBadge: "Drag-and-Drop Dispensing",
      roomPos: "left",
      introLine: "First up: Bin H-14! Two 25 mg amber bottles sit side-by-side—let's fill Rx #409.",
      promptLine: "Drag the right 25 mg bottle into the Rx #409 Tray for High Blood Pressure!",
      mechanic: "drag_dispense",
      rxSlip: {
        code: "RX #409",
        patient: "M. Santos",
        orderText: "Hydralazine 25 mg PO",
        indication: "High Blood Pressure (Hypertension)"
      },
      vials: [
        {
          id: "vial_hydralazine",
          isCorrect: true,
          title: "Bottle A",
          drugName: "hydrALAZINE",
          strength: "25 mg Tablets",
          tag: "Vasodilator • Lowers BP",
          audioSlug: "hydralazine"
        },
        {
          id: "vial_hydroxyzine",
          isCorrect: false,
          title: "Bottle B",
          drugName: "hydrOXYzine",
          strength: "25 mg Tablets",
          tag: "Antihistamine • Causes Drowsiness",
          audioSlug: "hydroxyzine"
        }
      ],
      feedback: {
        correct: "Nailed it! hydrALAZINE ('ALAZINE') lowers blood pressure, while hydrOXYzine is a sedating antihistamine.",
        incorrect: "Careful! hydrOXYzine ('OXY') is an antihistamine for itching—pick hydrALAZINE for blood pressure!"
      }
    },

    {
      id: "enc_2",
      number: 2,
      stationName: "Station 2: Triage Telephone",
      stationShort: "Triage Phone Order",
      stationIcon: "📞",
      pairLabel: "cloNIDine vs clonazePAM",
      activityBadge: "Sound-Alike Audio Read-Back",
      roomPos: "center",
      introLine: "Hold on—the ER Triage phone is ringing! Let's take the verbal order.",
      promptLine: "Listen to Dr. Vance's audio order for acute hypertension, then verify the read-back!",
      mechanic: "audio_readback",
      callerName: "Dr. Vance • Trauma Bay 2",
      callerQuote: "\"We need 0.1 mg oral for acute blood pressure control—please read back the drug name!\"",
      audioSlug: "clonidine",
      choices: [
        {
          id: "rb_clonidine",
          isCorrect: true,
          drugName: "cloNIDine 0.1 mg",
          phonetic: "C-L-O-N-I-D-I-N-E",
          indicationTag: "Antihypertensive (Lowers BP)"
        },
        {
          id: "rb_clonazepam",
          isCorrect: false,
          drugName: "clonazePAM 0.1 mg",
          phonetic: "C-L-O-N-A-Z-E-P-A-M",
          indicationTag: "Benzodiazepine (Seizures / Panic)"
        }
      ],
      feedback: {
        correct: "Perfect read-back! Spelling out cloNIDine prevents confusing it with clonazePAM over noisy phone lines.",
        incorrect: "Watch out! clonazePAM is a benzodiazepine sedative—Dr. Vance ordered cloNIDine for blood pressure!"
      }
    },

    {
      id: "enc_3",
      number: 3,
      stationName: "Station 3: Tall Man Label Printer",
      stationShort: "Tall Man Label Printer",
      stationIcon: "🖨️",
      pairLabel: "buPROPion vs busPIRone",
      activityBadge: "Tall Man Lettering Construction",
      roomPos: "right",
      introLine: "Last task of the shift! Let's print a Tall Man shelf warning label for Bin B-04.",
      promptLine: "Tap or type the uppercase Tall Man segment that distinguishes buPROPion from busPIRone:",
      mechanic: "tall_man_label",
      targetDrugStandard: "bupropion 150 mg XL",
      targetRole: "Antidepressant / Smoking Cessation (vs. busPIRone for anxiety)",
      prefix: "bu",
      expectedSegment: "PROP",
      suffix: "ion",
      audioSlug: "bupropion",
      quickTiles: ["PROP", "PIR", "SONE", "LONE"],
      feedback: {
        correct: "Label printed! Capitalizing buPROPion vs busPIRone stops staff from grabbing the wrong bottle.",
        incorrect: "Almost! For bupropion, the distinguishing uppercase Tall Man stem in the middle is 'PROP' (buPROPion)."
      }
    }
  ],

  comparisonMatrix: [
    {
      criterion: "How the Level Unfolds",
      opt1: "1 Story Intro at the start -> 3 back-to-back exercises in a continuous queue -> 1 Story Outro.",
      opt2: "3 guided Clinical Encounters (Bin H-14 -> Ringing Triage Phone -> Tall Man Printer), each with a 1-sentence mascot transition.",
      opt3: "Open Pharmacy Room view showing all 3 stations at once; player taps any station in any order until all 3 are cleared."
    },
    {
      criterion: "Story & Environment Continuity",
      opt1: "Intro sets up Bin H-14, but Exercises 2 & 3 jump to other drugs without a story transition.",
      opt2: "100% connected: every exercise is triggered by an environmental event (shelf check -> phone rings -> label printer).",
      opt3: "High spatial freedom: you see the whole dispensary room and pick which station to tackle next."
    },
    {
      criterion: "Pacing & Click Count",
      opt1: "Fastest linear drill (fewest transitions).",
      opt2: "Balanced Duolingo-adventure rhythm (only 1 short sentence between stations; zero extra hub clicks).",
      opt3: "Adds 1 return-to-room transition between stations, giving an adventure point-and-click feel."
    }
  ]
};
