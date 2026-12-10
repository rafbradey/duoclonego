import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./SidebarNav.css";
import { NavLink } from "react-router";

function SidebarNav({
    icon: Icon,
    iconName,
    iconSize = 24,
    link,
    text,
    isActiveOverride = null,
    badgeCount = 0,
    badgeLabel,
    dataOnboardingTarget,
    locked = false,
    lockTooltip = "",
    onLockedClick,
    onClick
}) {
    const badgeText = badgeCount > 99 ? "99+" : String(badgeCount);

    if (locked) {
        return (
            <div className="bar-link-item">
                <button
                    type="button"
                    data-onboarding-target={dataOnboardingTarget || undefined}
                    data-nav-locked="true"
                    aria-disabled="true"
                    title={lockTooltip}
                    aria-label={lockTooltip ? `${text} (Locked) — ${lockTooltip}` : `${text} (Locked)`}
                    className="bar-link body-text-dark-md is-locked"
                    onClick={(event) => {
                        playNavTapSound();
                        onLockedClick?.(lockTooltip, event);
                    }}
                >
                    {iconName ? <AppIcon name={iconName} size={iconSize} className="bar-link-icon is-locked" /> : Icon && (
                        <Icon
                            size={iconSize}
                            className="bar-link-icon is-locked"
                        />
                    )}
                    <span className="bar-link-text">{text}</span>
                    <span className="sidebar-nav-lock-badge" aria-hidden="true">
                        <AppIcon name="lock" size={13} />
                    </span>
                </button>
            </div>
        );
    }

    return (
        <div className="bar-link-item">
            <NavLink
                to={link}
                data-onboarding-target={dataOnboardingTarget || undefined}
                onClick={(event) => { playNavTapSound(); onClick?.(event); }}
                aria-label={badgeCount > 0 && badgeLabel ? `${text}, ${badgeLabel}` : undefined}
                className={({ isActive }) => {
                    const active = isActiveOverride !== null ? Boolean(isActiveOverride) : isActive;
                    return active
                        ? "bar-link body-text-dark-md active"
                        : "bar-link body-text-dark-md";
                }}
            >
                {iconName ? <AppIcon name={iconName} size={iconSize} className="bar-link-icon" /> : Icon && (
                    <Icon
                        size={iconSize}
                        className="bar-link-icon"
                    />
                )}

                <span className="bar-link-text">
                    {text}
                </span>

                {badgeCount > 0 && (
                    <span className="sidebar-nav-due-badge" data-practice-due-badge>
                        {badgeText}
                    </span>
                )}
            </NavLink>
        </div>
    );
}

export default SidebarNav;