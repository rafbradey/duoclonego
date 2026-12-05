import AppIcon from "../icons/AppIcon.jsx";
import usePracticeDueCount from "../../hooks/usePracticeDueCount.js";
import useActiveZoneRoute from "../../hooks/useActiveZoneRoute.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import UserAvatar from "../UserAvatar/UserAvatar.jsx";
import { Fragment, useState, useEffect, useRef } from "react";
import "./Sidebar.css";
import { Link, useLocation, useNavigate } from "react-router";
import SidebarNav from "../SidebarNav/SidebarNav.jsx";
import Mascot from "../Mascot/Mascot.jsx";
import { allUnits } from "../../data/levels/index.js";
import { getCurrentUser } from "../../services/userService.js";
import { isLevelUnlocked, getUnitMasteryStatus, isUnitMasterySignedOff } from "../../services/lessonService.js";
import { isNpcAvailable } from "../../services/npcService.js";
import { getZoneByUnitId, getZoneNpcPins } from "../../data/pharmacyZones.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { ChevronDown, ChevronRight } from "lucide-react";

function Sidebar({ onNavigate, isMobileDrawer = false }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user: authUser } = useAuth();
    const authUserId = authUser?.id;
    const [profileSnapshot, setProfileSnapshot] = useState(null);
    const liveUser = profileSnapshot && profileSnapshot.ownerId === authUserId ? profileSnapshot.user : authUser;
    const practiceDueCount = usePracticeDueCount(liveUser);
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
        }).catch((error) => console.error("Could not refresh zone progress:", error));
        return () => { mounted = false; window.removeEventListener("duoclongo:user-updated", update); };
    }, [authUserId]);
    const isLearnRoute = location.pathname === "/learn";
    const [activeLevelId, setActiveLevelId] = useState("");
    const [isPathExpanded, setIsPathExpanded] = useState(true);
    const activeRoute = useActiveZoneRoute({ hash: isLearnRoute ? location.hash : "", ownerId: authUser?.id });
    const scrollContainerRef = useRef(null);
    const activeLevelIdRef = useRef("");

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const container = scrollContainerRef.current;
            const target = container?.querySelector("[data-sidebar-level-id].active");
            if (!container || !target) return;
            const outer = container.getBoundingClientRect(), inner = target.getBoundingClientRect();
            if (inner.top < outer.top + 32) container.scrollBy({ top: inner.top - outer.top - 32, behavior: "smooth" });
            else if (inner.bottom > outer.bottom - 32) container.scrollBy({ top: inner.bottom - outer.bottom + 32, behavior: "smooth" });
        });
        return () => cancelAnimationFrame(frame);
    }, [activeLevelId, activeRoute?.unit.id, isPathExpanded, liveUser]);

    useEffect(() => {
        const handleActiveLevel = (e) => {
            const nextId = e.detail?.levelId;
            if (nextId && nextId !== activeLevelIdRef.current) {
                activeLevelIdRef.current = nextId;
                setActiveLevelId(nextId);

            }
        };

        window.addEventListener("duoclongo:active-level", handleActiveLevel);
        return () => window.removeEventListener("duoclongo:active-level", handleActiveLevel);
    }, []);

    const isLevelCompleted = (levelId) => {
        if (!liveUser || !Array.isArray(liveUser.completed_lessons)) return false;
        const cleanId = String(levelId);
        const legacyId = cleanId.replace(/^level_/, "lesson_");
        const modernId = cleanId.replace(/^lesson_/, "level_");
        return (
            liveUser.completed_lessons.includes(cleanId) ||
            liveUser.completed_lessons.includes(legacyId) ||
            liveUser.completed_lessons.includes(modernId)
        );
    };

    const handleLevelClick = (levelId) => {
        playNavTapSound();
        activeLevelIdRef.current = levelId;
        setActiveLevelId(levelId);

        if (isLearnRoute) {
            window.dispatchEvent(new CustomEvent("duoclongo:navigate-level", { detail: { levelId } }));
            const element = document.getElementById(levelId);
            if (element) {
                element.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        } else {
            navigate(`/learn#${levelId}`);
        }

        onNavigate?.();
    };

    const handleNpcClick = (unit, pin, isAvailable) => {
        playNavTapSound();
        if (isLearnRoute) window.dispatchEvent(new CustomEvent("duoclongo:navigate-npc", { detail: { unitId: unit.id, npcId: pin.id, openEncounter: Boolean(isAvailable) } }));
        else navigate(`/learn#npc_${pin.id}`);
        onNavigate?.();
    };

    const showLearningPath = isLearnRoute || isMobileDrawer;

    const handleAccountClick = () => {
        playNavTapSound();
        navigate("/profile");
        onNavigate?.();
    };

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
                    <SidebarNav iconName="shop" iconSize={22} link="/shop" text="SHOP" onClick={onNavigate} />
                    <SidebarNav iconName="profile" iconSize={22} link="/profile" text="PROFILE" onClick={onNavigate} />
                    {liveUser?.role === "admin" && <SidebarNav iconName="overview" iconSize={22} link="/admin" text="ADMIN" onClick={onNavigate} />}
                </ul>
            </nav>

            {/* 3. Dedicated Scrollable Zone Route (Only shown on learn / mobile drawer) */}
            {showLearningPath && (
                <div className="sidebar-curriculum-container">
                    <button
                        type="button"
                        className="sidebar-path-header"
                        onClick={() => { playNavTapSound(); setIsPathExpanded((prev) => !prev); }}
                        aria-expanded={isPathExpanded}
                        title="Toggle zone route"
                    >
                        <span className="sidebar-path-title">ZONE ROUTE</span>
                        {isPathExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </button>

                    {isPathExpanded && (
                        <div className="sidebar-units-tree" ref={scrollContainerRef}>
                            {(activeRoute ? [activeRoute] : []).map(({ unit, unitIdx }) => {
                                const unitNum = unitIdx + 1;
                                const zone = getZoneByUnitId(unit.id);
                                const pins = getZoneNpcPins(zone);
                                const unitMastery = getUnitMasteryStatus(unit, liveUser);
                                const isUnitUnlocked = unitIdx === 0 || getUnitMasteryStatus(allUnits[unitIdx - 1], liveUser).isUnitMastered;
                                const nextLevelId = unit.levels.find((level) => !isLevelCompleted(level.id) && isUnitUnlocked && isLevelUnlocked(level, liveUser))?.id;
                                const waitingSignOff = !isUnitMasterySignedOff(unit.id, liveUser) && unit.normalLevels.every((level) => isLevelCompleted(level.id));
                                return <div key={unit.id} className="sidebar-unit-group" style={{ "--zone-accent": zone?.accentColor }}>
                                    <div className="sidebar-unit-title-row">
                                        <span className="sidebar-unit-pill" style={{ backgroundColor: "var(--color-primary)", color: "var(--ui-on-primary)" }}>U{unitNum}</span>
                                        <span className="sidebar-unit-name" title={unit.description || unit.title}>{zone?.zoneName || unit.title}</span>
                                        <span className={`sidebar-unit-stars ${unitMastery.isUnitMastered ? "platinum" : ""}`}>{!isUnitUnlocked && <AppIcon name="lock" size={12} />}{unitMastery.earnedStars}/{unitMastery.maxStars} ★</span>
                                    </div>
                                    <div className="sidebar-unit-levels-list">
                                        {unit.levels.map((lvl, lvlIdx) => {
                                            const isDone = isLevelCompleted(lvl.id);
                                            const unlocked = isUnitUnlocked && isLevelUnlocked(lvl, liveUser);
                                            const highlightedId = unit.levels.some((level) => level.id === activeLevelId) ? activeLevelId : nextLevelId;
                                            const isActive = highlightedId === lvl.id;
                                            const mastery = lvl.type === "unit_mastery" || lvl.isMasteryLevel;
                                            const stars = Math.min(4, Math.max(0, Number(liveUser?.level_stars?.[lvl.id]) || 0));
                                            return <Fragment key={lvl.id}>
                                                <button type="button" data-sidebar-level-id={lvl.id} className={`sidebar-level-item ${mastery ? "mastery-item" : ""} ${isActive ? "active" : ""} ${isDone ? "completed" : ""} ${!unlocked ? "locked" : ""}`} onClick={() => handleLevelClick(lvl.id)} title={mastery && waitingSignOff && isUnitUnlocked && !unlocked ? "Final Check Needed" : lvl.title}>
                                                    <span className="sidebar-level-num">{unitNum}.{mastery ? "M" : lvlIdx + 1}</span>
                                                    <span className="sidebar-level-label">{mastery ? "Mastery Challenge" : lvl.title}</span>
                                                    {isDone && stars > 0 ? <span className={`sidebar-star-pill${stars === 4 ? " platinum" : ""}`}>{stars}★</span> : isDone ? <AppIcon name="check-seal" size={13} className="sidebar-level-check" /> : !unlocked ? <AppIcon name="lock" size={12} className="sidebar-level-lock" /> : isActive || nextLevelId === lvl.id ? <span className="sidebar-level-active-badge">Current</span> : <span className="sidebar-level-ready" aria-label="Ready" />}
                                                </button>
                                                {pins.filter((pin) => pin.pathInsertAfterIndex === lvlIdx).map((pin) => {
                                                    const availability = isNpcAvailable(pin, unit, liveUser, isUnitUnlocked);
                                                    const npcCompleted = (liveUser?.completed_npcs || []).includes(pin.id);
                                                    return <button type="button" key={pin.id} data-sidebar-npc-id={pin.id} className={`sidebar-level-item npc-item ${pin.gatesMastery ? "premastery-item" : ""} ${npcCompleted ? "completed" : availability.available ? "npc-ready" : "locked"}`} onClick={() => handleNpcClick(unit, pin, availability.available)} title={`${pin.name} — ${pin.sceneTitle} (${availability.available ? npcCompleted ? "Assisted · Replay" : "Click to launch" : availability.statusLabel})`}>
                                                        <span className="sidebar-npc-badge">{pin.gatesMastery ? "Final Check" : pin.checkpointKey.toUpperCase()}</span>
                                                        <span className="sidebar-level-label">{pin.name.split(" (")[0]} · {pin.sceneTitle}</span>
                                                        {npcCompleted ? <AppIcon name="check-seal" size={13} className="sidebar-level-check" /> : availability.available ? <span className="sidebar-npc-status-pill">{pin.gatesMastery ? "Final Check" : "Quick Check"}</span> : <AppIcon name="lock" size={12} className="sidebar-level-lock" />}
                                                    </button>;
                                                })}
                                            </Fragment>;
                                        })}
                                    </div>
                                </div>;
                            })}
                        </div>
                    )}
                </div>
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
                        <UserAvatar avatarId={liveUser?.equipped_avatar} borderId={liveUser?.equipped_border} displayName={liveUser?.display_name} size={28} />
                    </div>
                    <div className="sidebar-account-info">
                        <span className="sidebar-account-name">{liveUser?.display_name || "Learner"}</span>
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