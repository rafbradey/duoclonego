import "./ClinicalPropCard.css";

const variants = new Set(["rx_pad", "inventory_clipboard", "shelf_bin_label", "counseling_sheet"]);
function StationeryAccent({ variant }) {
    if (variant === "inventory_clipboard") return <svg className="clinical-prop-clip" viewBox="0 0 96 32" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path d="M8 10H31V5Q31 2 36 2H60Q65 2 65 5V10H88Q94 10 94 16V29H2V16Q2 10 8 10Z" fill="#cbd5d9" stroke="#53616a" strokeWidth="3" /><path d="M35 8H61M10 17H86" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" /><circle cx="12" cy="24" r="2" fill="#53616a" /><circle cx="84" cy="24" r="2" fill="#53616a" /></svg>;
    if (variant === "shelf_bin_label") return <span className="clinical-prop-grommet" aria-hidden="true" />;
    return <svg className="clinical-prop-emblem" viewBox="0 0 40 40" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><rect x="1" y="1" width="38" height="38" rx="9" fill="currentColor" />{variant === "rx_pad" ? <text x="20" y="27" textAnchor="middle" fill="var(--vn-theme-on-primary, #fff)" fontFamily="Georgia, serif" fontWeight="bold" fontSize="25">Rx</text> : <path d="M16 9H24V16H31V24H24V31H16V24H9V16H16Z" fill="var(--vn-theme-on-primary, #fff)" />}</svg>;
}
export default function ClinicalPropCard({ propKey = "rx_pad", headerTitle, badgeText, ariaLabel, compact = false, className = "", children }) {
    const normalized = String(propKey).replaceAll("-", "_");
    const variant = variants.has(normalized) ? normalized : "inventory_clipboard";
    const captions = { rx_pad: "Prescription Order", inventory_clipboard: "Stockroom Intake", shelf_bin_label: "Medication Handoff", counseling_sheet: "Patient Counseling" };
    return <section className={`clinical-prop-card clinical-prop-${variant}${compact ? " is-compact" : ""} ${className}`} aria-label={ariaLabel || headerTitle || "Clinical document"}>
        {variant === "inventory_clipboard" && <StationeryAccent variant={variant} />}
        <div className="clinical-prop-content">
            <header className="clinical-prop-heading">
                {variant !== "inventory_clipboard" && <StationeryAccent variant={variant} />}
                <div className="clinical-prop-titles"><span className="clinical-prop-caption">{captions[variant]}</span>{headerTitle && <h3>{headerTitle}</h3>}</div>
                {badgeText && <span className="clinical-prop-stamp">{badgeText}</span>}
            </header>
            {children}
            {variant === "rx_pad" && <div className="clinical-prop-signature" aria-hidden="true"><span>Verification</span><span /></div>}
        </div>
    </section>;
}
