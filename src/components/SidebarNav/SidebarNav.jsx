import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./SidebarNav.css"
import {NavLink} from "react-router";

function SidebarNav({ icon: Icon, iconName, iconSize = 24, link, text, onClick }) {
    return (
        <div className="bar-link-item">
            <NavLink
                to={link}
                onClick={(event) => { playNavTapSound(); onClick?.(event); }}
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
            </NavLink>
        </div>
    );
}

export default SidebarNav;