/** Percentage coordinates on the desktop 900 × 520 pharmacy floor plan. */
export const PHARMACY_ZONES = [
    {
        unitId: "unit_001", unitNumber: 1, zoneKey: "storage", zoneName: "Storage",
        zoneSubtitle: "Medication Inventory & Stockroom", accentColor: "#2dab69",
        nodePositions: [{ x: 14, y: 76 }, { x: 29, y: 44 }, { x: 46, y: 76 }, { x: 62, y: 42 }, { x: 77, y: 76 }, { x: 87, y: 26 }],
        npcPin: {
            id: "npc_storage_assistant", role: "Pharmacy Assistant", name: "Alex (Pharmacy Assistant)",
            challengeMode: "Look-Alike Spotter", teaser: "Help verify stockroom vials with visually similar labels before restocking.",
            x: 38, y: 19, unlockAfterLevelIndex: 1
        },
        progressionQuestIds: ["prog_u1_stages_1_3", "prog_u1_mastery"]
    },
    {
        unitId: "unit_002", unitNumber: 2, zoneKey: "shelving", zoneName: "Shelving",
        zoneSubtitle: "Organized Shelves & Tall Man Dividers", accentColor: "#488bd6",
        nodePositions: [{ x: 13, y: 75 }, { x: 28, y: 39 }, { x: 45, y: 74 }, { x: 61, y: 39 }, { x: 77, y: 76 }, { x: 87, y: 25 }],
        npcPin: {
            id: "npc_shelving_nurse", role: "Nurse", name: "Sam (Nurse)",
            challengeMode: "Tall Man Rescue", teaser: "Review Tall Man shelf labels with a nurse to keep look-alike medication bins safely separated.",
            x: 42, y: 17, unlockAfterLevelIndex: 1
        },
        progressionQuestIds: ["prog_u2_stages_1_3", "prog_u2_mastery"]
    },
    {
        unitId: "unit_003", unitNumber: 3, zoneKey: "prescription_counter", zoneName: "Prescription Counter",
        zoneSubtitle: "Prescription Verification & Safe Dispensing", accentColor: "#ba8451",
        nodePositions: [{ x: 14, y: 78 }, { x: 29, y: 43 }, { x: 46, y: 78 }, { x: 61, y: 42 }, { x: 77, y: 75 }, { x: 87, y: 25 }],
        npcPin: {
            id: "npc_counter_pharmacist", role: "Fellow Pharmacist", name: "Jordan (Fellow Pharmacist)",
            challengeMode: "Dispensing Defense", teaser: "Join a fellow pharmacist at the verification terminal to review a potentially confusing prescription order.",
            x: 40, y: 18, unlockAfterLevelIndex: 1
        },
        progressionQuestIds: ["prog_u3_mastery"]
    },
    {
        unitId: "unit_004", unitNumber: 4, zoneKey: "counseling_booth", zoneName: "Counseling Booth",
        zoneSubtitle: "Patient Consultation & Medication Read-Back", accentColor: "#9b79d5",
        nodePositions: [{ x: 13, y: 76 }, { x: 28, y: 41 }, { x: 45, y: 77 }, { x: 61, y: 41 }, { x: 77, y: 75 }, { x: 87, y: 24 }],
        npcPin: {
            id: "npc_booth_patient", role: "Patient", name: "Taylor (Patient)",
            challengeMode: "Sound-Alike Detector", teaser: "Help a patient confirm a medication name through a careful spoken read-back in the private counseling booth.",
            x: 40, y: 17, unlockAfterLevelIndex: 1
        },
        progressionQuestIds: ["prog_u4_mastery"]
    }
];

export function getZoneByUnitId(unitId) {
    return PHARMACY_ZONES.find((zone) => zone.unitId === unitId) || null;
}
