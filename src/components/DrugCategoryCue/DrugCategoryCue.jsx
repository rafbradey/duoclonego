import { resolveDrugCategoryCue } from "../../utils/drugCategoryCue.js";
import "./DrugCategoryCue.css";

function CategorySvg({ id }) {
    switch (id) {
        case "cardiovascular":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 14c1.5-1.5 3-3.3 3-5.6A5.4 5.4 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.4 5.4 0 0 0 2 8.4c0 2.3 1.5 4.1 3 5.6l7 7Z" />
                    <path d="M7 11h2.2l1.3-2.5 2.3 4.5 1.3-2H17" />
                </svg>
            );
        case "cns_allergy":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 4.5a3.5 3.5 0 0 0-6.2 2.2A3.5 3.5 0 0 0 4 10a3.5 3.5 0 0 0 1.6 3A3.5 3.5 0 0 0 9 18.5h3V4.5Z" />
                    <path d="M12 4.5a3.5 3.5 0 0 1 6.2 2.2A3.5 3.5 0 0 1 20 10a3.5 3.5 0 0 1-1.6 3A3.5 3.5 0 0 1 15 18.5h-3V4.5Z" />
                </svg>
            );
        case "anti_infective":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2.5 5 5.5v6c0 4.6 3 8.4 7 10 4-1.6 7-5.4 7-10v-6l-7-3Z" />
                    <path d="M9.5 12h5M12 9.5v5" />
                </svg>
            );
        case "hormone_steroid":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3.2C8.7 7.4 6 10.6 6 14a6 6 0 0 0 12 0c0-3.4-2.7-6.6-6-10.8Z" />
                    <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
                </svg>
            );
        case "high_alert_iv":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m18 2 4 4" />
                    <path d="m17 7 3-3" />
                    <path d="M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5" />
                    <path d="m9 11 4 4" />
                    <path d="m5 19-3 3" />
                </svg>
            );
        case "oncology_immune":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2" />
                </svg>
            );
        case "ophthalmic_otic":
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
                    <circle cx="12" cy="12" r="2.7" />
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                    <path d="m8.5 8.5 7 7" />
                </svg>
            );
    }
}

/**
 * Minimalist Representational Context Icon badge (Dual-Coding anchor).
 * Pairs a clean domain icon with a concise everyday category label beside each drug.
 */
export default function DrugCategoryCue({ classOrIndication = "", drugName = "", compact = false }) {
    const cue = resolveDrugCategoryCue(classOrIndication, drugName);
    return (
        <span
            className={`drug-category-cue cue-${cue.id}${compact ? " is-compact" : ""}`}
            data-category-cue={cue.id}
        >
            <span className="drug-category-cue-icon" aria-hidden="true">
                <CategorySvg id={cue.id} />
            </span>
            <span className="drug-category-cue-label">{cue.label}</span>
        </span>
    );
}
