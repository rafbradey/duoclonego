import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { FEATURE_FLAGS } from "../../config/featureFlags.js";
import emblemWorkshopCrest from "../../assets/ui/emblem-workshop-crest.png";
import { getPillyAsset } from "../../config/pillyAssets.js";
import AppIcon from "../icons/AppIcon.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { resetActiveZone, getActiveZoneSnapshot } from "../../services/zoneRouteService.js";
import { isSfxMuted, setSfxMuted, playNavTapSound, playQuestClaimSound } from "../../utils/uiSfx.js";
import { launchMiniConfetti } from "../../utils/celebrationEffects.js";
import { triggerDiamondFly, getDiamondBurstCount } from "../../utils/diamondFly.js";
import useTransientFeedback from "../../hooks/useTransientFeedback.js";
import { getLevelProgress } from "../../services/levelingService.js";
import LevelUpToast from "../LevelUpToast/LevelUpToast.jsx";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import { useState, useEffect, useMemo, useRef } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router";
import { Menu, X, ArrowRight } from "lucide-react";
import Sidebar from "../Sidebar/Sidebar.jsx";
import MobileNav from "../MobileNav/MobileNav.jsx";
import FirstDiamondShopNudge, {
    hasSeenFirstDiamondShopGuide,
    markFirstDiamondShopGuideSeen
} from "../ShopNudge/FirstDiamondShopNudge.jsx";
import { getCurrentUser, claimQuestReward } from "../../services/userService.js";
import { getAllQuests, getHudActiveQuests } from "../../services/questService.js";
import "./AppLayout.css";

function AppLayout() {
    const zoneAuth = useAuth();
    const zoneOwner = zoneAuth.authUser === undefined ? zoneAuth.user?.id ?? null : zoneAuth.authUser?.id ?? null;
    const previousZoneOwner = useRef(undefined);
    useEffect(() => {
        if (zoneAuth.isLoading || zoneAuth.status === "initializing") return;
        if ((previousZoneOwner.current !== undefined && previousZoneOwner.current !== zoneOwner)
            || (getActiveZoneSnapshot().ownerId != null && getActiveZoneSnapshot().ownerId !== zoneOwner)) resetActiveZone(zoneOwner);
        previousZoneOwner.current = zoneOwner;
    }, [zoneOwner, zoneAuth.isLoading, zoneAuth.status]);

    const [sfxMuted, setSfxMutedState] = useState(isSfxMuted);
    const [recentlyClaimedKey, pulseClaimed] = useTransientFeedback(1400);
    const lastClaimRectRef = useRef(null);
    useEffect(() => {
        const sync = () => setSfxMutedState(isSfxMuted());
        window.addEventListener("duoclongo:sfx-mute-changed", sync); window.addEventListener("storage", sync);
        return () => { window.removeEventListener("duoclongo:sfx-mute-changed", sync); window.removeEventListener("storage", sync); };
    }, []);
    const toggleSfx = () => { const muted = !isSfxMuted(); setSfxMuted(muted); if (!muted) playNavTapSound({ forceUnmuted: true }); };
    const sfxToggle = (mobile) => <button type="button" className={mobile ? "mobile-sfx-toggle-btn" : "desktop-hud-sfx-btn"} aria-pressed={sfxMuted} aria-label={sfxMuted ? "Unmute sound effects" : "Mute sound effects"} title={sfxMuted ? "SFX Muted — Click to unmute" : "SFX On — Click to mute"} onClick={toggleSfx}>{sfxMuted ? <AppIcon name="sound-off" size={mobile ? 17 : 15} /> : <AppIcon name="sound-on" size={mobile ? 17 : 15} />}</button>;
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isMobileQuestsOpen, setIsMobileQuestsOpen] = useState(false);
    const [isDesktopQuestsOpen, setIsDesktopQuestsOpen] = useState(false);
    const desktopDrawerRef = useRef(null);
    const desktopQuestsTriggerRef = useRef(null);
    const mobileQuestsPopoverRef = useRef(null);
    const mobileQuestsTriggerRef = useRef(null);
    const [claimingKey, setClaimingKey] = useState(null);
    const [user, setUser] = useState(null);
    const [showFirstDiamondNudge, setShowFirstDiamondNudge] = useState(false);
    const prevDiamondsRef = useRef({ userId: null, diamonds: null });
    const today = useLocalToday();
    const leveling = getLevelProgress(user?.xp);
    const location = useLocation();
    const navigate = useNavigate();
    const openMapTool = (tool) => {
        playNavTapSound(); setIsDrawerOpen(false);
        if (location.pathname === "/learn") window.dispatchEvent(new CustomEvent("duoclongo:map-tool", { detail: { tool } }));
        else navigate("/learn", { state: { openMapTool: tool } });
    };
    const isLearnMap = location.pathname === "/learn";
    const isAdminRoute = location.pathname === "/admin" || location.pathname.startsWith("/admin/");

    const [prevPath, setPrevPath] = useState(location.pathname);
    if (prevPath !== location.pathname) {
        setPrevPath(location.pathname);
        if (isDesktopQuestsOpen) setIsDesktopQuestsOpen(false);
        if (isDrawerOpen) {
            setIsDrawerOpen(false);
        }
        if (isMobileQuestsOpen) {
            setIsMobileQuestsOpen(false);
        }
    }

    useEffect(() => {
        const closeOverlays = () => { setIsDrawerOpen(false); setIsMobileQuestsOpen(false); setIsDesktopQuestsOpen(false); };
        window.addEventListener("duoclongo:onboarding-started", closeOverlays);
        return () => window.removeEventListener("duoclongo:onboarding-started", closeOverlays);
    }, []);

    useEffect(() => {
        window.dispatchEvent(new CustomEvent("duoclongo:layout-overlay", { detail: { open: isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen } }));
    }, [isDrawerOpen, isMobileQuestsOpen, isDesktopQuestsOpen]);

    // Close drawer / mobile quests popover on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                if (isDrawerOpen || isMobileQuestsOpen || isDesktopQuestsOpen) playNavTapSound();
                if (isDesktopQuestsOpen) setIsDesktopQuestsOpen(false);
                if (isDrawerOpen) setIsDrawerOpen(false);
                if (isMobileQuestsOpen) setIsMobileQuestsOpen(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isDrawerOpen, isMobileQuestsOpen, isDesktopQuestsOpen]);

    useEffect(() => {
        if (!isDrawerOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = previousOverflow; };
    }, [isDrawerOpen]);

    // Close Active Quests popovers on outside click / touch
    useEffect(() => {
        if (!isDesktopQuestsOpen && !isMobileQuestsOpen) return;
        const handleOutsidePointer = (event) => {
            const target = event.target;
            if (
                isDesktopQuestsOpen &&
                !desktopDrawerRef.current?.contains(target) &&
                !desktopQuestsTriggerRef.current?.contains(target)
            ) {
                setIsDesktopQuestsOpen(false);
            }
            if (
                isMobileQuestsOpen &&
                !mobileQuestsPopoverRef.current?.contains(target) &&
                !mobileQuestsTriggerRef.current?.contains(target)
            ) {
                setIsMobileQuestsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsidePointer);
        document.addEventListener("touchstart", handleOutsidePointer, { passive: true });
        return () => {
            document.removeEventListener("mousedown", handleOutsidePointer);
            document.removeEventListener("touchstart", handleOutsidePointer);
        };
    }, [isDesktopQuestsOpen, isMobileQuestsOpen]);

    useEffect(() => {
        const media = window.matchMedia?.("(min-width: 769px)");
        const syncViewportQuests = (event) => {
            if (event.matches) setIsMobileQuestsOpen(false);
            else setIsDesktopQuestsOpen(false);
        };
        media?.addEventListener("change", syncViewportQuests);
        return () => media?.removeEventListener("change", syncViewportQuests);
    }, []);

    // Load and listen to user updates for mobile header stats
    useEffect(() => {
        let isMounted = true;
        const getZeroDiamondsKey = (userId) => `lasa_zero_diamonds_seen_${userId || "guest"}`;
        const applyUserSnapshot = (nextUser) => {
            if (!isMounted || !nextUser) return;
            const nextDiamonds = Number(nextUser.diamonds ?? 0);
            const prev = prevDiamondsRef.current;
            const zeroKey = getZeroDiamondsKey(nextUser.id);
            let sawZeroInSession = false;
            try {
                if (nextDiamonds === 0) {
                    window.sessionStorage?.setItem(zeroKey, "true");
                }
                sawZeroInSession = window.sessionStorage?.getItem(zeroKey) === "true";
            } catch { /* ignore */ }
            if (
                nextDiamonds > 0 &&
                !hasSeenFirstDiamondShopGuide() &&
                ((prev.userId === nextUser.id && prev.diamonds === 0) || sawZeroInSession)
            ) {
                setShowFirstDiamondNudge(true);
            }
            prevDiamondsRef.current = { userId: nextUser.id, diamonds: nextDiamonds };
            setUser(nextUser);
        };

        async function loadUser() {
            try {
                const data = await getCurrentUser();
                if (isMounted && data) {
                    applyUserSnapshot(data);
                }
            } catch (err) {
                console.error("Failed to load user in AppLayout:", err);
            }
        }
        loadUser();

        const handleUserUpdated = (e) => {
            if (e.detail?.user) {
                applyUserSnapshot(e.detail.user);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);
        return () => {
            isMounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    const mobileQuestSummary = useMemo(() => getAllQuests(user, today), [user, today]);
    const mobileActiveQuests = useMemo(() => {
        const active = getHudActiveQuests(user, 5, today);
        const recent = mobileQuestSummary.all.find((quest) => quest.rewardKey === recentlyClaimedKey);
        return recent && !active.some((quest) => quest.rewardKey === recent.rewardKey) ? [recent, ...active].slice(0, 5) : active;
    }, [user, today, recentlyClaimedKey, mobileQuestSummary]);

    const activeUnclaimedCount = mobileQuestSummary.all.filter((quest) => !quest.isClaimed).length;

    const handleMobileQuestClaim = async (quest) => {
        if (claimingKey || !quest?.canClaim) return;
        const origin = lastClaimRectRef.current;
        setClaimingKey(quest.rewardKey);
        try {
            const result = await claimQuestReward({
                rewardKey: quest.rewardKey,
                sourceType: quest.sourceType,
                xpReward: quest.xpReward,
                diamondsReward: quest.diamondsReward,
                questTitle: quest.title
            });
            if (result.success !== false) {
                playQuestClaimSound();
                launchMiniConfetti(origin, { count: 30 });
                if (quest.diamondsReward > 0) {
                    triggerDiamondFly({ fromRect: origin, count: getDiamondBurstCount(quest.diamondsReward), diamonds: quest.diamondsReward });
                }
                pulseClaimed(quest.rewardKey);
            }
        } catch (err) {
            console.error("Could not claim quest reward:", err);
        } finally {
            setClaimingKey(null);
        }
    };

    return (
        <div className={`app-layout-root ${isLearnMap ? "learn-map-shell" : ""} ${isAdminRoute ? "admin-shell" : ""}`}>
            <LevelUpToast user={user} />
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
                        playNavTapSound(); setIsMobileQuestsOpen(false);
                        setIsDrawerOpen(true);
                    }}
                    aria-label="Open navigation menu"
                    aria-expanded={isDrawerOpen}
                >
                    <Menu size={24} />
                </button>

                {isAdminRoute && (
                    <Link to="/admin" className="mobile-brand-link" aria-label="Admin Workshop">
                        <span className="mobile-brand-title">Admin Workshop</span>
                    </Link>
                )}

                {!isAdminRoute && <div data-onboarding-target="mobile-hud-stats" className="mobile-header-stats">
                    <Link to="/profile" className="mobile-level-pill" title={`Lv. ${leveling.level} · ${leveling.title}`}>Lv. {leveling.level}</Link>
                    <div className="mobile-stat-item streak" title="Current Day Streak">
                        <AppIcon name="streak" size={18} className="mobile-stat-icon-streak" />
                        <span className="mobile-stat-value">{user?.streak ?? 0}</span>
                    </div>
                    <Link to="/shop" className="mobile-stat-item hearts" title="Hearts Remaining — Tap to Visit Shop">
                        <AppIcon name="heart" size={18} className="mobile-stat-icon-heart" />
                        <span className="mobile-stat-value">{user?.hearts ?? 5}</span>
                    </Link>
                    <Link to="/shop" data-hud-diamonds className="mobile-stat-item diamonds" title="Diamonds Available — Tap to Visit Shop">
                        <AppIcon name="diamond" size={18} className="mobile-stat-icon-diamond" />
                        <span className="mobile-stat-value">{user?.diamonds ?? 0}</span>
                    </Link>
                    {sfxToggle(true)}
                    <button
                        ref={mobileQuestsTriggerRef}
                        type="button"
                        className={`mobile-quests-toggle-btn ${isMobileQuestsOpen ? "active" : ""}`}
                        onClick={() => { playNavTapSound(); setIsMobileQuestsOpen((prev) => !prev); }}
                        aria-label="Toggle Active Quests HUD"
                        aria-expanded={isMobileQuestsOpen}
                        aria-controls="mobile-quests-popover"
                        title="Active Quests"
                    >
                        <AppIcon name="quests" size={19} />
                        {mobileQuestSummary.claimableCount > 0 && (
                            <span className="mobile-quests-badge-dot" aria-label={`${mobileQuestSummary.claimableCount} rewards ready`} />
                        )}
                    </button>
                </div>}
            </header>

            {/* Collapsible Mobile Active Quests Popover */}
            {!isAdminRoute && isMobileQuestsOpen && (
                <div ref={mobileQuestsPopoverRef} id="mobile-quests-popover" className="mobile-quests-popover" role="region" aria-label="Active Quests HUD">
                    <div className="mobile-quests-popover-header">
                        <div className="mobile-quests-popover-title">
                            <AppIcon name="quests" size={15} />
                            <span>Active Quests</span>
                        </div>
                        <button
                            type="button"
                            className="mobile-quests-close-btn"
                            onClick={() => { playNavTapSound(); setIsMobileQuestsOpen(false); }}
                            aria-label="Close Active Quests"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="mobile-quests-popover-list">
                        {mobileActiveQuests.map((quest) => (
                            <div key={quest.id} className={`mobile-hud-quest-row ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.canClaim ? "claimable" : ""}`}>
                                <div className="mobile-hud-quest-info">
                                    <div className="mobile-hud-quest-top">
                                        <span className="mobile-hud-quest-title">{quest.title}</span>
                                        <span className="mobile-hud-quest-reward quest-reward-chip">+{quest.diamondsReward}<AppIcon name="diamond" size={13} /></span>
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
                                    <AppIcon name="check-seal" size={16} className="mobile-hud-quest-done" />
                                ) : quest.canClaim ? (
                                    <button
                                        type="button"
                                        className="mobile-hud-claim-btn"
                                        disabled={Boolean(claimingKey)}
                                        onClick={(event) => { lastClaimRectRef.current = event.currentTarget.getBoundingClientRect(); handleMobileQuestClaim(quest); }}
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
                        onClick={() => { playNavTapSound(); setIsMobileQuestsOpen(false); }}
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
                        onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                        role="presentation"
                        aria-hidden="true"
                    />

                    <div
                        className="mobile-drawer-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Map tools and navigation"
                    >
                        <div className="mobile-drawer-top">
                            <Link
                                to="/learn"
                                className="mobile-drawer-brand"
                                onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                            >
                                <img src={getPillyAsset("happy")} alt="Pilly" className="mobile-drawer-pilly" />
                                <span className="mobile-drawer-intern"><strong className="mobile-drawer-title">LASA-Quest</strong><small>{user?.role === "admin" ? "Admin Mode" : `Lv. ${leveling.level} · ${leveling.title}`}</small></span>
                            </Link>

                            <button
                                type="button"
                                className="mobile-drawer-close-btn"
                                onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}
                                aria-label="Close navigation menu"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="mobile-drawer-body">
                            <section className="mobile-drawer-tools" aria-labelledby="mobile-map-tools-label">
                                <h2 id="mobile-map-tools-label" className="mobile-drawer-section-label">MAP &amp; STUDY TOOLS</h2>
                                {[["briefing", "Briefing", "briefing"], ["overview", "Zone Info", "overview"], ["guidebook", "Field Guide", "guidebook"], ...(FEATURE_FLAGS.classZones ? [["class-code", "Class Code", null]] : [])].map(([tool, label, icon]) => (
                                    <button key={tool} type="button" className="mobile-map-tool-btn" onClick={() => openMapTool(tool)}>
                                        {icon ? <AppIcon name={icon} size={18} /> : <img src={emblemClassPortal} alt="" aria-hidden="true" className="mobile-drawer-emblem" />}
                                        <span>{label}</span>
                                        {tool === "class-code" && <span className="beta-feature-pill">BETA</span>}
                                    </button>
                                ))}
                            </section>
                            {user?.role === "admin" && (
                                <section className="mobile-drawer-tools mobile-drawer-educator" aria-labelledby="mobile-educator-tools-label">
                                    <h2 id="mobile-educator-tools-label" className="mobile-drawer-section-label">ADMIN TOOLS</h2>
                                    <Link to="/admin" className="mobile-map-tool-btn is-educator" onClick={() => { playNavTapSound(); setIsDrawerOpen(false); }}>
                                        <img src={emblemWorkshopCrest} alt="" aria-hidden="true" className="mobile-drawer-emblem" />
                                        <span>Admin Workshop</span>
                                    </Link>
                                </section>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Main Application Content */}
            <main className={`app-main-viewport ${isLearnMap ? "is-learn-map" : ""}`}>
                {!isAdminRoute && <header className="desktop-learn-hud-bar">
                    {user?.role === "admin" && <Link className="admin-mode-badge" to="/admin">ADMIN MODE</Link>}
                    <div className="desktop-learn-map-label"><AppIcon name="learn" size={16} /><span>PHARMACY LEARNING MAP</span></div>
                    <div className="desktop-hud-cluster" data-onboarding-target="hud-stats-bar">
                        <Link to="/profile" className="desktop-hud-level-pill" title={`Lv. ${leveling.level} · ${leveling.title} — ${leveling.xpIntoLevel} / ${leveling.xpRequiredForNext} XP`}><strong>Lv. {leveling.level}</strong><span className="hud-xp-copy">{leveling.xpIntoLevel}/{leveling.xpRequiredForNext} XP</span><span className="hud-xp-track" role="progressbar" aria-label="Player level XP" aria-valuemin={0} aria-valuemax={leveling.xpRequiredForNext} aria-valuenow={leveling.xpIntoLevel}><span style={{ width: `${leveling.progressPct}%` }} /></span></Link>
                        <span className="desktop-hud-pill streak" title="Current Day Streak"><AppIcon name="streak" size={15} />{user?.streak ?? 0}</span>
                        <Link to="/shop" className="desktop-hud-pill hearts" title="Hearts Remaining"><AppIcon name="heart" size={15} />{user?.hearts ?? 5}/5</Link>
                        <Link to="/shop" data-hud-diamonds className="desktop-hud-pill diamonds" title="Diamonds Available"><AppIcon name="diamond" size={15} />{user?.diamonds ?? 0}</Link>
                        {sfxToggle(false)}
                        <button ref={desktopQuestsTriggerRef} type="button" className={`desktop-quests-trigger ${mobileQuestSummary.claimableCount > 0 ? "ready" : ""} ${isDesktopQuestsOpen ? "active" : ""}`} aria-expanded={isDesktopQuestsOpen} aria-controls="desktop-quests-drawer" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen((open) => !open); }}><AppIcon name="quests" size={15} /><span>Quests</span><span className="desktop-quest-count">{mobileQuestSummary.claimableCount > 0 ? `${mobileQuestSummary.claimableCount} ready` : activeUnclaimedCount}</span></button>
                    </div>
                    {isDesktopQuestsOpen && (
                        <section ref={desktopDrawerRef} id="desktop-quests-drawer" className="desktop-quests-drawer" role="dialog" aria-modal="true" aria-label="Active Quests" tabIndex={-1}>
                            <header><h2><AppIcon name="quests" size={16} /> Active Quests</h2><button type="button" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen(false); }} aria-label="Close Active Quests"><X size={18} /></button></header>
                            <div className="desktop-drawer-quests">{mobileActiveQuests.map((quest) => <article key={quest.id} className={`desktop-drawer-quest ${recentlyClaimedKey === quest.rewardKey ? "is-just-claimed" : ""} ${quest.canClaim ? "claimable" : ""}`}>
                                <div><strong>{quest.title}</strong><span className="quest-reward-chip">+{quest.diamondsReward}<AppIcon name="diamond" size={13} /></span></div>
                                <div className="desktop-quest-progress" role="progressbar" aria-label={quest.title} aria-valuenow={quest.current} aria-valuemin={0} aria-valuemax={quest.target}><span style={{ width: `${quest.percentage}%` }} /></div>
                                <div><small>{quest.current}/{quest.target}</small>{quest.isClaimed ? <AppIcon name="check-seal" size={16} className="desktop-hud-quest-done" /> : quest.canClaim && <button type="button" disabled={Boolean(claimingKey)} onClick={(event) => { lastClaimRectRef.current = event.currentTarget.getBoundingClientRect(); handleMobileQuestClaim(quest); }}>{claimingKey === quest.rewardKey ? "Claiming…" : "Claim"}</button>}</div>
                            </article>)}</div>
                            <Link to="/quests" className="desktop-quests-footer" onClick={() => { playNavTapSound(); setIsDesktopQuestsOpen(false); }}>Open Full Quest Board <ArrowRight size={15} /></Link>
                        </section>
                    )}
                </header>}
                <div key={location.pathname} className="ui-route-enter"><Outlet /></div>
            </main>

            {/* Mobile Bottom Navigation Bar */}
            <MobileNav />
            <FirstDiamondShopNudge
                isOpen={showFirstDiamondNudge && !isAdminRoute && location.pathname !== "/shop"}
                onDismiss={() => {
                    markFirstDiamondShopGuideSeen();
                    try { window.sessionStorage?.removeItem(`lasa_zero_diamonds_seen_${user?.id || "guest"}`); } catch { /* ignore */ }
                    setShowFirstDiamondNudge(false);
                }}
                onGoToShop={() => {
                    markFirstDiamondShopGuideSeen();
                    try { window.sessionStorage?.removeItem(`lasa_zero_diamonds_seen_${user?.id || "guest"}`); } catch { /* ignore */ }
                    setShowFirstDiamondNudge(false);
                    navigate("/shop");
                }}
            />
        </div>
    );
}

export default AppLayout;
