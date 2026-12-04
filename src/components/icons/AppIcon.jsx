import { useId } from "react";
import { PHARMACY_ICONS, hasAppIcon } from "./pharmacyIconPaths.jsx";
import "./AppIcon.css";

/**
 * Full-color illustrated pharmacy vector icon component.
 * Renders crisp multi-tone 24x24 SVGs with per-instance unique gradient IDs
 * so icons stay razor-sharp from 16px to 48px without ID collisions.
 */
function AppIcon({
    name,
    size = 20,
    className = "",
    title = "",
    filled = false,
    tone = "inherit",
    tier,
    "aria-label": ariaLabel,
    "aria-hidden": ariaHidden,
    ...rest
}) {
    const rawId = useId();
    const uid = `ai-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const resolvedName = hasAppIcon(name) ? name : "xp";
    const resolvedTone = tier || tone;
    const renderLayers = PHARMACY_ICONS[resolvedName];
    const isDecorative = ariaHidden !== undefined ? ariaHidden : !(ariaLabel || title);
    const classes = [
        "app-icon",
        `app-icon--${resolvedName}`,
        resolvedTone && resolvedTone !== "inherit" ? `app-icon--${resolvedTone}` : "",
        className
    ].filter(Boolean).join(" ");

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={classes}
            data-app-icon={resolvedName}
            data-star-tier={resolvedName === "star" && filled ? (resolvedTone === "platinum" ? "platinum" : "gold") : undefined}
            role={isDecorative ? undefined : "img"}
            aria-label={isDecorative ? undefined : (ariaLabel || title)}
            aria-hidden={isDecorative ? "true" : undefined}
            focusable="false"
            {...rest}
        >
            {title ? <title>{title}</title> : null}
            {renderLayers({ filled, tone: resolvedTone, uid })}
        </svg>
    );
}

export default AppIcon;
