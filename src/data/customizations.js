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
