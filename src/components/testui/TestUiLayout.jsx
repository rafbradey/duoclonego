import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { Compass, Flame, Heart, Settings, ShoppingBag, Sparkles, Trophy, Zap } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getCurrentUser } from "../../services/userService.js";
import { getLevelProgress } from "../../services/levelingService.js";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import Mascot from "../Mascot/Mascot.jsx";
import UserAvatar from "../UserAvatar/UserAvatar.jsx";
import { TestUiModeProvider } from "./TestUiModeContext.jsx";
import TestUiSandboxPill from "./TestUiSandboxPill.jsx";
import "../../styles/testUI.css";

/**
 * Isolated /testUI Application Shell (1:1 real data/auth parity, excludes /learn).
 * Wraps /testUI/practice, /testUI/quests, /testUI/shop, /testUI/profile, /testUI/settings.
 */
export default function TestUiLayout() {
    const location = useLocation();
    const { user: authUser } = useAuth();
    const [snapshot, setSnapshot] = useState(null);
    const liveUser = snapshot && snapshot.ownerId === authUser?.id ? snapshot.user : authUser;
    const practiceDueCount = usePracticeDueCount(liveUser);

    useEffect(() => {
        let mounted = true;
        getCurrentUser()
            .then((u) => {
                if (mounted && u) setSnapshot({ ownerId: authUser?.id, user: u });
            })
            .catch(() => {});
        const onUpdate = (e) => {
            if (mounted && e.detail?.user) {
                setSnapshot({ ownerId: authUser?.id, user: e.detail.user });
            }
        };
        window.addEventListener("duoclongo:user-updated", onUpdate);
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", onUpdate);
        };
    }, [authUser?.id]);

    const leveling = getLevelProgress(liveUser?.xp || 0);
    const rawName = String(liveUser?.display_name || "").trim();
    const displayName = /^(pharmacy\s+student|pharmacy\s+intern)$/i.test(rawName) ? "Learner" : (rawName || "Learner");
    const isSettingsActive = location.pathname.startsWith("/testUI/settings") || location.pathname.startsWith("/testUI/profile");

    const sectionTitle = location.pathname.startsWith("/testUI/practice")
        ? "Practice Hub · /testUI"
        : location.pathname.startsWith("/testUI/quests")
            ? "Quests & Achievements · /testUI"
            : location.pathname.startsWith("/testUI/shop")
                ? "Apothecary Shop · /testUI"
                : "Profile & Settings · /testUI";

    return (
        <TestUiModeProvider>
            <div className="testui-root testui-shell" data-theme="testui_midnight">
                <aside className="testui-sidebar" aria-label="/testUI Sandbox Navigation">
                    <Link to="/testUI" className="testui-sidebar-brand" onClick={() => playNavTapSound()}>
                        <Mascot
                            mascotType="default"
                            costumeId={liveUser?.equipped_pilly_costume ?? null}
                            size={44}
                            animationType="none"
                        />
                        <span className="testui-sidebar-brand-copy">
                            <strong>LASA-Quest</strong>
                            <small>/testUI Sandbox</small>
                        </span>
                    </Link>

                    <nav className="testui-sidebar-nav">
                        <Link to="/learn" className="testui-nav-link" onClick={() => playNavTapSound()} title="Opens untouched live /learn map">
                            <Compass size={22} aria-hidden="true" />
                            <span>Learn Map</span>
                        </Link>
                        <NavLink
                            to="/testUI/practice"
                            onClick={() => playNavTapSound()}
                            className={({ isActive }) => `testui-nav-link${isActive ? " is-active" : ""}`}
                        >
                            <Zap size={21} aria-hidden="true" />
                            <span>Practice</span>
                            {practiceDueCount > 0 && <span className="testui-nav-badge">{practiceDueCount}</span>}
                        </NavLink>
                        <NavLink
                            to="/testUI/quests"
                            onClick={() => playNavTapSound()}
                            className={({ isActive }) => `testui-nav-link${isActive ? " is-active" : ""}`}
                        >
                            <Trophy size={21} aria-hidden="true" />
                            <span>Quests</span>
                        </NavLink>
                        <NavLink
                            to="/testUI/shop"
                            onClick={() => playNavTapSound()}
                            className={({ isActive }) => `testui-nav-link${isActive ? " is-active" : ""}`}
                        >
                            <ShoppingBag size={21} aria-hidden="true" />
                            <span>Shop</span>
                        </NavLink>
                        <NavLink
                            to="/testUI/settings"
                            onClick={() => playNavTapSound()}
                            className={() => `testui-nav-link${isSettingsActive ? " is-active" : ""}`}
                        >
                            <Settings size={21} aria-hidden="true" />
                            <span>Settings</span>
                        </NavLink>
                    </nav>

                    <div className="testui-sidebar-divider" />

                    <div className="testui-sidebar-footer">
                        <Link
                            to="/testUI/profile"
                            className="testui-sidebar-profile"
                            onClick={() => playNavTapSound()}
                        >
                            <UserAvatar
                                avatarId={liveUser?.equipped_avatar}
                                borderId={liveUser?.equipped_border}
                                displayName={displayName}
                                size={34}
                            />
                            <span className="testui-sidebar-profile-meta">
                                <strong>{displayName}</strong>
                                <span>Lv. {leveling.level} · Profile</span>
                            </span>
                        </Link>
                    </div>
                </aside>

                <div className="testui-main-col">
                    <header className="testui-topbar">
                        <div className="testui-topbar-title">
                            <span>{sectionTitle}</span>
                        </div>
                        <div className="testui-topbar-stats">
                            <Link to="/testUI/profile" className="testui-stat-pill is-mint" onClick={() => playNavTapSound()}>
                                <Sparkles size={14} aria-hidden="true" />
                                <span>Lv. {leveling.level}</span>
                            </Link>
                            <span className="testui-stat-pill is-gold" title="Current Day Streak">
                                <Flame size={14} aria-hidden="true" />
                                <span>{liveUser?.streak ?? 0}</span>
                            </span>
                            <span className="testui-stat-pill is-heart" title="Hearts">
                                <Heart size={14} aria-hidden="true" />
                                <span>{liveUser?.hearts ?? 5}/5</span>
                            </span>
                            <Link to="/testUI/shop" className="testui-stat-pill is-sky" onClick={() => playNavTapSound()}>
                                <ShoppingBag size={14} aria-hidden="true" />
                                <span>{(liveUser?.diamonds ?? 0).toLocaleString()}</span>
                            </Link>
                        </div>
                    </header>

                    <main className="testui-main-content">
                        <Outlet />
                    </main>
                </div>

                <nav className="testui-mobile-nav" aria-label="/testUI Mobile Navigation">
                    <Link to="/learn" className="testui-mobile-tab" onClick={() => playNavTapSound()}>
                        <Compass size={20} aria-hidden="true" />
                        <span>Learn</span>
                    </Link>
                    <NavLink
                        to="/testUI/practice"
                        onClick={() => playNavTapSound()}
                        className={({ isActive }) => `testui-mobile-tab${isActive ? " is-active" : ""}`}
                    >
                        <Zap size={20} aria-hidden="true" />
                        <span>Practice</span>
                    </NavLink>
                    <NavLink
                        to="/testUI/quests"
                        onClick={() => playNavTapSound()}
                        className={({ isActive }) => `testui-mobile-tab${isActive ? " is-active" : ""}`}
                    >
                        <Trophy size={20} aria-hidden="true" />
                        <span>Quests</span>
                    </NavLink>
                    <NavLink
                        to="/testUI/shop"
                        onClick={() => playNavTapSound()}
                        className={({ isActive }) => `testui-mobile-tab${isActive ? " is-active" : ""}`}
                    >
                        <ShoppingBag size={20} aria-hidden="true" />
                        <span>Shop</span>
                    </NavLink>
                    <NavLink
                        to="/testUI/settings"
                        onClick={() => playNavTapSound()}
                        className={() => `testui-mobile-tab${isSettingsActive ? " is-active" : ""}`}
                    >
                        <Settings size={20} aria-hidden="true" />
                        <span>Settings</span>
                    </NavLink>
                </nav>

                <TestUiSandboxPill />
            </div>
        </TestUiModeProvider>
    );
}
