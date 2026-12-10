import { ChevronDown, Settings } from "lucide-react";
import AppIcon from "../icons/AppIcon.jsx";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import UserAvatar from "../UserAvatar/UserAvatar.jsx";
import { useState, useEffect, useRef } from "react";
import "./Sidebar.css";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import SidebarNav from "../SidebarNav/SidebarNav.jsx";
import Mascot from "../Mascot/Mascot.jsx";
import { getCurrentUser, isShopUnlocked, SHOP_LOCK_TOOLTIP } from "../../services/userService.js";
import { getLevelProgress } from "../../services/levelingService.js";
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

    const isInventoryActive = location.pathname.startsWith("/inventory");
    const isSettingsClusterActive =
        location.pathname === "/settings" ||
        location.pathname === "/profile" ||
        location.pathname === "/admin" ||
        location.pathname.startsWith("/admin/");
    const [moreOpen, setMoreOpen] = useState(() => isInventoryActive);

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
        navigate("/settings#profile", { state: { openSection: "profile", focusTs: Date.now() } });
        onNavigate?.();
    };

    const rawSidebarName = String(liveUser?.display_name || "").trim();
    const sidebarDisplayName = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(rawSidebarName)
        ? "Learner"
        : (rawSidebarName || "Learner");
    const leveling = getLevelProgress(liveUser?.xp || 0);

    return (
        <aside className="sidebar" aria-label="Main Navigation">
            {/* 1. Logo Header */}
            {!isMobileDrawer && (
                <div className="sidebar-header">
                    <Link to="/learn" className="sidebar-logo-link" onClick={() => { playNavTapSound(); onNavigate?.(); }}>
                        <Mascot
                            mascotType="default"
                            costumeId={liveUser?.equipped_pilly_costume ?? null}
                            size={42}
                            flipped={false}
                            animationType="none"
                        />
                        <span className="sidebar-logo-text">LASA-Quest</span>
                    </Link>
                </div>
            )}

            {/* 2. Minimal 5-Item Core Navigation (1-to-1 parity with Mobile Bottom Nav) */}
            <nav className="sidebar-main-nav">
                <ul className="sidebar-links-list">
                    <SidebarNav iconName="learn" iconSize={21} link="/learn" text="LEARN" onClick={onNavigate} />
                    <SidebarNav
                        iconName="practice"
                        iconSize={21}
                        link="/practice"
                        text="PRACTICE"
                        badgeCount={practiceDueCount}
                        badgeLabel={practiceDueCount > 0 ? `${practiceDueCount} due for review` : undefined}
                        onClick={onNavigate}
                    />
                    <SidebarNav iconName="quests" iconSize={21} link="/quests" text="QUESTS" onClick={onNavigate} />
                    <SidebarNav
                        iconName="shop"
                        iconSize={21}
                        link="/shop"
                        text="SHOP"
                        dataOnboardingTarget="shop-nav-link"
                        locked={shopLocked}
                        lockTooltip={SHOP_LOCK_TOOLTIP}
                        onLockedClick={showShopLockHint}
                        onClick={onNavigate}
                    />
                    <SidebarNav
                        icon={Settings}
                        iconSize={21}
                        link="/settings"
                        text="SETTINGS"
                        isActiveOverride={isSettingsClusterActive}
                        onClick={onNavigate}
                    />
                </ul>
                {shopLocked && lockHint && (
                    <p className="sidebar-lock-hint" role="status">{lockHint}</p>
                )}
            </nav>

            {/* 3. Collapsible Secondary Tools & Inventory Dropdown (minimal by default) */}
            {!isMobileDrawer && (
                <section className="sidebar-secondary-section" aria-label="More navigation and map tools">
                    <details
                        className="sidebar-more-dropdown"
                        data-testid="sidebar-more-dropdown"
                        open={moreOpen || isInventoryActive}
                        onToggle={(event) => setMoreOpen(event.currentTarget.open)}
                    >
                        <summary className="sidebar-more-summary">
                            <span className="sidebar-more-label">More &amp; Map Tools</span>
                            <ChevronDown size={15} className="sidebar-more-chevron" aria-hidden="true" />
                        </summary>
                        <div className="sidebar-more-content">
                            <NavLink
                                to="/inventory"
                                onClick={() => { playNavTapSound(); onNavigate?.(); }}
                                className={({ isActive }) => `sidebar-more-item${isActive ? " is-active" : ""}`}
                            >
                                <AppIcon name="inventory" size={17} />
                                <span>Inventory</span>
                            </NavLink>
                            <button
                                type="button"
                                className="sidebar-more-item is-briefing"
                                data-onboarding-target="briefing-tool"
                                aria-label="Zone Briefing"
                                onClick={() => openMapTool("briefing")}
                            >
                                <AppIcon name="briefing" size={17} />
                                <span>Briefing</span>
                            </button>
                            <button
                                type="button"
                                className="sidebar-more-item"
                                data-onboarding-target="zone-info-tool"
                                aria-label="Zone Info"
                                onClick={() => openMapTool("overview")}
                            >
                                <AppIcon name="overview" size={17} />
                                <span>Zone Info</span>
                            </button>
                            <button
                                type="button"
                                className="sidebar-more-item"
                                data-onboarding-target="field-guide-tool"
                                aria-label="Field Guide"
                                onClick={() => openMapTool("guidebook")}
                            >
                                <AppIcon name="guidebook" size={17} />
                                <span>Field Guide</span>
                            </button>
                        </div>
                    </details>
                </section>
            )}

            {/* 4. Minimal Bottom Identity Chip */}
            <div className="sidebar-account-footer">
                <button
                    type="button"
                    className="sidebar-account-btn"
                    onClick={handleAccountClick}
                    aria-label="Open Profile section in Settings"
                    title="Open Profile section in Settings"
                >
                    <div className="sidebar-account-avatar-wrap">
                        <UserAvatar avatarId={liveUser?.equipped_avatar} borderId={liveUser?.equipped_border} displayName={sidebarDisplayName} size={28} />
                    </div>
                    <div className="sidebar-account-info">
                        <span className="sidebar-account-name">{sidebarDisplayName}</span>
                        <span className="sidebar-account-status">
                            <span className="status-cloud">
                                {liveUser?.role === "admin" ? "Admin · Settings" : `Lv. ${leveling.level} · Profile`}
                            </span>
                        </span>
                    </div>
                </button>
            </div>
        </aside>
    );
}

export default Sidebar;
