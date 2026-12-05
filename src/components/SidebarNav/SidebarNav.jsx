import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./SidebarNav.css"
import {NavLink} from "react-router";

function SidebarNav({ icon: Icon, iconName, iconSize = 24, link, text, badgeCount = 0, badgeLabel, dataOnboardingTarget, onClick }) {
    const badgeText = badgeCount > 99 ? "99+" : String(badgeCount);
    return (
        <div className="bar-link-item">
            <NavLink
                to={link}
                data-onboarding-target={dataOnboardingTarget || undefined}
                onClick={(event) => { playNavTapSound(); onClick?.(event); }}
                aria-label={badgeCount > 0 && badgeLabel ? `${text}, ${badgeLabel}` : undefined}
                className={({ isActive }) =>
                    isActive
                        ? "bar-link body-text-dark-md active"
                        : "bar-link body-text-dark-md"
                }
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