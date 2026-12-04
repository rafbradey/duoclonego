import { useSyncExternalStore } from "react";
import { getActiveZoneSnapshot, getServerZoneSnapshot, subscribeActiveZone, resolveZoneRouteUnit } from "../services/zoneRouteService.js";

export default function useActiveZoneRoute({ hash = "", activeLevelId = "", ownerId } = {}) {
    const snapshot = useSyncExternalStore(subscribeActiveZone, getActiveZoneSnapshot, getServerZoneSnapshot);
    // A new account must not briefly render the previous account's route.
    const preferredUnitId = ownerId != null && snapshot.ownerId !== ownerId ? undefined : snapshot.unitId;
    return resolveZoneRouteUnit({ hash, preferredUnitId, activeLevelId });
}
