import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import AppIcon from "../icons/AppIcon.jsx";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { NavLink } from "react-router";
import "./MobileNav.css";


function MobileNav() {
    const { user } = useAuth();
    const [snapshot, setSnapshot] = useState(null);
    const liveUser = snapshot && snapshot.owner !== undefined && snapshot.owner === user?.id ? snapshot.user : user;
    const practiceDueCount = usePracticeDueCount(liveUser);
    const practiceBadgeText = practiceDueCount > 99 ? "99+" : String(practiceDueCount);
    useEffect(() => { const update = e => setSnapshot({ owner: user?.id, user: e.detail?.user }); window.addEventListener("duoclongo:user-updated", update); return () => window.removeEventListener("duoclongo:user-updated", update); }, [user?.id]);
    return (
        <nav onClick={(event) => { if (event.target.closest("a")) playNavTapSound(); }} className={`mobile-bottom-nav${liveUser?.role === "admin" ? " has-admin" : ""}`} aria-label="Mobile Navigation">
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
                aria-label={practiceDueCount > 0 ? `Practice, ${practiceDueCount} due for review` : "Practice"}
            >
                <span className="mobile-nav-icon-wrap">
                    <AppIcon name="practice" size={22} />
                    {practiceDueCount > 0 && (
                        <span className="mobile-nav-due-badge" data-practice-due-badge>
                            {practiceBadgeText}
                        </span>
                    )}
                </span>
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
                data-onboarding-target="mobile-shop-nav-link"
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
            {liveUser?.role === "admin" && <NavLink to="/admin" className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`} aria-label="Admin"><AppIcon name="overview" size={22} /><span className="mobile-nav-label">Admin</span></NavLink>}
        </nav>
    );
}

export default MobileNav;
