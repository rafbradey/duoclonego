import { isAdminZonePreviewEnabled } from "../../services/adminPreviewService.js";
import AppIcon from "../icons/AppIcon.jsx";
import NodePreviewPopover, { buildStagePreviewModel, buildNpcPreviewModel, computePopoverPlacement } from "./NodePreviewPopover.jsx";
import { playNodePopSound, playLockThudSound, playHotspotChimeSound, playNavTapSound } from "../../utils/uiSfx.js";
import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { X, Star, Check, Compass, Lock } from "lucide-react";
import { isNpcAvailable, getNpcCaseById } from "../../services/npcService.js";
import { getZoneNpcPins, getZoneHotspots } from "../../data/pharmacyZones.js";
import { isLevelUnlocked, isUnitMasterySignedOff } from "../../services/lessonService.js";
import NpcPortraitArt from "../VNDialogue/NpcPortraitArt.jsx";
import { getPillyAsset } from "../../config/pillyAssets.js";
import { buildSmoothFloorSegmentPath, getCurrentZoneObjective } from "../../services/mapObjectiveService.js";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import PharmacyZoneBackdrop from "./PharmacyZoneBackdrop.jsx";
import ThemeAmbientLayer from "../ThemeAmbientLayer/ThemeAmbientLayer.jsx";
import { CLASS_MODES, getClassZoneMapState } from "../../services/classZoneService.js";
import "./PharmacyMap.css";

function isCompleted(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function StarBadge({ stars }) {
    const isPlatinum = stars === 4;
    const filledCount = isPlatinum ? 3 : Math.min(3, Math.max(0, stars));
    return (
        <span className={`pharmacy-star-badge ${isPlatinum ? "platinum" : ""}`} aria-label={isPlatinum ? "3-Star Platinum · 0 errors" : `${filledCount} of 3 stars`}>
            {Array.from({ length: 3 }, (_, i) => <AppIcon name="star" key={i} size={11} tone={isPlatinum ? "platinum" : "gold"} filled={i < filledCount} />)}
            <span>{`${filledCount}★`}</span>
        </span>
    );
}

export default function PharmacyMap({ unit, unitIdx, zone, user, isUnitUnlocked: unitUnlocked, activeProgressionQuests = [], onAttemptLevel, onSelectNpc, hotspotsDisabled = false, onPreviewOpenChange, bottomSlot = null, classZone = null }) {
    const [, refreshPreview] = useState(0);
    const isUnitUnlocked = unitUnlocked || (!classZone && isAdminZonePreviewEnabled(user));
    const [observation, setObservation] = useState(null);
    const [observationPlacement, setObservationPlacement] = useState(null);
    const observationRef = useRef(null);
    const observationAnchorRef = useRef(null);
    const [selectedNode, setSelectedNode] = useState(null);
    useEffect(() => { const update = () => { refreshPreview(n => n + 1); setSelectedNode(null); }; window.addEventListener("duoclongo:admin-preview-updated", update); return () => window.removeEventListener("duoclongo:admin-preview-updated", update); }, []);
    const [shakingId, setShakingId] = useState(null);
    const [dismissPreview] = useState(() => () => setSelectedNode(null));
    useEffect(() => { onPreviewOpenChange?.(Boolean(selectedNode)); }, [selectedNode, onPreviewOpenChange]);
    useEffect(() => () => onPreviewOpenChange?.(false), [onPreviewOpenChange]);
    useEffect(() => { if (!shakingId) return; const timer = setTimeout(() => setShakingId(null), 380); return () => clearTimeout(timer); }, [shakingId]);
    const openPreview = (event, data) => {
        setObservation(null);
        if (data.model.kind === "locked") { playLockThudSound(); setShakingId(data.id); }
        else playNodePopSound();
        const anchorElement = event.currentTarget;
        const next = data.model.kind !== "locked" && selectedNode?.id === data.id ? null : { ...data, anchorElement, anchorRect: anchorElement.getBoundingClientRect() };
        // Notify in the click batch, before onboarding persistence can publish a user update.
        onPreviewOpenChange?.(Boolean(next)); setSelectedNode(next);
    };
    const otherModalOpen = useGuideModalOpen();
    const suppressHotspots = hotspotsDisabled || otherModalOpen || !isUnitUnlocked;
    useEffect(() => { if (!suppressHotspots) return; const timer = setTimeout(() => setSelectedNode(null), 0); return () => clearTimeout(timer); }, [suppressHotspots]);
    if (observation && (observation.zoneKey !== zone.zoneKey || suppressHotspots)) setObservation(null);
    useEffect(() => {
        if (!observation) return;
        const timer = setTimeout(() => setObservation(null), 9000);
        const closeOnEscape = (event) => { if (event.key === "Escape" && !event.defaultPrevented) setObservation(null); };
        window.addEventListener("keydown", closeOnEscape);
        return () => { clearTimeout(timer); window.removeEventListener("keydown", closeOnEscape); };
    }, [observation]);
    useEffect(() => {
        if (!observation || suppressHotspots) return;
        const updatePlacement = () => {
            const anchorEl = observationAnchorRef.current;
            const anchorRect = anchorEl?.getBoundingClientRect?.() || observation.anchorRect;
            if (!anchorRect) return;
            const objective = (document.querySelector(".learn-bottom-dock") || document.querySelector(".learn-objective-bar"))?.getBoundingClientRect();
            const mobileNav = document.querySelector(".mobile-bottom-nav")?.getBoundingClientRect();
            const reservedBottom = [objective, mobileNav]
                .filter((r) => r && r.width > 0 && r.height > 0 && r.top > 0)
                .map((r) => window.innerHeight - r.top + 12);
            const isMobile = window.innerWidth <= 768;
            const bubbleHeight = observationRef.current?.offsetHeight || 116;
            const next = computePopoverPlacement({
                anchorRect,
                popoverWidth: isMobile ? Math.min(348, window.innerWidth - 32) : 340,
                popoverHeight: bubbleHeight,
                viewportWidth: window.innerWidth,
                viewportHeight: window.innerHeight,
                topClearance: isMobile ? 64 : 16,
                bottomClearance: Math.max(16, ...reservedBottom),
                edgeMargin: 16,
                preferSide: "above"
            });
            setObservationPlacement(next);
        };
        updatePlacement();
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updatePlacement) : null;
        if (observationRef.current) observer?.observe(observationRef.current);
        const objectiveBar = document.querySelector(".learn-bottom-dock") || document.querySelector(".learn-objective-bar");
        if (objectiveBar) observer?.observe(objectiveBar);
        window.addEventListener("resize", updatePlacement);
        window.addEventListener("scroll", updatePlacement, true);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", updatePlacement);
            window.removeEventListener("scroll", updatePlacement, true);
        };
    }, [observation, suppressHotspots]);
    const classState = classZone ? getClassZoneMapState(classZone) : null;
    const levels = classState?.stages || unit.levels || [];
    const completed = levels.map((level) => classZone ? level.completed : isCompleted(user, level.id));
    const pins = classZone ? [] : getZoneNpcPins(zone);
    // Spread the shorter class route across existing room anchors, including portrait anchors.
    const roomIndex = index => classZone && levels.length > 1 ? Math.round(index * (zone.nodePositions.length - 2) / (levels.length - 1)) : index;
    const nodePositions = levels.map((_, index) => zone.nodePositions[roomIndex(index)]);
    const mobileNodePositions = levels.map((_, index) => (zone.mobileNodePositions || zone.nodePositions)[roomIndex(index)]);
    const isNpcCompleted = (pin) => (user?.completed_npcs || []).includes(pin.id);
    const pathPoints = nodePositions.flatMap((point, index) => [{ ...point, levelIndex: index }, ...pins.filter((pin) => pin.pathInsertAfterIndex === index).map((pin) => ({ x: pin.x, y: pin.y, pin }))]);
    const mobilePathPoints = mobileNodePositions.flatMap((point, index) => [{ ...point, levelIndex: index }, ...pins.filter((pin) => pin.pathInsertAfterIndex === index).map((pin) => ({ ...(pin.mobilePos || pin), pin }))]);
    const objective = classState ? { kind: "stage", level: classState.currentStage } : getCurrentZoneObjective({ unit, unitIdx, zone, user, isUnitUnlocked });
    const segmentState = (position, next) => {
        if (classZone) return completed[position.levelIndex] && completed[next.levelIndex] ? "segment-completed" : "segment-locked";
        const isTarget = objective?.kind === "npc" ? next.pin?.id === objective.pin.id : objective?.kind === "stage" && levels[next.levelIndex]?.id === objective.level.id;
        if (isUnitUnlocked && isTarget && !(next.pin ? isNpcCompleted(next.pin) : completed[next.levelIndex])) return "segment-active";
        const done = isUnitUnlocked && (next.pin ? completed[position.levelIndex] : position.pin ? (position.pin.gatesMastery ? isNpcCompleted(position.pin) : completed[position.pin.pathInsertAfterIndex] && (completed[next.levelIndex] || isNpcCompleted(position.pin))) : completed[position.levelIndex] && completed[next.levelIndex]);
        return done ? "segment-completed" : "segment-locked";
    };
    const renderFloorPaths = (points, mobile = false) => <svg className={`pharmacy-path-overlay ${mobile ? "mobile-path" : "desktop-path"}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {points.slice(0, -1).map((position, i) => <path key={i} className={`${segmentState(position, points[i + 1])}${mobile ? " mobile-floor-segment" : ""}`} d={buildSmoothFloorSegmentPath(position, points[i + 1], points[i - 1] || position, points[i + 2] || points[i + 1])} vectorEffect="non-scaling-stroke" />)}
    </svg>;
    const needsSignOff = !classZone && !isUnitMasterySignedOff(unit.id, user) && (unit.normalLevels || []).every((level) => isCompleted(user, level.id));
    const renderNpcNode = (pin) => {
        const availability = isNpcAvailable(pin, unit, user, isUnitUnlocked);
        const npcAvailable = availability.available;
        const npcCompleted = isNpcCompleted(pin);
        return <button type="button" key={pin.id} data-node-id={pin.id} className={`pharmacy-npc-node${shakingId === pin.id ? " is-shaking" : ""} ${!npcAvailable ? "locked" : npcCompleted ? "completed" : "active"}${pin.gatesMastery ? " premastery is-premastery" : ""}`} aria-disabled={!npcAvailable || undefined}
            style={{ "--node-x": `${pin.x}%`, "--node-y": `${pin.y}%`, "--mobile-x": `${pin.mobilePos?.x ?? pin.x}%`, "--mobile-y": `${pin.mobilePos?.y ?? pin.y}%`, "--node-order": pathPoints.findIndex((point) => point.pin?.id === pin.id) }} onClick={(event) => openPreview(event, { id: pin.id, pin, model: buildNpcPreviewModel({ pin, availability, completed: npcCompleted, caseDef: getNpcCaseById(pin.id), isUnitUnlocked, unitIdx }) })}
            aria-label={`${pin.name}: ${!npcAvailable ? availability.statusLabel : npcCompleted ? "Assisted · Replay" : pin.checkpointLabel}`}>
            <span className="pharmacy-station-shadow" aria-hidden="true" /><span className="pharmacy-npc-medallion">
                <span className="pharmacy-npc-node-portrait">{!npcAvailable ? <Lock size={22} strokeWidth={2} stroke="currentColor" className="pharmacy-node-lock-glyph" aria-hidden="true" /> : <NpcPortraitArt npcId={pin.id} alt="" className="pharmacy-npc-portrait-art" />}</span>
                <span className="pharmacy-checkpoint-badge">{pin.gatesMastery ? "Final Check" : pin.checkpointKey?.toUpperCase()}</span>
                {npcAvailable && npcCompleted && <AppIcon name="check-seal" className="pharmacy-npc-completed-mark" size={16} />}
            </span>
            <span className="pharmacy-npc-name-pill">{pin.name.split(" (")[0]}</span>
            <span className={`pharmacy-npc-meta-pill ${npcAvailable && !npcCompleted ? "is-reward" : ""}`}>{!npcAvailable ? availability.statusLabel : npcCompleted ? "Completed · Replay" : <><span className="quest-reward-chip">+{getNpcCaseById(pin.id)?.diamondsReward || 0}<AppIcon name="diamond" size={12} /></span> · {pin.gatesMastery ? "Final Check" : "Quick Check"}</>}</span>
        </button>;
    };

    return (
        <section className={`pharmacy-zone${classZone ? " pharmacy-class-zone" : ""}`} style={{ "--zone-accent": zone.accentColor }} aria-label={classZone ? `${classZone.title} Class Zone pharmacy learning map` : `${zone.zoneName} pharmacy learning map`}>
            <div className={`pharmacy-map-canvas ${!isUnitUnlocked ? "zone-locked" : ""}`}>
                <PharmacyZoneBackdrop zoneKey={zone.zoneKey} isLocked={!isUnitUnlocked} />
                <ThemeAmbientLayer variant="map" />
                {renderFloorPaths(pathPoints)}
                {renderFloorPaths(mobilePathPoints, true)}
                {!suppressHotspots && getZoneHotspots(zone).map((hotspot) => {
                    const desktopPos = hotspot.position || hotspot.desktopCoords || { x: hotspot.x, y: hotspot.y };
                    const mobilePos = hotspot.mobilePosition || hotspot.mobileCoords || desktopPos;
                    const selected = observation?.id === hotspot.id;
                    const labelPosClass = `${desktopPos.y < 24 ? " is-flip-below" : ""}${desktopPos.x < 18 ? " is-align-left" : desktopPos.x > 82 ? " is-align-right" : ""}`;
                    return <button key={hotspot.id} type="button" data-hotspot-id={hotspot.id} className={`pharmacy-room-hotspot${selected ? " is-selected" : ""}${labelPosClass}`} style={{ "--hotspot-x": `${desktopPos.x}%`, "--hotspot-y": `${desktopPos.y}%`, "--hotspot-mobile-x": `${mobilePos.x}%`, "--hotspot-mobile-y": `${mobilePos.y}%` }} aria-label={`Inspect ${hotspot.label}${hotspot.mobileLabel ? ` / ${hotspot.mobileLabel}` : ""}`} aria-pressed={selected} onClick={(event) => {
                        setSelectedNode(null);
                        if (selected) {
                            playNavTapSound();
                            observationAnchorRef.current = null;
                            setObservation(null);
                            setObservationPlacement(null);
                        } else {
                            playHotspotChimeSound();
                            observationAnchorRef.current = event.currentTarget;
                            const rect = event.currentTarget.getBoundingClientRect();
                            setObservation({ ...hotspot, zoneKey: zone.zoneKey, anchorRect: rect });
                        }
                    }}><AppIcon name="hotspot" size={14} /><span>{hotspot.label}</span></button>;
                })}

                {levels.map((level, index) => {
                    const pos = nodePositions[index];
                    const mastery = level.type === "unit_mastery" || level.isMasteryLevel;
                    const unlocked = classZone ? level.unlocked : isUnitUnlocked && isLevelUnlocked(level, user);
                    const done = completed[index];
                    const rawStars = Number(user?.level_stars?.[level.id]);
                    const stars = !classZone && Number.isFinite(rawStars) ? Math.min(4, Math.max(0, rawStars)) : 0;
                    const targetQuests = classZone ? [] : activeProgressionQuests.filter((quest) => quest.id.endsWith("stages_1_3") ? index < 3 && !done : quest.id.endsWith("_mastery") && stars < 4);
                    const route = classZone ? `/class/${classZone.code}/stage/${level.id}` : mastery ? `/unit/${unit.id}/mastery` : `/lesson/${level.id}`;
                    const previewData = { id: level.id, level, route, model: buildStagePreviewModel({ level, index, zone, done, stars, unlocked, isUnitUnlocked, unitIdx, needsSignOff, preMasteryNpcName: pins.find((pin) => pin.gatesMastery)?.name.split(" (")[0] }) };
                    const state = !unlocked ? "locked" : done ? "completed" : "active";
                    const nodeGlyph = done
                        ? <Check size={25} strokeWidth={2.75} stroke="currentColor" className="pharmacy-node-check-glyph" />
                        : mastery ? <AppIcon name="trophy" size={26} />
                            : <Star size={25} strokeWidth={2.2} stroke="currentColor" fill="none" className="pharmacy-node-star-glyph" />;
                    return (
                        <Fragment key={level.id}><div id={classZone ? `class-${classZone.code}-${level.id}` : level.id} data-node-id={level.id} data-before-npc={pins.some((pin) => pin.pathInsertAfterIndex === index) || undefined} tabIndex={-1} className={`pharmacy-map-node ${state}${shakingId === level.id ? " is-shaking" : ""}${done && stars === 4 ? " platinum" : ""} ${mastery ? "capstone" : ""}`} style={{ "--node-x": `${pos.x}%`, "--node-y": `${pos.y}%`, "--mobile-x": `${mobileNodePositions[index]?.x ?? pos.x}%`, "--mobile-y": `${mobileNodePositions[index]?.y ?? pos.y}%`, "--node-order": pathPoints.findIndex((point) => point.levelIndex === index), "--node-column": index % 2 + 1 }} onFocus={() => { if (!classZone) window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: level.id } })); }}>
                            <span className="pharmacy-station-shadow" aria-hidden="true" /><div className="pharmacy-node-control">
                                {unlocked ? (
                                    <Link data-onboarding-target={level.id === "level_001" ? "first-stage-node" : undefined} to={route} className="pharmacy-node-circle" onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); openPreview(event, previewData); } else onAttemptLevel?.(event, level); }} aria-label={`${done ? "Review" : "Start"} ${mastery ? "Unit Mastery" : `Stage ${index + 1}`}: ${level.title}`}>
                                        {nodeGlyph}
                                    </Link>
                                ) : (
                                    <button type="button" className="pharmacy-node-circle" aria-disabled="true" onClick={(event) => openPreview(event, previewData)} aria-label={mastery && needsSignOff ? `${level.title}: Final Check Needed with ${pins.find((pin) => pin.gatesMastery)?.name}` : `${level.title} is locked`}><Lock size={24} strokeWidth={2} stroke="currentColor" className="pharmacy-node-lock-glyph" aria-hidden="true" /></button>
                                )}
                                {targetQuests.length > 0 && <span className="pharmacy-node-quest" role="img" aria-label={`Quest: ${targetQuests.map((quest) => quest.title).join(", ")}`} title={targetQuests.map((quest) => quest.title).join(" · ")}><Compass size={13} /></span>}
                            </div>
                            <span className="pharmacy-stage-label">{mastery ? "UNIT MASTERY" : `STAGE ${index + 1}`}</span>
                            {classZone ? <><span className="pharmacy-class-stage-caption">{CLASS_MODES[classZone.drillMode]}</span><span className={done || unlocked ? "pharmacy-xp-tag" : "pharmacy-locked-label"}>{done ? `Completed · ${classState.progress[level.id].bestAccuracy}%` : unlocked ? "Ready to play" : "Locked"}</span></> : done ? <StarBadge stars={stars} /> : unlocked ? <span className="pharmacy-xp-tag">+{level.xp} XP</span> : <span className="pharmacy-locked-label">{mastery && needsSignOff ? "Check Needed" : "Locked"}</span>}
                        </div>{pins.filter((pin) => pin.pathInsertAfterIndex === index).map(renderNpcNode)}</Fragment>
                    );
                })}


            </div>
            {bottomSlot && <div className="pharmacy-mobile-zone-footer">{bottomSlot}</div>}
            {selectedNode && <NodePreviewPopover key={selectedNode.id} model={selectedNode.model} anchorElement={selectedNode.anchorElement} anchorRect={selectedNode.anchorRect} route={selectedNode.route} firstStage={selectedNode.level?.id === "level_001"} onDismiss={dismissPreview} onStart={(event) => {
                playNavTapSound(); setSelectedNode(null);
                if (selectedNode.level) { const level = selectedNode.level; onAttemptLevel?.(event, level); }
                else { const pin = selectedNode.pin; onSelectNpc?.(pin); }
            }} />}
            {observation && !suppressHotspots && (() => {
                const bubble = <aside ref={observationRef} data-hotspot-tooltip data-side={observationPlacement?.side || "above"} className={`pharmacy-hotspot-bubble is-anchored side-${observationPlacement?.side || "above"}`} style={observationPlacement ? { left: observationPlacement.left, top: observationPlacement.top, width: observationPlacement.width, maxHeight: observationPlacement.maxHeight, "--caret-x": `${observationPlacement.caretX}px` } : undefined} role="status">
                    <span className="pharmacy-hotspot-caret" aria-hidden="true" />
                    <img src={getPillyAsset("thinking")} alt="Pilly" />
                    <div><strong><span className="hotspot-desktop-copy">{observation.label}</span><span className="hotspot-mobile-copy">{observation.mobileLabel || observation.label}</span></strong><p><span className="hotspot-desktop-copy">{observation.observation}</span><span className="hotspot-mobile-copy">{observation.mobileObservation || observation.observation}</span></p></div>
                    <button type="button" onClick={() => { playNavTapSound(); observationAnchorRef.current = null; setObservation(null); setObservationPlacement(null); }} aria-label="Close observation"><X size={15} /></button>
                </aside>;
                return typeof document === "undefined" ? bubble : createPortal(bubble, document.body);
            })()}
        </section>
    );
}
