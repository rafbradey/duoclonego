export const ONBOARDING_STEPS = [
    {
        id: "onb_welcome", targetSelector: '[data-onboarding-target="zone-selector"]', requireTargetClick: false, expression: "excited",
        lines: [
            { text: "Hi, Pharmacy Intern! I’m Pilly, your pharmacy mentor. Let’s earn your safety clearance together.", expression: "excited" },
            { text: "Your rotations: Storage → Shelving → Prescription Counter → Counseling Booth. Each station builds on the last.", expression: "guide" }
        ]
    },
    {
        id: "onb_inspect_shelving", targetSelector: '[data-onboarding-target="zone-tab-2"]', requireTargetClick: true, expression: "guide",
        actionPrompt: "Click Zone 2 (Shelving) to inspect the clearance gate.",
        lines: [{ text: "Click 2. Shelving to inspect the next station and its safety-clearance requirement.", expression: "guide" }]
    },
    {
        id: "onb_return_storage", targetSelector: '[data-onboarding-target="zone-tab-1"]', requireTargetClick: true, expression: "alert",
        actionPrompt: "Click Zone 1 (Storage) to return to your station.",
        lines: [{ text: "The next zone needs 4-Star Platinum in all 6 stages: 24/24 stars. Click 1. Storage to return to your station.", expression: "alert" }]
    },
    {
        id: "onb_hud_safety", targetSelector: '[data-onboarding-target="hud-stats-bar"]', mobileTargetSelector: '[data-onboarding-target="mobile-hud-stats"]', requireTargetClick: false, expression: "default",
        lines: [
            { text: "Your HUD keeps 5 Hearts, Diamonds, and Active Quests close by. Check it as your skills and rewards grow.", expression: "default" },
            { text: "Low on hearts? The Practice Hub restores them with zero penalty. Practice is always part of safe learning.", expression: "proud" }
        ]
    },
    {
        id: "onb_launch_stage_1", targetSelector: '[data-onboarding-target="first-stage-node"]', requireTargetClick: true, expression: "proud",
        actionPrompt: "Click Stage 1 to start your first LASA drill!",
        lines: [{ text: "You’re cleared for your first Storage drill. Click Stage 1 and give those medication labels a careful second look!", expression: "proud" }]
    }
];

export const ZONE_NARRATIVE_BEATS = {
    storage: { beatId: "zone_intro_storage", title: "Zone 1 Briefing · Storage", lines: [
        { text: "Welcome to the stockroom, Intern. Safety starts before a medicine reaches the shelf.", expression: "guide" },
        { text: "Compare complete names, separate look-alikes, and earn Platinum clearance for your next rotation.", expression: "proud" }
    ] },
    shelving: { beatId: "zone_intro_shelving", title: "Zone 2 Clearance · Shelving", lines: [
        { text: "Storage clearance earned! Now keep the shelves as precise as your label checks.", expression: "excited" },
        { text: "Spot the Tall Man differences and give confusing names their own space. The nurse can use your help here.", expression: "guide" }
    ] },
    prescription_counter: { beatId: "zone_intro_prescription_counter", title: "Zone 3 Clearance · Prescription Counter", lines: [
        { text: "Your next rotation is the prescription counter. This is where every detail must agree.", expression: "guide" },
        { text: "Match the complete order to the selected medicine. A fellow pharmacist is ready for your independent double-check.", expression: "alert" }
    ] },
    counseling_booth: { beatId: "zone_intro_counseling_booth", title: "Zone 4 Rotation · Counseling Booth", lines: [
        { text: "Welcome to your final rotation, Intern. A safe handoff includes the patient’s understanding.", expression: "proud" },
        { text: "Listen closely, confirm the medication name, and use read-back to catch sound-alike confusion.", expression: "guide" }
    ] }
};

export const MILESTONE_NARRATIVE_BEATS = {
    milestone_all_zones_mastered: { beatId: "milestone_all_zones_mastered", title: "Full LASA Safety Clearance", lines: [
        { text: "All four rotations mastered: 96/96 Platinum stars! Your careful checks have earned full LASA Safety Clearance.", expression: "excited" },
        { text: "From the stockroom to the patient conversation, you’ve practiced precision at every station.", expression: "proud" },
        { text: "Keep your skills fresh in the Practice Hub. I’ll be here whenever you need a briefing, Intern!", expression: "guide" }
    ] }
};


function guideStep(id, target, text, expression = "guide") {
    return { id, targetSelector: `[data-guide-target="${target}"]`, requireTargetClick: false,
        allowFloatingFallback: true, lines: [{ text, expression }] };
}

export const CONTEXTUAL_GUIDES = {
    shop: [
        guideStep("shop_balance", "shop-balances", "Hearts keep your rotation moving. Earn Diamonds from stages, quests, and NPCs, then spend them here.", "excited"),
        guideStep("shop_boosts", "shop-powerups", "Heart Refills restore your stamina. Streak Freezes protect your daily learning streak when you miss a day."),
        guideStep("shop_style", "shop-customizations", "Collect Site Themes, Profile Avatars, and Emblems. Your purchases stay in your collection, ready to equip!", "proud")
    ],
    practice_hub: [
        guideStep("practice_modes", "practice-modes", "Choose Spaced Review, Mistakes, Quick Practice, or Audio. Reviews have zero heart penalties and completing one restores +1 Heart!", "excited"),
        guideStep("practice_reference", "practice-reference-search", "Search all 50 FDA/ISMP confusable medication pairs by drug or keyword, and filter across Levels 1–5.")
    ],
    quests_board: [
        guideStep("quests_progression", "quests-progression", "Progression Quests follow your four Pharmacy Zones. Clear stages and earn Platinum to collect their rewards."),
        guideStep("quests_daily", "quests-daily", "Daily Quests reset at local midnight. Global Achievements below them award a one-time bounty per account.", "proud")
    ],
    profile_analytics: [
        guideStep("profile_patterns", "profile-analytics", "Longitudinal Accuracy tracks your progress. Error Vulnerability Patterns point you toward the LASA skills that need practice."),
        guideStep("profile_matrix", "profile-stage-matrix", "Your 24-stage matrix groups ratings by Pharmacy Zone. Earn 24/24 Platinum stars in each zone to gain clearance for the next.", "proud")
    ],
    mode_look_alike: [
        guideStep("look_compare", "lesson-question-stage", "Compare the complete medication names visually, syllable by syllable. Similar packaging or spelling can hide an important difference."),
        guideStep("look_check", "lesson-check-btn", "Select your answer, then press CHECK or Enter to submit. Take a careful second look first!", "proud")
    ],
    mode_sound_alike: [guideStep("sound_listen", "lesson-question-stage", "Play the spoken audio clip and listen closely to each syllable. Use replay and speed controls to distinguish sound-alike names by ear.", "thinking")],
    mode_tall_man: [guideStep("tall_man_case", "lesson-question-stage", "Type the exact FDA/ISMP TALLman spelling, including uppercase and lowercase letters on the distinguishing syllable. Capitalization counts!", "alert")],
    mode_matching: [guideStep("matching_pairs", "lesson-question-stage", "Tap a drug on one side, then its commonly confused LASA counterpart on the other. Link every pair before checking your answer.")],
    mode_dispensing_defense: [guideStep("dispense_check", "lesson-question-stage", "Review the Simulated Prescription Order: indication, dosage, and quantity. Reject dangerous look-alike substitutions before dispensing.", "alert")],
    mode_unit_mastery: [guideStep("mastery_clearance", "lesson-progress-header", "Unit Mastery tests unassisted recall across this zone’s high-risk pairs. Aim for 0 errors and 4-Star Platinum to unlock the next zone.", "proud")]
};
