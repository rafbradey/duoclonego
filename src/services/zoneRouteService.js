import { allUnits } from "../data/levels/index.js";
import { getZoneByUnitId, getZoneNpcPins } from "../data/pharmacyZones.js";

const serverSnapshot = Object.freeze({ unitId: allUnits[0]?.id ?? null, ownerId: null });
let snapshot = serverSnapshot;
const listeners = new Set();

export function resolveZoneRouteUnit({ units = allUnits, hash = "", preferredUnitId, activeLevelId } = {}) {
    const normalized = String(hash).replace(/^#/, "").replace(/^lesson_/, "level_");
    const npcId = String(hash).startsWith("#npc_") ? String(hash).slice(5) : null;
    let unitIdx = units.findIndex((unit) => npcId
        ? getZoneNpcPins(getZoneByUnitId(unit.id)).some((pin) => pin.id === npcId)
        : unit.levels.some((level) => level.id === normalized));
    if (unitIdx < 0) unitIdx = units.findIndex((unit) => unit.id === preferredUnitId);
    if (unitIdx < 0) unitIdx = units.findIndex((unit) => unit.levels.some((level) => level.id === String(activeLevelId).replace(/^lesson_/, "level_")));
    if (unitIdx < 0) unitIdx = units.length ? 0 : -1;
    return unitIdx < 0 ? null : { unit: units[unitIdx], unitIdx, zone: getZoneByUnitId(units[unitIdx].id) };
}
export const getActiveZoneSnapshot = () => snapshot;
export const getServerZoneSnapshot = () => serverSnapshot;
export function subscribeActiveZone(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function publishActiveZone({ unitId, ownerId = null } = {}) {
    if (typeof window === "undefined" || !allUnits.some((unit) => unit.id === unitId)) return;
    if (snapshot.unitId === unitId && snapshot.ownerId === ownerId) return;
    snapshot = Object.freeze({ unitId, ownerId });
    listeners.forEach((listener) => listener());
    window.dispatchEvent(new CustomEvent("duoclongo:active-zone", { detail: snapshot }));
}
export function resetActiveZone(ownerId = null) { publishActiveZone({ unitId: serverSnapshot.unitId, ownerId }); }
