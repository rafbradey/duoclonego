/** Furniture-aligned percentage coordinates for landscape rooms and portrait corridors. */
const zoneDefinitions = [
    {
        unitId: "unit_001", unitNumber: 1, zoneKey: "storage", zoneName: "Storage",
        zoneSubtitle: "Medication Inventory & Stockroom", accentColor: "#2dab69",
        nodePositions: [{ x: 18, y: 74 }, { x: 18, y: 44 }, { x: 50, y: 31 }, { x: 68, y: 34 }, { x: 76, y: 74 }, { x: 40, y: 58 }],
        mobileNodePositions: [{ x: 26, y: 10 }, { x: 60, y: 20 }, { x: 68, y: 40 }, { x: 46, y: 51 }, { x: 36, y: 72 }, { x: 44, y: 92 }],
        checkpointPositions: [{ x: 32, y: 34 }, { x: 80, y: 46 }, { x: 56, y: 74 }],
        mobileCheckpointPositions: [{ x: 26, y: 30 }, { x: 74, y: 62 }, { x: 70, y: 82 }],
        routeStyle: "Perimeter Stockroom Inspection Loop",
        roomHotspots: [
            { id: "storage_crates", x: 9, y: 80, position: { x: 9, y: 80 }, mobilePosition: { x: 16, y: 85 }, label: "Receiving Crates", observation: "Fresh delivery crates! Check every outer carton label before unpacking look-alikes." },
            { id: "storage_bay", x: 34, y: 20, position: { x: 34, y: 20 }, mobilePosition: { x: 17, y: 45 }, label: "LASA Stocking Bay", observation: "Look-alike cartons never share a bin—one glance too fast can mix up hydrALAZINE and hydrOXYzine." },
            { id: "storage_fridge", x: 88, y: 23, position: { x: 88, y: 23 }, mobilePosition: { x: 86, y: 15 }, label: "Cold-Chain Fridge", observation: "Cold-chain storage holds high-alert injectables and insulins—verify full names before opening." }
        ],
        npcPin: {
            id: "npc_storage_assistant", role: "Pharmacy Assistant", name: "Alex (Pharmacy Assistant)",
            challengeMode: "Look-Alike Spotter", teaser: "Help verify stockroom vials with visually similar labels before restocking.",
            x: 50, y: 32, unlockAfterLevelIndex: 3, pathInsertAfterIndex: 2
        },
        progressionQuestIds: ["prog_u1_stages_1_3", "prog_u1_mastery"]
    },
    {
        unitId: "unit_002", unitNumber: 2, zoneKey: "shelving", zoneName: "Shelving",
        zoneSubtitle: "Organized Shelves & Tall Man Dividers", accentColor: "#488bd6",
        nodePositions: [{ x: 19, y: 36 }, { x: 42, y: 34 }, { x: 81, y: 42 }, { x: 64, y: 56 }, { x: 22, y: 58 }, { x: 74, y: 76 }],
        mobileNodePositions: [{ x: 26, y: 10 }, { x: 62, y: 23 }, { x: 70, y: 44 }, { x: 46, y: 55 }, { x: 28, y: 76 }, { x: 32, y: 92 }],
        checkpointPositions: [{ x: 64, y: 34 }, { x: 42, y: 54 }, { x: 46, y: 76 }],
        mobileCheckpointPositions: [{ x: 28, y: 34 }, { x: 74, y: 66 }, { x: 62, y: 85 }],
        routeStyle: "Winding Aisle-by-Aisle Dispensary Sweep",
        roomHotspots: [
            { id: "shelving_bins", x: 21, y: 17, position: { x: 21, y: 17 }, mobilePosition: { x: 84, y: 17 }, label: "Color-Coded Bins", observation: "Color-coded bins and Tall Man dividers physically break visual look-alike habits on the shelf." },
            { id: "shelving_stool", x: 13, y: 80, position: { x: 13, y: 80 }, mobilePosition: { x: 20, y: 47 }, label: "Dispensary Step Stool", observation: "Never grab a high-shelf vial by memory—bring it to eye level and read the emphasized letters." },
            { id: "shelving_cart", x: 92, y: 82, position: { x: 92, y: 82 }, mobilePosition: { x: 85, y: 81 }, label: "Ward Handoff Cart", observation: "Sam’s ward cart carries bedside preparations—every label needs crystal-clear Tall Man contrast." }
        ],
        npcPin: {
            id: "npc_shelving_nurse", role: "Nurse", name: "Sam (Nurse)",
            challengeMode: "Tall Man Rescue", teaser: "Review Tall Man shelf labels with a nurse to keep look-alike medication bins safely separated.",
            x: 50, y: 32, unlockAfterLevelIndex: 3, pathInsertAfterIndex: 2
        },
        progressionQuestIds: ["prog_u2_stages_1_3", "prog_u2_mastery"]
    },
    {
        unitId: "unit_003", unitNumber: 3, zoneKey: "prescription_counter", zoneName: "Prescription Counter",
        zoneSubtitle: "Prescription Verification & Safe Dispensing", accentColor: "#ba8451",
        nodePositions: [{ x: 22, y: 36 }, { x: 18, y: 60 }, { x: 48, y: 76 }, { x: 54, y: 52 }, { x: 82, y: 40 }, { x: 68, y: 76 }],
        mobileNodePositions: [{ x: 26, y: 11 }, { x: 68, y: 26 }, { x: 68, y: 44 }, { x: 42, y: 55 }, { x: 36, y: 75 }, { x: 44, y: 92 }],
        checkpointPositions: [{ x: 28, y: 76 }, { x: 66, y: 34 }, { x: 82, y: 64 }],
        mobileCheckpointPositions: [{ x: 32, y: 33 }, { x: 74, y: 65 }, { x: 72, y: 84 }],
        routeStyle: "U-Shaped Dispensing Workflow",
        roomHotspots: [
            { id: "counter_window", x: 27, y: 13, position: { x: 27, y: 13 }, mobilePosition: { x: 82, y: 20 }, label: "Drop-Off Window", observation: "Every safe dispense starts at intake—read the full prescription order, never just the first letters." },
            { id: "counter_terminal", x: 69, y: 13, position: { x: 69, y: 13 }, mobilePosition: { x: 26, y: 44 }, label: "Verification Terminal", observation: "Jordan’s monitor flags LASA alerts, but an independent human double-check is irreplaceable." },
            { id: "counter_tray", x: 89, y: 87, position: { x: 89, y: 87 }, mobilePosition: { x: 43, y: 45 }, label: "Counting Tray", mobileLabel: "Label Printer / Pick-Up Counter", observation: "Before counting tablets on the tray, match the bottle’s full name, strength, and dosage to the order.", mobileObservation: "Before handing over a printed label, match the full medication name, strength, and dosage to the prescription order." }
        ],
        npcPin: {
            id: "npc_counter_pharmacist", role: "Fellow Pharmacist", name: "Jordan (Fellow Pharmacist)",
            challengeMode: "Dispensing Defense", teaser: "Join a fellow pharmacist at the verification terminal to review a potentially confusing prescription order.",
            x: 50, y: 32, unlockAfterLevelIndex: 3, pathInsertAfterIndex: 2
        },
        progressionQuestIds: ["prog_u3_mastery"]
    },
    {
        unitId: "unit_004", unitNumber: 4, zoneKey: "counseling_booth", zoneName: "Counseling Booth",
        zoneSubtitle: "Patient Consultation & Medication Read-Back", accentColor: "#9b79d5",
        nodePositions: [{ x: 24, y: 74 }, { x: 16, y: 52 }, { x: 40, y: 40 }, { x: 60, y: 40 }, { x: 82, y: 54 }, { x: 48, y: 66 }],
        mobileNodePositions: [{ x: 26, y: 11 }, { x: 68, y: 26 }, { x: 66, y: 44 }, { x: 48, y: 55 }, { x: 36, y: 75 }, { x: 42, y: 92 }],
        checkpointPositions: [{ x: 24, y: 34 }, { x: 76, y: 34 }, { x: 66, y: 68 }],
        mobileCheckpointPositions: [{ x: 28, y: 34 }, { x: 74, y: 65 }, { x: 72, y: 84 }],
        routeStyle: "Focused Consultation Arc",
        roomHotspots: [
            { id: "booth_desk", x: 50, y: 12, position: { x: 50, y: 12 }, mobilePosition: { x: 66, y: 12 }, label: "Consultation Desk", observation: "Quiet privacy lets patients ask about sound-alike drug names without feeling rushed." },
            { id: "booth_glass", x: 11, y: 24, position: { x: 11, y: 24 }, mobilePosition: { x: 17, y: 48 }, label: "Privacy Partition", observation: "Acoustic privacy keeps spoken read-backs clear—have the patient repeat the full name aloud." },
            { id: "booth_tablet", x: 90, y: 84, position: { x: 90, y: 84 }, mobilePosition: { x: 15, y: 82 }, label: "Check-In Tablet", observation: "Reviewing clinic notes beside the spoken name catches sound-alike swaps like ZyPREXA and ZyrTEC." }
        ],
        npcPin: {
            id: "npc_booth_patient", role: "Patient", name: "Taylor (Patient)",
            challengeMode: "Sound-Alike Detector", teaser: "Help a patient confirm a medication name through a careful spoken read-back in the private counseling booth.",
            x: 50, y: 32, unlockAfterLevelIndex: 3, pathInsertAfterIndex: 2
        },
        progressionQuestIds: ["prog_u4_mastery"]
    }
];

const sceneTitles = [
    ["Morning Stockroom Intake", "Rush Shipment Audit", "Stockroom Clearance Sign-Off"],
    ["Shift Handoff Labels", "Oncology Bay Dividers", "High-Alert Shelf Sign-Off"],
    ["Morning Queue Check", "Peak-Hour Tray Intercept", "Dispensing Counter Sign-Off"],
    ["First Phone Read-Back", "Clinic Refill Double-Check", "Final Consultation Sign-Off"]
];
export const PHARMACY_ZONES = zoneDefinitions.map((zone, index) => {
    const npcPins = ["a", "b", "c"].map((key, checkpoint) => ({ ...zone.npcPin,
        id: `${zone.npcPin.id}_${key}`, characterId: zone.npcPin.id, checkpointKey: key,
        checkpointLabel: checkpoint === 2 ? "Pre-Mastery Sign-Off" : `Checkpoint ${key.toUpperCase()}`,
        sceneTitle: sceneTitles[index][checkpoint], ...zone.checkpointPositions[checkpoint], mobilePos: zone.mobileCheckpointPositions[checkpoint],
        unlockAfterLevelIndex: [2, 4, 5][checkpoint], pathInsertAfterIndex: [1, 3, 4][checkpoint], gatesMastery: checkpoint === 2 }));
    return { ...zone, npcPins, npcPin: npcPins[0] };
});
export function getZoneNpcPins(zone) { return zone?.npcPins || (zone?.npcPin ? [zone.npcPin] : []); }
export function getPreMasteryNpcPin(unitId) { return getZoneNpcPins(getZoneByUnitId(unitId)).find((pin) => pin.gatesMastery) || null; }

export function getZoneByUnitId(unitId) {
    return PHARMACY_ZONES.find((zone) => zone.unitId === unitId) || null;
}

export function getZoneHotspots(zone) { return Array.isArray(zone?.roomHotspots) ? zone.roomHotspots : []; }
