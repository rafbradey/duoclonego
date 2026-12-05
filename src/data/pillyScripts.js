export const ONBOARDING_STEPS = [
    {
        id: "onb_welcome", targetSelector: '[data-onboarding-target="zone-selector"]', requireTargetClick: false, expression: "excited",
        lines: [
            { text: "Hi there! I’m Pilly, your safety guide. Let’s learn to spot look-alike and sound-alike drug names together.", expression: "excited" },
            { text: "Your stations: Storage → Shelving → Prescription Counter → Counseling Booth. You can preview any zone here anytime.", expression: "guide" }
        ]
    },
    {
        id: "onb_inspect_shelving", targetSelector: '[data-onboarding-target="zone-tab-2"]', requireTargetClick: true, expression: "guide",
        actionPrompt: "Click Zone 2 (Shelving) to preview another zone.",
        lines: [{ text: "Click Zone 2 (Shelving) to switch stations and explore its layout and safety theme anytime.", expression: "guide" }]
    },
    {
        id: "onb_return_storage", targetSelector: '[data-onboarding-target="zone-tab-1"]', requireTargetClick: true, expression: "alert",
        actionPrompt: "Click Zone 1 (Storage) to return to your starting zone.",
        lines: [{ text: "Now click Zone 1 (Storage) to head back to your starting station, where Stages 1–6 await.", expression: "alert" }]
    },
    {
        id: "onb_hud_safety", targetSelector: '[data-onboarding-target="hud-stats-bar"]', mobileTargetSelector: '[data-onboarding-target="mobile-hud-stats"]', requireTargetClick: false, expression: "default",
        lines: [
            { text: "Your HUD keeps 5 Hearts, Diamonds, and Active Quests close by. Check it as your skills and rewards grow.", expression: "default" },
            { text: "Low on hearts? The Practice Hub restores them with zero penalty. Practice is always part of safe learning.", expression: "proud" }
        ]
    },
    {
        id: "onb_zone_info", targetSelector: '[data-onboarding-target="zone-info-tool"]', mobileTargetSelector: '[data-onboarding-target="mobile-zone-info-tool"]', requireTargetClick: false, expression: "guide",
        lines: [
            { text: "Zone Info shows the exact medication pairs, stages, and safety themes you’ll practice in your current zone.", expression: "guide" }
        ]
    },
    {
        id: "onb_field_guide", targetSelector: '[data-onboarding-target="field-guide-tool"]', mobileTargetSelector: '[data-onboarding-target="mobile-field-guide-tool"]', requireTargetClick: false, expression: "proud",
        lines: [
            { text: "Field Guide covers Tall Man Lettering rules, pair spotlights, and lets you replay this tutorial anytime.", expression: "proud" }
        ]
    },
    {
        id: "onb_launch_stage_1", targetSelector: '[data-onboarding-target="first-stage-node"]', requireTargetClick: true, expression: "proud",
        actionPrompt: "Click Stage 1 to open its preview, then press START!",
        lines: [{ text: "You’re cleared for your first Storage drill! Click Stage 1 to preview it, then press Start.", expression: "proud" }]
    }
];

export const ZONE_NARRATIVE_BEATS = {
    storage: { beatId: "zone_intro_storage", title: "Zone 1 Briefing · Storage", lines: [
        { text: "Welcome to the stockroom! Safety starts before a medicine reaches the shelf.", expression: "guide" },
        { text: "Compare both full names. Keep similar-looking medicines apart, then practise until you can tell them apart.", expression: "proud" }
    ] },
    shelving: { beatId: "zone_intro_shelving", title: "Zone 2 Briefing · Shelving", lines: [
        { text: "You’re ready for the shelves! Read each full name before putting a box away.", expression: "excited" },
        { text: "Look at the capital letters. Similar names need their own space and a careful second look.", expression: "guide" }
    ] },
    prescription_counter: { beatId: "zone_intro_prescription_counter", title: "Zone 3 Briefing · Prescription Counter", lines: [
        { text: "Welcome to the prescription counter! Compare the order with the medicine label, one detail at a time.", expression: "guide" },
        { text: "Check the full name, strength and form. Pause and ask for another check if anything looks different.", expression: "alert" }
    ] },
    counseling_booth: { beatId: "zone_intro_counseling_booth", title: "Zone 4 Briefing · Counseling Booth", lines: [
        { text: "Welcome to your final station! Clear communication helps prevent sound-alike mix-ups.", expression: "proud" },
        { text: "Listen closely, then repeat the full medicine name. Similar sounds are easier to catch when you check twice.", expression: "guide" }
    ] }
};

export const MILESTONE_NARRATIVE_BEATS = {
    milestone_all_zones_mastered: { beatId: "milestone_all_zones_mastered", title: "Full LASA Safety Clearance", lines: [
        { text: "All four rotations mastered: 96/96 Platinum stars! Your careful checks have earned full LASA Safety Clearance.", expression: "excited" },
        { text: "From the stockroom to the patient conversation, you’ve practiced precision at every station.", expression: "proud" },
        { text: "Keep your skills fresh in the Practice Hub. I’ll be here whenever you want a quick review!", expression: "guide" }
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
        guideStep("practice_modes", "practice-modes", "Choose Spaced Review, Mistakes, Quick Practice, or Audio. No heart penalties; a completed review restores +1 Heart!", "excited"),
        guideStep("practice_reference", "practice-reference-search", "Search all 50 FDA/ISMP confusable medication pairs by drug or keyword, and filter across Levels 1–5.")
    ],
    quests_board: [
        guideStep("quests_progression", "quests-progression", "Progression Quests follow your four Pharmacy Zones. Clear stages and earn Platinum to collect their rewards."),
        guideStep("quests_daily", "quests-daily", "Daily Quests reset at local midnight. Global Achievements below them award a one-time bounty per account.", "proud")
    ],
    profile_analytics: [
        guideStep("profile_patterns", "profile-analytics", "See your accuracy over time and which practice types need a quick review."),
        guideStep("profile_matrix", "profile-stage-matrix", "Track your stars across all 24 stages and 4 zones. Earn 24/24 Platinum stars per zone to unlock the next.", "proud")
    ],
    mode_look_alike: [
        guideStep("look_compare", "lesson-question-stage", "Compare full medication names, syllable by syllable. Similar packaging or spelling can hide a crucial difference."),
        guideStep("look_check", "lesson-check-btn", "Select your answer, then press CHECK or Enter to submit. Take a careful second look first!", "proud")
    ],
    mode_sound_alike: [guideStep("sound_listen", "lesson-question-stage", "Play the clip and listen to each syllable. Use replay and speed controls to distinguish sound-alike names by ear.", "thinking")],
    mode_tall_man: [guideStep("tall_man_case", "lesson-question-stage", "Type exact FDA/ISMP TALLman spelling: match uppercase and lowercase in the distinguishing syllable. Case counts!", "alert")],
    mode_matching: [guideStep("matching_pairs", "lesson-question-stage", "Tap a drug, then its LASA counterpart on the other side. Link every pair before checking your answer.")],
    mode_dispensing_defense: [guideStep("dispense_check", "lesson-question-stage", "Check the simulated order’s indication, dosage, and quantity. Reject look-alike substitutions before dispensing.", "alert")],
    mode_unit_mastery: [guideStep("mastery_clearance", "lesson-progress-header", "Unit Mastery tests unassisted recall of high-risk pairs. Aim for 0 errors and 3-Star Platinum to unlock the next zone.", "proud")]
};
