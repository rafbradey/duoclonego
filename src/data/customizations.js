export const AVATARS_CATALOG = [
    { id: "default_male", name: "Classic Pharmacist A", cost: 0, isDefault: true, rarity: "common", image: "default_avatar_male.png", color: "#2dab69" },
    { id: "default_female", name: "Classic Pharmacist B", cost: 0, isDefault: true, rarity: "common", image: "default_avatar_female.png", color: "#488bd6" },
    { id: "avatar_rx_coat", name: "Lab Coat Scholar", cost: 150, rarity: "common", icon: "coat", color: "#2dab69" },
    { id: "avatar_mortar", name: "Compounding Specialist", cost: 250, rarity: "rare", icon: "mortar", color: "#488bd6" },
    { id: "avatar_stethoscope", name: "Ward Clinician", cost: 300, rarity: "rare", icon: "stethoscope", color: "#268c9b" },
    { id: "avatar_shield", name: "Safety Sentinel", cost: 450, rarity: "epic", icon: "shield", color: "#9471d1" },
    { id: "avatar_platinum_rx", name: "Platinum Apothecary", cost: 650, rarity: "legendary", icon: "platinum", color: "#00a9bb" }
];

export const EMBLEMS_CATALOG = [
    { id: "emblem_tallman", name: "TALLman Guardian", cost: 100, rarity: "common", icon: "letters", color: "#2dab69" },
    { id: "emblem_acoustic", name: "Read-Back Pro", cost: 200, rarity: "rare", icon: "audio", color: "#488bd6" },
    { id: "emblem_dispense", name: "Zero-Error Checker", cost: 350, rarity: "epic", icon: "check", color: "#9471d1" },
    { id: "emblem_caduceus", name: "Clinical Steward", cost: 400, rarity: "epic", icon: "clinical", color: "#b479af" },
    { id: "emblem_platinum_crown", name: "LASA Sovereign", cost: 600, rarity: "legendary", icon: "crown", color: "#b69316" }
];

export const getAvatarById = (id) => AVATARS_CATALOG.find((item) => item.id === id) || null;
export const getEmblemById = (id) => EMBLEMS_CATALOG.find((item) => item.id === id) || null;


export const PILLY_COSTUMES_CATALOG = [
    { id: "costume_intern", name: "Pharmacy Intern", description: "Crisp intern half-coat, badge & clipboard.", assetKey: "intern", cost: 0, minLevel: 1, unlockType: "default", isDefault: true, milestoneOnly: false, rarity: "common", color: "#2dab69" },
    { id: "costume_doctor", name: "Ward Doctor", description: "White clinician coat, stethoscope & head-mirror.", assetKey: "doctor", cost: 300, minLevel: 3, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "rare", color: "#488bd6" },
    { id: "costume_apothecary", name: "Master Apothecary", description: "Vintage herbalist cloak, mortar charm & herb vial.", assetKey: "apothecary", cost: 550, minLevel: 6, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "epic", color: "#2e8b57" },
    { id: "costume_platinum", name: "Platinum Chief Pharmacist", description: "Ceremonial Platinum uniform earned at Level 10.", assetKey: "platinum", cost: 0, minLevel: 10, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "legendary", color: "#00cbdc" }
];
export const PROFILE_BORDERS_CATALOG = [
    { id: "border_none", name: "Classic Frame", description: "Clean standard pharmacy avatar ring.", cost: 0, minLevel: 1, unlockType: "default", isDefault: true, milestoneOnly: false, rarity: "common", color: "#4b5563" },
    { id: "border_emerald_pulse", name: "Emerald Pulse", description: "Breathing apothecary-emerald aura unlocked at Level 2.", cost: 0, minLevel: 2, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "common", color: "#2dab69" },
    { id: "border_apothecary_gold", name: "Apothecary Gold Aura", description: "Rotating warm gold orbital sheen for advancing interns.", cost: 280, minLevel: 3, unlockType: "shop", isDefault: false, milestoneOnly: false, rarity: "rare", color: "#f5b82e" },
    { id: "border_platinum_shimmer", name: "Platinum Shimmer", description: "Iridescent cyan-mint sweeping shimmer unlocked at Level 5.", cost: 0, minLevel: 5, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "epic", color: "#00d9e8" },
    { id: "border_clinical_halo", name: "Clinical Mastery Halo", description: "Prismatic gold-and-platinum prestige halo unlocked at Level 10.", cost: 0, minLevel: 10, unlockType: "milestone", isDefault: false, milestoneOnly: true, rarity: "legendary", color: "#00f0ff" }
];
export const getPillyCostumeById = (id) => PILLY_COSTUMES_CATALOG.find((item) => item.id === id) || null;
export const getProfileBorderById = (id) => PROFILE_BORDERS_CATALOG.find((item) => item.id === id) || null;
