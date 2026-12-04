const KEY = "lasa_quest_admin_preview_zones_v1";
let memory = false;
function readPreviewFlag() {
    try { return typeof window === "undefined" ? memory : window.sessionStorage.getItem(KEY) === "true"; }
    catch { return false; }
}
export const isAdminZonePreviewEnabled = user => Boolean(user?.role === "admin" && user.is_active !== false && readPreviewFlag());
export function setAdminZonePreviewEnabled(enabled) {
    memory = Boolean(enabled);
    try { if (typeof window !== "undefined") window.sessionStorage.setItem(KEY, String(memory)); }
    catch { memory = false; }
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("duoclongo:admin-preview-updated"));
}
