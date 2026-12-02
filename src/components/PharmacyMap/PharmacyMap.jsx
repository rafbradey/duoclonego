import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router";
import { BookOpen, CheckCircle2, Compass, Info, Lock, Star, Trophy, UserRound, Sparkles, X } from "lucide-react";
import { isNpcAvailable, getNpcCaseById } from "../../services/npcService.js";
import { getZoneNpcPins, getZoneHotspots } from "../../data/pharmacyZones.js";
import { isLevelUnlocked, isUnitMasterySignedOff } from "../../services/lessonService.js";
import { getNpcPortraitAsset } from "../../config/npcAssets.js";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { buildSmoothFloorSegmentPath, getCurrentZoneObjective } from "../../services/mapObjectiveService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import PharmacyZoneBackdrop from "./PharmacyZoneBackdrop.jsx";
import "./PharmacyMap.css";

function isCompleted(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function StarBadge({ stars }) {
    return (
        <span className={`pharmacy-star-badge ${stars === 4 ? "platinum" : ""}`} aria-label={stars === 4 ? "4-Star Platinum · 0 errors" : `${stars} of 4 stars`}>
            {Array.from({ length: stars === 4 ? 4 : 3 }, (_, i) => <Star key={i} size={10} fill={i < stars ? "currentColor" : "none"} />)}
            <span>{stars === 4 ? "4★ Platinum" : `${stars}★`}</span>
        </span>
    );
}

export default function PharmacyMap({ unit, unitIdx, zone, user, isUnitUnlocked, unitMastery, prevUnitMastery, activeProgressionQuests = [], onAttemptLevel, onOpenOverview, onOpenGuidebook, onOpenBriefing, onSelectNpc, zoneSelectorSlot = null, hotspotsDisabled = false }) {
    const [observation, setObservation] = useState(null);
    const otherModalOpen = useGuideModalOpen();
    const suppressHotspots = hotspotsDisabled || otherModalOpen || !isUnitUnlocked;
    if (observation && (observation.zoneKey !== zone.zoneKey || suppressHotspots)) setObservation(null);
    useEffect(() => {
        if (!observation) return;
        const timer = setTimeout(() => setObservation(null), 9000);
        const closeOnEscape = (event) => { if (event.key === "Escape" && !event.defaultPrevented) setObservation(null); };
        window.addEventListener("keydown", closeOnEscape);
        return () => { clearTimeout(timer); window.removeEventListener("keydown", closeOnEscape); };
    }, [observation]);
    const levels = unit.levels || [];
    const completed = levels.map((level) => isCompleted(user, level.id));
    const pins = getZoneNpcPins(zone);
    const isNpcCompleted = (pin) => (user?.completed_npcs || []).includes(pin.id);
    const pathPoints = zone.nodePositions.flatMap((point, index) => [{ ...point, levelIndex: index }, ...pins.filter((pin) => pin.pathInsertAfterIndex === index).map((pin) => ({ x: pin.x, y: pin.y, pin }))]);
    const mobilePathPoints = (zone.mobileNodePositions || zone.nodePositions).flatMap((point, index) => [{ ...point, levelIndex: index }, ...pins.filter((pin) => pin.pathInsertAfterIndex === index).map((pin) => ({ ...(pin.mobilePos || pin), pin }))]);
    const objective = getCurrentZoneObjective({ unit, unitIdx, zone, user, isUnitUnlocked });
    const segmentState = (position, next) => {
        const isTarget = objective?.kind === "npc" ? next.pin?.id === objective.pin.id : objective?.kind === "stage" && levels[next.levelIndex]?.id === objective.level.id;
        if (isUnitUnlocked && isTarget && !(next.pin ? isNpcCompleted(next.pin) : completed[next.levelIndex])) return "segment-active";
        const done = isUnitUnlocked && (next.pin ? completed[position.levelIndex] : position.pin ? (position.pin.gatesMastery ? isNpcCompleted(position.pin) : completed[position.pin.pathInsertAfterIndex] && (completed[next.levelIndex] || isNpcCompleted(position.pin))) : completed[position.levelIndex] && completed[next.levelIndex]);
        return done ? "segment-completed" : "segment-locked";
    };
    const renderFloorPaths = (points, mobile = false) => <svg className={`pharmacy-path-overlay ${mobile ? "mobile-path" : "desktop-path"}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {points.slice(0, -1).map((position, i) => <path key={i} className={`${segmentState(position, points[i + 1])}${mobile ? " mobile-floor-segment" : ""}`} d={buildSmoothFloorSegmentPath(position, points[i + 1], points[i - 1] || position, points[i + 2] || points[i + 1])} vectorEffect="non-scaling-stroke" />)}
    </svg>;
    const needsSignOff = !isUnitMasterySignedOff(unit.id, user) && (unit.normalLevels || []).every((level) => isCompleted(user, level.id));
    const renderNpcNode = (pin) => {
        const availability = isNpcAvailable(pin, unit, user, isUnitUnlocked);
        const npcAvailable = availability.available;
        const npcCompleted = isNpcCompleted(pin);
        return <button type="button" key={pin.id} className={`pharmacy-npc-node ${!npcAvailable ? "locked" : npcCompleted ? "completed" : "active"}${pin.gatesMastery ? " premastery is-premastery" : ""}`} disabled={!npcAvailable}
            style={{ "--node-x": `${pin.x}%`, "--node-y": `${pin.y}%`, "--mobile-x": `${pin.mobilePos?.x ?? pin.x}%`, "--mobile-y": `${pin.mobilePos?.y ?? pin.y}%`, "--node-order": pathPoints.findIndex((point) => point.pin?.id === pin.id) }} onClick={() => { setObservation(null); onSelectNpc?.(pin); }}
            aria-label={`${pin.name}: ${!npcAvailable ? availability.statusLabel : npcCompleted ? "Assisted · Replay" : pin.checkpointLabel}`}>
            <span className="pharmacy-station-shadow" aria-hidden="true" /><span className="pharmacy-npc-medallion">
                <span className="pharmacy-npc-node-portrait">{!npcAvailable ? <Lock size={22} /> : getNpcPortraitAsset(pin.id) ? <img src={getNpcPortraitAsset(pin.id)} alt="" /> : <UserRound size={24} />}</span>
                <span className="pharmacy-checkpoint-badge">{pin.gatesMastery ? "Sign-Off" : pin.checkpointKey?.toUpperCase()}</span>
                {npcAvailable && npcCompleted && <CheckCircle2 className="pharmacy-npc-completed-mark" size={16} />}
            </span>
            <span className="pharmacy-npc-name-pill">{pin.name.split(" (")[0]}</span>
            <span className={`pharmacy-npc-meta-pill ${npcAvailable && !npcCompleted ? "is-reward" : ""}`}>{!npcAvailable ? availability.statusLabel : npcCompleted ? "Assisted · Replay" : `+${getNpcCaseById(pin.id)?.diamondsReward || 0} 💎 · ${pin.gatesMastery ? "Sign-Off" : "Assist"}`}</span>
        </button>;
    };

    return (
        <section className="pharmacy-zone" style={{ "--zone-accent": zone.accentColor }} aria-label={`${zone.zoneName} pharmacy learning map`}>
            <div className="learn-floating-top-left">
                {zoneSelectorSlot || <div className={`pharmacy-mastery-pill ${unitMastery.isUnitMastered ? "platinum" : ""}`}><Star size={13} fill="currentColor" /><span>Zone {zone.unitNumber}: {zone.zoneName} · {unitMastery.earnedStars} / {unitMastery.maxStars} ★ Platinum</span></div>}
                <div className="pharmacy-zone-actions">
                    {isUnitUnlocked && <button type="button" className="pharmacy-briefing-button" aria-label="Zone Briefing" onClick={onOpenBriefing}><UserRound size={15} /><span>BRIEFING</span></button>}
                    <button type="button" onClick={onOpenOverview} aria-label="Zone Overview"><Info size={15} /></button>
                    <button type="button" onClick={onOpenGuidebook} aria-label="Zone Guidebook"><BookOpen size={15} /></button>
                    {activeProgressionQuests.length > 0 && <Link to="/quests" aria-label="Zone quests" className={`pharmacy-header-quest-chip ${activeProgressionQuests.some((quest) => quest.canClaim) ? "claimable" : ""}`}><Compass size={13} /><span>{activeProgressionQuests.some((quest) => quest.canClaim) ? "Quest Ready" : `${activeProgressionQuests.length} Quests`}</span></Link>}
                </div>
            </div>

            {unitIdx > 0 && !isUnitUnlocked && prevUnitMastery && (
                <div className="pharmacy-gate-banner" role="status">
                    <Lock size={20} />
                    <p>Earn 4-Star Platinum (0 errors) in all {prevUnitMastery.totalLevels} stages of Zone {unitIdx} (<strong>{prevUnitMastery.earnedStars}/{prevUnitMastery.maxStars} Stars</strong>) to unlock {zone.zoneName}.</p>
                </div>
            )}

            <div className={`pharmacy-map-canvas ${!isUnitUnlocked ? "zone-locked" : ""}`}>
                <PharmacyZoneBackdrop zoneKey={zone.zoneKey} isLocked={!isUnitUnlocked} />
                {renderFloorPaths(pathPoints)}
                {renderFloorPaths(mobilePathPoints, true)}
                {!suppressHotspots && getZoneHotspots(zone).map((hotspot) => {
                    const desktopPos = hotspot.desktopCoords || { x: hotspot.x, y: hotspot.y };
                    const mobilePos = hotspot.mobileCoords || desktopPos;
                    const selected = observation?.id === hotspot.id;
                    return <button key={hotspot.id} type="button" className={`pharmacy-room-hotspot${selected ? " is-selected" : ""}`} style={{ "--hotspot-x": `${desktopPos.x}%`, "--hotspot-y": `${desktopPos.y}%`, "--hotspot-mobile-x": `${mobilePos.x}%`, "--hotspot-mobile-y": `${mobilePos.y}%` }} aria-label={`Inspect ${hotspot.label}`} aria-pressed={selected} onClick={() => setObservation((prev) => prev?.id === hotspot.id ? null : { ...hotspot, zoneKey: zone.zoneKey })}><Sparkles size={13} /><span>{hotspot.label}</span></button>;
                })}

                {levels.map((level, index) => {
                    const pos = zone.nodePositions[index];
                    const mastery = level.type === "unit_mastery" || level.isMasteryLevel;
                    const unlocked = isUnitUnlocked && isLevelUnlocked(level, user);
                    const done = completed[index];
                    const rawStars = Number(user?.level_stars?.[level.id]);
                    const stars = Number.isFinite(rawStars) ? Math.min(4, Math.max(0, rawStars)) : 0;
                    const targetQuests = activeProgressionQuests.filter((quest) => quest.id.endsWith("stages_1_3") ? index < 3 && !done : quest.id.endsWith("_mastery") && stars < 4);
                    const route = mastery ? `/unit/${unit.id}/mastery` : `/lesson/${level.id}`;
                    const state = !unlocked ? "locked" : done ? "completed" : "active";
                    const Icon = !unlocked ? Lock : done ? CheckCircle2 : mastery ? Trophy : Star;
                    return (
                        <Fragment key={level.id}><div id={level.id} data-before-npc={pins.some((pin) => pin.pathInsertAfterIndex === index) || undefined} tabIndex={-1} className={`pharmacy-map-node ${state}${done && stars === 4 ? " platinum" : ""} ${mastery ? "capstone" : ""}`} style={{ "--node-x": `${pos.x}%`, "--node-y": `${pos.y}%`, "--mobile-x": `${zone.mobileNodePositions?.[index]?.x ?? pos.x}%`, "--mobile-y": `${zone.mobileNodePositions?.[index]?.y ?? pos.y}%`, "--node-order": pathPoints.findIndex((point) => point.levelIndex === index), "--node-column": index % 2 + 1 }} onFocus={() => window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: level.id } }))}>
                            <span className="pharmacy-station-shadow" aria-hidden="true" /><div className="pharmacy-node-control">
                                {unlocked ? (
                                    <Link data-onboarding-target={level.id === "level_001" ? "first-stage-node" : undefined} to={route} className="pharmacy-node-circle" onClick={(event) => { setObservation(null); onAttemptLevel?.(event, level); }} aria-label={`${done ? "Review" : "Start"} ${mastery ? "Unit Mastery" : `Stage ${index + 1}`}: ${level.title}`}>
                                        <Icon size={26} />
                                    </Link>
                                ) : (
                                    <button type="button" className="pharmacy-node-circle" disabled aria-label={mastery && needsSignOff ? `${level.title}: Pre-Mastery Sign-Off Needed from ${pins.find((pin) => pin.gatesMastery)?.name}` : `${level.title} is locked`}><Icon size={25} /></button>
                                )}
                                {targetQuests.length > 0 && <span className="pharmacy-node-quest" role="img" aria-label={`Quest: ${targetQuests.map((quest) => quest.title).join(", ")}`} title={targetQuests.map((quest) => quest.title).join(" · ")}><Compass size={13} /></span>}
                            </div>
                            <span className="pharmacy-stage-label">{mastery ? "UNIT MASTERY" : `STAGE ${index + 1}`}</span>
                            {done ? <StarBadge stars={stars} /> : unlocked ? <span className="pharmacy-xp-tag">+{level.xp} XP</span> : <span className="pharmacy-locked-label">{mastery && needsSignOff ? "Sign-Off Needed" : "Locked"}</span>}
                            <span className="pharmacy-node-title" title={level.title}>{level.title}</span>
                        </div>{pins.filter((pin) => pin.pathInsertAfterIndex === index).map(renderNpcNode)}</Fragment>
                    );
                })}


            </div>
            {observation && !suppressHotspots && <aside className="pharmacy-hotspot-bubble" role="status"><img src={getPillyAsset("thinking")} alt="Pilly" /><div><strong>{observation.label}</strong><p>{observation.observation}</p></div><button type="button" onClick={() => setObservation(null)} aria-label="Close observation"><X size={15} /></button></aside>}
        </section>
    );
}
