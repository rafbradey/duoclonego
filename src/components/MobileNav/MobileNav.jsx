import AppIcon from "../icons/AppIcon.jsx";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { NavLink } from "react-router";
import "./MobileNav.css";


function MobileNav() {
    return (
        <nav onClick={(event) => { if (event.target.closest("a")) playNavTapSound(); }} className="mobile-bottom-nav" aria-label="Mobile Navigation">
            <NavLink
                to="/learn"
                className={({ isActive }) =>
                    `mobile-nav-item ${isActive ? "active" : ""}`
                }
                aria-label="Learn"
            >
                <AppIcon name="learn" size={22} />
                <span className="mobile-nav-label">Learn</span>
            </NavLink>

            <NavLink
                to="/practice"
                className={({ isActive }) =>
                    `mobile-nav-item ${isActive ? "active" : ""}`
                }
                aria-label="Practice"
            >
                <AppIcon name="practice" size={22} />
                <span className="mobile-nav-label">Practice</span>
            </NavLink>

            <NavLink
                to="/quests"
                className={({ isActive }) =>
                    `mobile-nav-item ${isActive ? "active" : ""}`
                }
                aria-label="Quests"
            >
                <AppIcon name="quests" size={22} />
                <span className="mobile-nav-label">Quests</span>
            </NavLink>


            <NavLink
                to="/shop"
                className={({ isActive }) =>
                    `mobile-nav-item ${isActive ? "active" : ""}`
                }
                aria-label="Shop"
            >
                <AppIcon name="shop" size={22} />
                <span className="mobile-nav-label">Shop</span>
            </NavLink>

            <NavLink
                to="/profile"
                className={({ isActive }) =>
                    `mobile-nav-item ${isActive ? "active" : ""}`
                }
                aria-label="Profile"
            >
                <AppIcon name="profile" size={22} />
                <span className="mobile-nav-label">Profile</span>
            </NavLink>
        </nav>
    );
}

export default MobileNav;
