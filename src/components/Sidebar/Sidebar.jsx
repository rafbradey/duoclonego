import AppIcon from "../icons/AppIcon.jsx";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import UserAvatar from "../UserAvatar/UserAvatar.jsx";
import { useState, useEffect, useRef } from "react";
import "./Sidebar.css";
import { Link, useLocation, useNavigate } from "react-router";
import SidebarNav from "../SidebarNav/SidebarNav.jsx";
import Mascot from "../Mascot/Mascot.jsx";
import { getCurrentUser, isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import { useAuth } from "../../context/AuthContext.jsx";

function Sidebar({ onNavigate, isMobileDrawer = false }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user: authUser } = useAuth();
    const authUserId = authUser?.id;
    const [profileSnapshot, setProfileSnapshot] = useState(null);
    const liveUser = profileSnapshot && profileSnapshot.ownerId === authUserId ? profileSnapshot.user : authUser;
    const shopLocked = Boolean(liveUser && !isShopUnlocked(liveUser));
    const [lockHint, setLockHint] = useState("");
    const lockHintTimerRef = useRef(null);
    const practiceDueCount = usePracticeDueCount(liveUser);
    useEffect(() => () => { if (lockHintTimerRef.current) clearTimeout(lockHintTimerRef.current); }, []);
    const showShopLockHint = () => {
        if (lockHintTimerRef.current) clearTimeout(lockHintTimerRef.current);
        setLockHint(SHOP_LOCK_TOOLTIP);
        lockHintTimerRef.current = setTimeout(() => setLockHint(""), 3200);
    };
    useEffect(() => {
        let mounted = true;
        let receivedUpdate = false;
        const update = (event) => {
            receivedUpdate = true;
            if (mounted) setProfileSnapshot({ ownerId: authUserId, user: event.detail?.user || null });
        };
        window.addEventListener("duoclongo:user-updated", update);
        getCurrentUser().then((profile) => {
            if (mounted && !receivedUpdate) setProfileSnapshot({ ownerId: authUserId, user: profile || null });
        }).catch((error) => console.error("Could not refresh profile:", error));
        return () => { mounted = false; window.removeEventListener("duoclongo:user-updated", update); };
    }, [authUserId]);

    const openMapTool = (tool) => {
        playNavTapSound();
        onNavigate?.();
        if (location.pathname === "/learn") {
            window.dispatchEvent(new CustomEvent("duoclongo:map-tool", { detail: { tool } }));
        } else {
            navigate("/learn", { state: { openMapTool: tool } });
        }
    };

    const handleAccountClick = () => {
        playNavTapSound();
        navigate("/profile");
        onNavigate?.();
    };
    const rawSidebarName = String(liveUser?.display_name || "").trim();
    const sidebarDisplayName = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(rawSidebarName)
        ? "Learner"
        : (rawSidebarName || "Learner");

    return (
        <aside className="sidebar" aria-label="Main Navigation">
            {/* 1. Logo Header (Fixed) - only render if not in mobile drawer */}
            {!isMobileDrawer && (
                <div className="sidebar-header">
                    <Link to="/learn" className="sidebar-logo-link" onClick={() => { playNavTapSound(); onNavigate?.(); }}>
                        <Mascot mascotType="fill" size={44} flipped={false} animationType="none" />
                        <span className="sidebar-logo-text">LASA-Quest</span>
                    </Link>
                </div>
            )}

            {/* 2. Main Navigation Links (Fixed) */}
            <nav className="sidebar-main-nav">
                <ul className="sidebar-links-list">
                    <SidebarNav iconName="learn" iconSize={22} link="/learn" text="LEARN" onClick={onNavigate} />
                    <SidebarNav
                        iconName="practice"
                        iconSize={22}
                        link="/practice"
                        text="PRACTICE"
                        badgeCount={practiceDueCount}
                        badgeLabel={practiceDueCount > 0 ? `${practiceDueCount} due for review` : undefined}
                        onClick={onNavigate}
                    />
                    <SidebarNav iconName="quests" iconSize={22} link="/quests" text="QUESTS" onClick={onNavigate} />
                    <SidebarNav iconName="inventory" iconSize={22} link="/inventory" text="INVENTORY" onClick={onNavigate} />
                    <SidebarNav
                        iconName="shop"
                        iconSize={22}
                        link="/shop"
                        text="SHOP"
                        dataOnboardingTarget="shop-nav-link"
                        locked={shopLocked}
                        lockTooltip={SHOP_LOCK_TOOLTIP}
                        onLockedClick={showShopLockHint}
                        onClick={onNavigate}
                    />
                    <SidebarNav iconName="profile" iconSize={22} link="/profile" text="PROFILE" onClick={onNavigate} />
                    {liveUser?.role === "admin" && <SidebarNav iconName="overview" iconSize={22} link="/admin" text="ADMIN" onClick={onNavigate} />}
                </ul>
                {shopLocked && lockHint && (
                    <p className="sidebar-lock-hint" role="status">{lockHint}</p>
                )}
            </nav>

            {/* 3. Map & Study Quick-Access Tools (Replaces archived ZONE ROUTE stage list) */}
            {!isMobileDrawer && (
                <section className="sidebar-map-tools" aria-label="Map tools">
                    <span className="sidebar-map-tools-heading">MAP TOOLS</span>
                    <div className="sidebar-map-tools-list">
                        <button
                            type="button"
                            className="sidebar-map-tool-btn is-briefing"
                            data-onboarding-target="briefing-tool"
                            aria-label="Zone Briefing"
                            onClick={() => openMapTool("briefing")}
                        >
                            <AppIcon name="briefing" size={18} />
                            <span>Briefing</span>
                        </button>
                        <button
                            type="button"
                            className="sidebar-map-tool-btn"
                            data-onboarding-target="zone-info-tool"
                            aria-label="Zone Info"
                            onClick={() => openMapTool("overview")}
                        >
                            <AppIcon name="overview" size={18} />
                            <span>Zone Info</span>
                        </button>
                        <button
                            type="button"
                            className="sidebar-map-tool-btn"
                            data-onboarding-target="field-guide-tool"
                            aria-label="Field Guide"
                            onClick={() => openMapTool("guidebook")}
                        >
                            <AppIcon name="guidebook" size={18} />
                            <span>Field Guide</span>
                        </button>
                    </div>
                </section>
            )}

            {/* 4. Bottom User Account Card (Fixed to bottom, never covered) */}
            <div className="sidebar-account-footer">
                <button
                    type="button"
                    className="sidebar-account-btn"
                    onClick={handleAccountClick}
                    title="View Profile & Account"
                >
                    <div className="sidebar-account-avatar-wrap">
                        <UserAvatar avatarId={liveUser?.equipped_avatar} borderId={liveUser?.equipped_border} displayName={sidebarDisplayName} size={28} />
                    </div>
                    <div className="sidebar-account-info">
                        <span className="sidebar-account-name">{sidebarDisplayName}</span>
                        <span className="sidebar-account-status">
                            <span className="status-cloud"><AppIcon name="profile" size={11} /> Profile &amp; Stats</span>
                        </span>
                    </div>
                </button>
            </div>
        </aside>
    );
}

export default Sidebar;