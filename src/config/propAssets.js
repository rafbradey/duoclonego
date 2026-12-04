/** Local eager asset resolution works in both browser and Vite SSR builds. */
const propModules = import.meta.glob("../assets/props/*.png", { eager: true, import: "default" });
const keys = ["rx_pad", "inventory_clipboard", "shelf_bin_label", "counseling_sheet", "memory_vial", "quarantine_tray", "shop_pedestal"];
export const CLINICAL_PROPS = Object.fromEntries(keys.map((key) => [key, propModules[`../assets/props/prop-${key.replaceAll("_", "-")}.png`] || null]));
export function getClinicalPropAsset(propKey) {
    return Object.hasOwn(CLINICAL_PROPS, propKey) ? CLINICAL_PROPS[propKey] : null;
}
const questionProps = { dispensing_defense: "rx_pad", multiple_choice: "inventory_clipboard", tall_man: "shelf_bin_label", sound_alike: "counseling_sheet" };
export function getPropKeyForQuestionType(questionType) {
    return Object.hasOwn(questionProps, questionType) ? questionProps[questionType] : "inventory_clipboard";
}
