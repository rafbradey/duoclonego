import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useState, useEffect, useMemo } from "react";
import { Outlet, Link, useLocation } from "react-router";
import { Menu, X, Flame, Heart, Gem, Trophy, CheckCircle2, ArrowRight } from "lucide-react";
import RightInfoBar from "../RightInfoBar/RightInfoBar.jsx";
import Sidebar from "../Sidebar/Sidebar.jsx";
import MobileNav from "../MobileNav/MobileNav.jsx";
import Mascot from "../Mascot/Mascot.jsx";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests, getHudActiveQuests } from "../../services/questService.js";
import "./AppLayout.css";

function AppLayout() {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isMobileQuestsOpen, setIsMobileQuestsOpen] = useState(false);
    const [claimingKey, setClaimingKey] = useState(null);
    const [questNotice, setQuestNotice] = useState("");
    const [user, setUser] = useState(null);
    const today = useLocalToday();
    const location = useLocation();

    const [prevPath, setPrevPath] = useState(location.pathname);
    if (prevPath !== location.pathname) {
        setPrevPath(location.pathname);
        if (isDrawerOpen) {
            setIsDrawerOpen(false);
        }
        if (isMobileQuestsOpen) {
            setIsMobileQuestsOpen(false);
        }
    }

    useEffect(() => {
        const closeOverlays = () => { setIsDrawerOpen(false); setIsMobileQuestsOpen(false); };
        window.addEventListener("duoclongo:onboarding-started", closeOverlays);
        return () => window.removeEventListener("duoclongo:onboarding-started", closeOverlays);
    }, []);

    useEffect(() => {
        window.dispatchEvent(new CustomEvent("duoclongo:layout-overlay", { detail: { open: isDrawerOpen || isMobileQuestsOpen } }));
    }, [isDrawerOpen, isMobileQuestsOpen]);

    // Close drawer / mobile quests popover on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                if (isDrawerOpen) setIsDrawerOpen(false);
                if (isMobileQuestsOpen) setIsMobileQuestsOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isDrawerOpen, isMobileQuestsOpen]);

    // Lock body scrolling when drawer is open
    useEffect(() => {
        if (isDrawerOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isDrawerOpen]);

    // Load and listen to user updates for mobile header stats
    useEffect(() => {
        let isMounted = true;
        async function loadUser() {
            try {
                const data = await getCurrentUser();
                if (isMounted && data) {
                    setUser(data);
                }
            } catch (err) {
                console.error("Failed to load user in AppLayout:", err);
            }
        }
        loadUser();

        const handleUserUpdated = (e) => {
            if (e.detail?.user) {
                setUser(e.detail.user);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);
        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    const mobileQuestSummary = useMemo(() => getAllQuests(user, today), [user, today]);
    const mobileActiveQuests = useMemo(() => getHudActiveQuests(user, 3, today), [user, today]);

    const handleMobileQuestClaim = async (quest) => {
        if (claimingKey || !quest?.canClaim) return;
        setClaimingKey(quest.rewardKey);
        try {
            const result = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            setQuestNotice(result.message);
        } catch (err) {
            setQuestNotice(err.message || "Could not claim reward.");
        } finally {
            setClaimingKey(null);
        }
    };

    return (
        <div className="app-layout-root">
            {/* Desktop Sidebar Column */}
            <div className="app-sidebar-column">
                <Sidebar />
            </div>

            {/* Mobile Header HUD (visible only on <= 768px) */}
            <header className="app-mobile-header" aria-label="Mobile HUD Header">
                <button
                    type="button"
                    className="mobile-menu-btn"
                    onClick={() => {
                        setIsMobileQuestsOpen(false);
                        setIsDrawerOpen(true);
                    }}
                    aria-label="Open navigation menu"
                    aria-expanded={isDrawerOpen}
                >
                    <Menu size={24} />
                </button>

                <Link to="/learn" className="mobile-brand-link" aria-label="LASA-Quest Home">
                    <Mascot mascotType="shadow" size={26} flipped={false} animationType="none" />
                    <span className="mobile-brand-title">LASA-Quest</span>
                </Link>

                <div data-onboarding-target="mobile-hud-stats" className="mobile-header-stats">
                    <div className="mobile-stat-item streak" title="Current Day Streak">
                        <Flame size={16} className="mobile-stat-icon-streak" />
                        <span className="mobile-stat-value">{user?.streak ?? 0}</span>
                    </div>
                    <Link to="/shop" className="mobile-stat-item hearts" title="Hearts Remaining — Tap to Visit Shop">
                        <Heart size={16} className="mobile-stat-icon-heart" />
                        <span className="mobile-stat-value">{user?.hearts ?? 5}</span>
                    </Link>
                    <Link to="/shop" className="mobile-stat-item diamonds" title="Diamonds Available — Tap to Visit Shop">
                        <Gem size={16} className="mobile-stat-icon-diamond" />
                        <span className="mobile-stat-value">{user?.diamonds ?? 0}</span>
                    </Link>
                    <button
                        type="button"
                        className={`mobile-quests-toggle-btn ${isMobileQuestsOpen ? "active" : ""}`}
                        onClick={() => setIsMobileQuestsOpen((prev) => !prev)}
                        aria-label="Toggle Active Quests HUD"
                        aria-expanded={isMobileQuestsOpen}
                        title="Active Quests"
                    >
                        <Trophy size={17} />
                        {mobileQuestSummary.claimableCount > 0 && (
                            <span className="mobile-quests-badge-dot" aria-label={`${mobileQuestSummary.claimableCount} rewards ready`} />
                        )}
                    </button>
                </div>
            </header>

            {/* Collapsible Mobile Active Quests Popover */}
            {isMobileQuestsOpen && (
                <div className="mobile-quests-popover" role="region" aria-label="Active Quests HUD">
                    <div className="mobile-quests-popover-header">
                        <div className="mobile-quests-popover-title">
                            <Trophy size={15} />
                            <span>Active Quests</span>
                        </div>
                        <button
                            type="button"
                            className="mobile-quests-close-btn"
                            onClick={() => setIsMobileQuestsOpen(false)}
                            aria-label="Close Active Quests"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {questNotice && <div role="status">{questNotice}</div>}
                    <div className="mobile-quests-popover-list">
                        {mobileActiveQuests.map((quest) => (
                            <div key={quest.id} className={`mobile-hud-quest-row ${quest.canClaim ? "claimable" : ""}`}>
                                <div className="mobile-hud-quest-info">
                                    <div className="mobile-hud-quest-top">
                                        <span className="mobile-hud-quest-title">{quest.title}</span>
                                        <span className="mobile-hud-quest-reward">+{quest.diamondsReward} 💎</span>
                                    </div>
                                    <div className="mobile-hud-quest-progress">
                                        <div className="mobile-hud-quest-track">
                                            <div
                                                className="mobile-hud-quest-fill"
                                                style={{ width: `${quest.percentage}%` }}
                                            />
                                        </div>
                                        <span className="mobile-hud-quest-count">{quest.current}/{quest.target}</span>
                                    </div>
                                </div>
                                {quest.isClaimed ? (
                                    <CheckCircle2 size={16} className="mobile-hud-quest-done" />
                                ) : quest.canClaim ? (
                                    <button
                                        type="button"
                                        className="mobile-hud-claim-btn"
                                        disabled={Boolean(claimingKey)}
                                        onClick={() => handleMobileQuestClaim(quest)}
                                    >
                                        {claimingKey === quest.rewardKey ? "..." : "Claim"}
                                    </button>
                                ) : null}
                            </div>
                        ))}
                    </div>

                    <Link
                        to="/quests"
                        className="mobile-quests-popover-footer"
                        onClick={() => setIsMobileQuestsOpen(false)}
                    >
                        <span>Open Full Quest Board</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>
            )}

            {/* Mobile Navigation Drawer Overlay */}
            {isDrawerOpen && (
                <div className="mobile-drawer-overlay">
                    <div
                        className="mobile-drawer-backdrop"
                        onClick={() => setIsDrawerOpen(false)}
                        role="presentation"
                        aria-hidden="true"
                    />

                    <div
                        className="mobile-drawer-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Learning Path"
                    >
                        <div className="mobile-drawer-top">
                            <Link
                                to="/learn"
                                className="mobile-drawer-brand"
                                onClick={() => setIsDrawerOpen(false)}
                            >
                                <Mascot mascotType="shadow" size={28} flipped={false} animationType="none" />
                                <span className="mobile-drawer-title">Learning Path</span>
                            </Link>

                            <button
                                type="button"
                                className="mobile-drawer-close-btn"
                                onClick={() => setIsDrawerOpen(false)}
                                aria-label="Close navigation menu"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="mobile-drawer-body">
                            <Sidebar onNavigate={() => setIsDrawerOpen(false)} isMobileDrawer={true} />
                        </div>
                    </div>
                </div>
            )}

            {/* Main Application Content */}
            <main className="app-main-viewport">
                <div key={location.pathname} className="ui-route-enter"><Outlet /></div>
            </main>

            <div className="app-hud-column"><RightInfoBar /></div>

            {/* Mobile Bottom Navigation Bar */}
            <MobileNav />
        </div>
    );
}

export default AppLayout;
