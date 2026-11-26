/**
 * LASA-Quest — Visual Novel-Style Mascot Conversation Demo (Refined: "Show More, Say Less")
 * Lightweight, visual-first script with 1–2 short conversational sentences per turn.
 * Scenario: "A Confusing Prescription in the Community Pharmacy" (Unit 1 • Emerald #2dab69)
 */

window.LASA_VN_DATA = {
  meta: {
    scenarioTitle: "A Confusing Prescription",
    locationShort: "Community Pharmacy",
    unitColor: "#2dab69",
    mascotName: "Pilly",
    playerName: "Alex",
    playerAvatar: "🧑‍⚕️",
    targetPair: {
      primary: "hydrALAZINE",
      counterpart: "hydrOXYzine",
      primaryRole: "Vasodilator (High Blood Pressure)",
      counterpartRole: "Antihistamine (Allergy & Sedation)",
      takeaway: "Always use Tall Man lettering (hydrALAZINE vs hydrOXYzine) and separate their storage bins."
    }
  },

  expressions: {
    greeting: {
      id: "greeting",
      label: "Friendly",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#2dab69",
      animClass: "expr-greeting",
      emote: "👋",
      gesture: "none"
    },
    concerned: {
      id: "concerned",
      label: "Concerned",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#f59e0b",
      animClass: "expr-concerned",
      emote: "❗",
      gesture: "point-right"
    },
    curious: {
      id: "curious",
      label: "Curious",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#38bdf8",
      animClass: "expr-curious",
      emote: "❓",
      gesture: "tilt"
    },
    investigating: {
      id: "investigating",
      label: "Inspecting",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#a855f7",
      animClass: "expr-investigating",
      emote: "🔎",
      gesture: "point-down"
    },
    mentor: {
      id: "mentor",
      label: "Explaining",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#2bb696",
      animClass: "expr-mentor",
      emote: "💡",
      gesture: "point-left"
    },
    excited: {
      id: "excited",
      label: "Excited!",
      sprite: "../../src/assets/mascot/mascot_energy.png",
      color: "#f0b429",
      animClass: "expr-excited",
      emote: "🌟",
      gesture: "bounce"
    },
    encouraging: {
      id: "encouraging",
      label: "Supportive",
      sprite: "../../src/assets/mascot/mascot_main.png",
      color: "#60a5fa",
      animClass: "expr-encouraging",
      emote: "💙",
      gesture: "gentle"
    }
  },

  // Visual Objects on the Pharmacy Counter Stage
  stageProps: [
    {
      id: "prop_rx",
      icon: "📋",
      title: "Rx #409",
      badge: "Urgent Order",
      highlightText: "Hydralazine 25 mg",
      visualTag: "For: High Blood Pressure",
      audioDrug: null,
      mascotExpression: "concerned",
      mascotLine: "This patient has dangerously high blood pressure. They need a vasodilator fast!"
    },
    {
      id: "prop_bottle_a",
      icon: "💊",
      title: "Bottle A",
      badge: "25 mg Tablets",
      highlightText: "hydrALAZINE",
      visualTag: "Vasodilator • Lowers BP",
      audioDrug: "hydralazine",
      mascotExpression: "mentor",
      mascotLine: "Look at 'ALAZINE' in caps—hydrALAZINE lowers blood pressure."
    },
    {
      id: "prop_bottle_b",
      icon: "⚠️",
      title: "Bottle B",
      badge: "25 mg Tablets",
      highlightText: "hydrOXYzine",
      visualTag: "Antihistamine • Causes Drowsiness",
      audioDrug: "hydroxyzine",
      mascotExpression: "concerned",
      mascotLine: "Careful! hydrOXYzine is for itching and anxiety—it won't treat high blood pressure."
    }
  ],

  scenes: [
    {
      id: "scene_1",
      number: 1,
      shortTitle: "1. Intro",
      steps: [
        {
          expression: "greeting",
          spotlightProp: null,
          text: "Hey Alex! Ready for a quick check at the pharmacy counter?"
        },
        {
          expression: "concerned",
          spotlightProp: "prop_rx",
          text: "Wait... look at that prescription and the two bottles in Bin H-14!"
        }
      ]
    },

    {
      id: "scene_2",
      number: 2,
      shortTitle: "2. Chat",
      promptLine: {
        expression: "curious",
        spotlightProp: "prop_bottle_a",
        text: "Both 25 mg bottles look almost identical on the shelf. What should we check first?"
      },
      choices: [
        {
          id: "c_rx",
          label: "Check the prescription",
          mascotExpression: "concerned",
          spotlightProp: "prop_rx",
          replyText: "Good call! Rx #409 is for high blood pressure—so we must pick the vasodilator."
        },
        {
          id: "c_names",
          label: "Compare the drug names",
          mascotExpression: "mentor",
          spotlightProp: "prop_bottle_a",
          replyText: "Both start with 'hydr-' and end with '-zine'! Watch the uppercase Tall Man letters in the middle."
        },
        {
          id: "c_bottles",
          label: "Inspect both bottles",
          mascotExpression: "excited",
          spotlightProp: "prop_bottle_b",
          replyText: "Let's do it! I put the order and both bottles right here on the counter."
        }
      ]
    },

    {
      id: "scene_3",
      number: 3,
      shortTitle: "3. Inspect",
      introLine: {
        expression: "investigating",
        spotlightProp: "prop_rx",
        text: "Tap the prescription and bottles above to inspect their labels!"
      }
    },

    {
      id: "scene_4",
      number: 4,
      shortTitle: "4. Activity",
      introLine: {
        expression: "mentor",
        spotlightProp: null,
        text: "Time to decide! Which bottle belongs with Rx #409 for high blood pressure?"
      },
      choices: [
        {
          id: "pick_hydralazine",
          isCorrect: true,
          icon: "💊",
          drugName: "hydrALAZINE 25 mg",
          tag: "Dispense this bottle"
        },
        {
          id: "pick_hydroxyzine",
          isCorrect: false,
          icon: "⚠️",
          drugName: "hydrOXYzine 25 mg",
          tag: "Dispense this bottle"
        }
      ]
    },

    {
      id: "scene_5",
      number: 5,
      shortTitle: "5. Feedback",
      branches: {
        correct: {
          expression: "excited",
          spotlightProp: "prop_bottle_a",
          mascotLine: "Nailed it! You picked hydrALAZINE—the right medicine for high blood pressure!",
          clinicalCard: {
            status: "correct",
            title: "Why It Matters",
            summary: "hydrALAZINE = Vasodilator (BP)  •  hydrOXYzine = Antihistamine (Sedative)"
          }
        },
        incorrect: {
          expression: "encouraging",
          spotlightProp: "prop_bottle_b",
          mascotLine: "Hold on—let's swap that bottle! hydrOXYzine is an antihistamine that causes drowsiness.",
          clinicalCard: {
            status: "incorrect",
            title: "Quick Tip: Check the Tall Man Letters",
            summary: "Look for hydrALAZINE ('ALAZINE') when treating high blood pressure!"
          }
        }
      }
    },

    {
      id: "scene_6",
      number: 6,
      shortTitle: "6. Finish",
      steps: [
        {
          expression: "excited",
          spotlightProp: null,
          text: "Great teamwork, Alex! Both bottles are now safely separated with Tall Man labels."
        }
      ]
    }
  ],

  variantComparison: [
    {
      criterion: "Layout & Feel",
      varA: "Classic Visual Novel: Edge-to-edge lower dialogue bar with a large center mascot sprite.",
      varB: "Modern Game Dialogue: Floating rounded 3D card with Duolingo-style tactile choice buttons.",
      varC: "Integrated Environmental VN: Interactive counter props stay front-and-center as the mascot points to them."
    },
    {
      criterion: "How Props Work",
      varA: "Props appear cleanly when needed during inspection and activity.",
      varB: "Props sit above the floating card in a tidy mobile-game layout.",
      varC: "Props remain permanently on the counter with live spotlight pointers from Pilly."
    },
    {
      criterion: "Best For",
      varA: "Pure character-focused visual novel conversations.",
      varB: "Cohesive Duolingo-inspired mobile adventure flow.",
      varC: "Blending dialogue directly with point-and-click object inspection."
    }
  ]
};
