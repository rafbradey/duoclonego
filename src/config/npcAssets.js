/**
 * Centralized Contextual NPC Portrait Registry.
 *
 * Automatically resolves transparent bust PNGs placed in `src/assets/npcs/`
 * (see `docs/thesis-plan/ASSET_MANIFEST.md`) and returns `null` when absent so
 * map pins and `<NpcEncounterModal />` fall back cleanly to `<UserRound />`.
 */
const npcModules = import.meta.glob("../assets/npcs/*.{png,webp}", {
    eager: true,
    import: "default"
});

const NPC_BASE_NAMES = {
    npc_storage_assistant: "npc-pharmacy-assistant",
    npc_shelving_nurse: "npc-nurse",
    npc_counter_pharmacist: "npc-fellow-pharmacist",
    npc_booth_patient: "npc-patient"
};

function resolveNpcFile(baseName) {
    for (const ext of ["png", "webp"]) {
        const hit = npcModules[`../assets/npcs/${baseName}.${ext}`];
        if (hit) return hit;
    }
    return null;
}

export const NPC_PORTRAITS = {
    npc_storage_assistant: resolveNpcFile(NPC_BASE_NAMES.npc_storage_assistant),
    npc_shelving_nurse: resolveNpcFile(NPC_BASE_NAMES.npc_shelving_nurse),
    npc_counter_pharmacist: resolveNpcFile(NPC_BASE_NAMES.npc_counter_pharmacist),
    npc_booth_patient: resolveNpcFile(NPC_BASE_NAMES.npc_booth_patient)
};

export function getNpcPortraitAsset(npcId) {
    const characterId = typeof npcId === "string" ? npcId.replace(/_[abc]$/, "") : "";
    return Object.hasOwn(NPC_PORTRAITS, characterId) ? NPC_PORTRAITS[characterId] : null;
}
