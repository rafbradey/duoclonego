/**
 * Pure drug-category resolver for Dual-Coding representational cues
 * (Mayer's Multimedia & Signaling Principles).
 * Maps every drug's class/indication to one of 8 high-contrast, plain-English categories.
 */
export function resolveDrugCategoryCue(classOrIndication = "", drugName = "") {
    const text = `${classOrIndication} ${drugName}`.toLowerCase();

    if (/ophthalmic|optic|glaucoma|otic|eye|ear/.test(text)) {
        return { id: "ophthalmic_otic", label: "Eye / Ear Care" };
    }
    if (/antineoplastic|cytotoxic|taxane|anthracycline|vinca|platinum|immunosuppress|dmard|antimetabolite|thalidomide|calcineurin|thiopurine/.test(text)) {
        return { id: "oncology_immune", label: "Oncology / Immune" };
    }
    if (/opioid|fentanyl|sufentanil|morphine|iv formulation|depot|sympathomimetic|epinephrine|ephedrine|crash/.test(text)) {
        return { id: "high_alert_iv", label: "High-Alert / IV" };
    }
    if (/antihypertensive|vasodilator|inotrope|vasopressor|calcium channel|ccb|beta-1|fibrinolyt|tpa|diuretic|blood pressure/.test(text)) {
        return { id: "cardiovascular", label: "Heart / BP" };
    }
    if (/antibacterial|antibiotic|cephalosporin|cephamycin|antifungal|antiprotozoal|antimalarial|antimycobacterial|sulfonamide|nitroimidazole|lipopeptide|allylamine/.test(text)) {
        return { id: "anti_infective", label: "Infection Care" };
    }
    if (/corticosteroid|glucocorticoid|insulin|sulfonylurea|biguanide|antidiabetic|antihyperglycemic|estrogen|ovulatory|hormone|steroid/.test(text)) {
        return { id: "hormone_steroid", label: "Hormone / Sugar" };
    }
    if (/antidepressant|anxiolytic|sedative|benzodiazepine|antipsychotic|antihistamine|antiepileptic|anticonvulsant|migraine|parkinson|dopamine d2|mood|ssri|snri|tricyclic/.test(text)) {
        return { id: "cns_allergy", label: "Brain / Allergy" };
    }
    return { id: "oral_relief", label: "Oral Medicine" };
}
