import { useEffect, useRef, useState } from "react";
import { Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import AppIcon from "../icons/AppIcon.jsx";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import { NavLink, useLocation } from "react-router";
import "./MobileNav.css";

/**
 * Minimal 5-tab mobile bottom navigation bar (strict 5-item cap for both Learners & Admins).
 * Profile, Inventory, and Admin Workshop are housed cleanly inside Settings.
 */
function MobileNav() {
    const { user } = useAuth();
    const location = useLocation();
    const [snapshot, setSnapshot] = useState(null);
    const liveUser = snapshot && snapshot.owner !== undefined && snapshot.owner === user?.id ? snapshot.user : user;
    const shopLocked = Boolean(liveUser && !isShopUnlocked(liveUser));
    const [lockToastVisible, setLockToastVisible] = useState(false);
    const toastTimerRef = useRef(null);
    const practiceDueCount = usePracticeDueCount(liveUser);
    const practiceBadgeText = practiceDueCount > 99 ? "99+" : String(practiceDueCount);

    useEffect(() => {
        const update = (e) => setSnapshot({ owner: user?.id, user: e.detail?.user });
        window.addEventListener("duoclongo:user-updated", update);
        return () => window.removeEventListener("duoclongo:user-updated", update);
    }, [user?.id]);

    useEffect(() => () => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    }, []);

    const showShopLockToast = () => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setLockToastVisible(true);
        toastTimerRef.current = setTimeout(() => setLockToastVisible(false), 3200);
    };

    const isSettingsClusterActive =
        location.pathname === "/settings" ||
        location.pathname === "/profile" ||
        location.pathname.startsWith("/inventory") ||
        location.pathname === "/admin" ||
        location.pathname.startsWith("/admin/");

    return (
        <>
            {shopLocked && lockToastVisible && (
                <div className="mobile-nav-lock-toast" role="status">
                    <AppIcon name="lock" size={14} />
                    <span>{SHOP_LOCK_TOOLTIP}</span>
                </div>
            )}
            <nav
                onClick={(event) => {
                    if (event.target.closest("a")) playNavTapSound();
                }}
                className="mobile-bottom-nav"
                aria-label="Mobile Navigation"
            >
                <NavLink
                    to="/learn"
                    className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`}
                    aria-label="Learn"
                >
                    <AppIcon name="learn" size={21} />
                    <span className="mobile-nav-label">Learn</span>
                </NavLink>

                <NavLink
                    to="/practice"
                    className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`}
                    aria-label={practiceDueCount > 0 ? `Practice, ${practiceDueCount} due for review` : "Practice"}
                >
                    <span className="mobile-nav-icon-wrap">
                        <AppIcon name="practice" size={21} />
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
                    className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`}
                    aria-label="Quests"
                >
                    <AppIcon name="quests" size={21} />
                    <span className="mobile-nav-label">Quests</span>
                </NavLink>

                {shopLocked ? (
                    <button
                        type="button"
                        data-onboarding-target="mobile-shop-nav-link"
                        data-nav-locked="true"
                        aria-disabled="true"
                        title={SHOP_LOCK_TOOLTIP}
                        aria-label={`Shop Locked — ${SHOP_LOCK_TOOLTIP}`}
                        className="mobile-nav-item is-locked"
                        onClick={() => {
                            playNavTapSound();
                            showShopLockToast();
                        }}
                    >
                        <span className="mobile-nav-icon-wrap">
                            <AppIcon name="shop" size={21} />
                            <span className="mobile-nav-lock-badge" aria-hidden="true">
                                <AppIcon name="lock" size={10} />
                            </span>
                        </span>
                        <span className="mobile-nav-label">Shop</span>
                    </button>
                ) : (
                    <NavLink
                        to="/shop"
                        data-onboarding-target="mobile-shop-nav-link"
                        className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`}
                        aria-label="Shop"
                    >
                        <AppIcon name="shop" size={21} />
                        <span className="mobile-nav-label">Shop</span>
                    </NavLink>
                )}

                <NavLink
                    to="/settings"
                    data-testid="mobile-nav-settings"
                    className={() => `mobile-nav-item ${isSettingsClusterActive ? "active" : ""}`}
                    aria-label="Settings"
                >
                    <Settings size={21} strokeWidth={2.2} aria-hidden="true" />
                    <span className="mobile-nav-label">Settings</span>
                </NavLink>
            </nav>
        </>
    );
}

export default MobileNav;
