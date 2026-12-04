import VNDialogueBox from "../../components/VNDialogue/VNDialogueBox.jsx";
import { NPC_GUIDE_STAGE_CAST, NPC_GUIDE_WELCOME_LINES } from "../../data/trialStageData.js";
import IconText from "../../components/icons/IconText.jsx";
import AppIcon from "../../components/icons/AppIcon.jsx";
import { publishActiveZone } from "../../services/zoneRouteService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { getUnits } from "../../services/unitService.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../../services/lessonService.js";
import { getCurrentUser, markNarrativeBeatSeen, markGuideSeen } from "../../services/userService.js";
import { isNpcAvailable } from "../../services/npcService.js";
import { getCurrentZoneObjective } from "../../services/mapObjectiveService.js";
import { getProgressionQuests } from "../../services/questService.js";
import { PHARMACY_ZONES, getZoneByUnitId, getZoneNpcPins } from "../../data/pharmacyZones.js";
import { useLocalToday } from "../../hooks/useLocalToday.js";
import PharmacyMap from "../../components/PharmacyMap/PharmacyMap.jsx";
import NpcEncounterModal from "../../components/PharmacyMap/NpcEncounterModal.jsx";
import GuidebookModal from "../../components/GuidebookModal/GuidebookModal.jsx";
import UnitDescriptionModal from "../../components/UnitDescriptionModal/UnitDescriptionModal.jsx";
import OutOfHeartsModal from "../../components/OutOfHeartsModal/OutOfHeartsModal.jsx";
import OnboardingTour from "../../components/OnboardingTour/OnboardingTour.jsx";
import PillyDialogueBox from "../../components/PillyDialogue/PillyDialogueBox.jsx";
import { shouldStartOnboarding, shouldStartNpcWelcomeGuide, getPendingNarrativeBeat } from "../../services/pillyService.js";
import { ZONE_NARRATIVE_BEATS } from "../../data/pillyScripts.js";
import "./Learn.css";

function completed(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function Learn() {
    const location = useLocation();
    const navigate = useNavigate();
    useLocalToday();
    const [npcGuideManualOpen, setNpcGuideManualOpen] = useState(false);
    const [npcGuideDismissed, setNpcGuideDismissed] = useState(false);
    const [isNodePreviewOpen, setIsNodePreviewOpen] = useState(false);
    const [onboardingStepId, setOnboardingStepId] = useState(null);
    const [isZoneMenuOpen, setIsZoneMenuOpen] = useState(false);
    const consumedNpcHash = useRef("");
    const zoneMenuRef = useRef(null);
    const zoneButtonRef = useRef(null);
    const [layoutOverlayOpen, setLayoutOverlayOpen] = useState(false);
    const [replay, setReplay] = useState(null);
    const [dismissed, setDismissed] = useState({ userId: null, ids: [] });
    const [units, setUnits] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedZoneIdx, setSelectedZoneIdx] = useState(null);
    const [selectedUnitForModal, setSelectedUnitForModal] = useState(null);
    const [selectedNpc, setSelectedNpc] = useState(null);
    const [guidebookState, setGuidebookState] = useState({ isOpen: false, levelId: 1, levelTitle: "Level 1" });
    const [remediationModal, setRemediationModal] = useState({ isOpen: false, title: "" });

    useEffect(() => {
        const handleOverlay = (event) => setLayoutOverlayOpen(Boolean(event.detail?.open));
        window.addEventListener("duoclongo:layout-overlay", handleOverlay);
        return () => window.removeEventListener("duoclongo:layout-overlay", handleOverlay);
    }, []);

    useEffect(() => {
        let mounted = true;
        let receivedUpdate = false;
        const handleUserUpdated = (event) => {
            receivedUpdate = true;
            setUser(event.detail?.user || null);
            if (!event.detail?.user?.has_completed_onboarding) {
                setDismissed({ userId: null, ids: [] });
                setReplay(null);
            }
        };
        window.addEventListener("duoclongo:user-updated", handleUserUpdated);
        async function load() {
            try {
                const [unitsData, userData] = await Promise.all([getUnits(), getCurrentUser()]);
                if (mounted) {
                    setUnits(unitsData || []);
                    if (!receivedUpdate) setUser(userData);
                }
            } catch (error) {
                console.error("Failed to load pharmacy map:", error);
            } finally {
                if (mounted) setLoading(false);
            }
        }
        load();
        return () => {
            mounted = false;
            window.removeEventListener("duoclongo:user-updated", handleUserUpdated);
        };
    }, []);

    // Hash is the navigation source of truth, including browser Back/Forward.
    const targetId = location.hash.slice(1).replace(/^lesson_/, "level_");
    const npcHashId = location.hash.startsWith("#npc_") ? location.hash.slice(5) : null;
    const hashZoneIdx = units.findIndex((unit) => npcHashId
        ? getZoneNpcPins(getZoneByUnitId(unit.id)).some((pin) => pin.id === npcHashId)
        : unit.levels.some((level) => level.id === targetId));
    const nextZones = units.map((unit, index) => ({ unit, index })).filter(({ unit, index }) =>
        (index === 0 || getUnitMasteryStatus(units[index - 1], user).isUnitMastered)
        && unit.levels.some((level) => !completed(user, level.id) && isLevelUnlocked(level, user)));
    const defaultZoneIdx = nextZones.at(-1)?.index ?? 0;
    const activeZoneIdx = hashZoneIdx >= 0 ? hashZoneIdx : (selectedZoneIdx ?? defaultZoneIdx);
    const unit = units[activeZoneIdx];
    const zone = unit ? getZoneByUnitId(unit.id) : null;
    useEffect(() => {
        if (unit && user) publishActiveZone({ unitId: unit.id, ownerId: user.id });
    }, [unit, user]);
    const currentLevelId = unit?.levels.find((level) => !completed(user, level.id) && isLevelUnlocked(level, user))?.id || unit?.levels[0]?.id;

    useEffect(() => {
        const handleNavigateLevel = (event) => {
            const id = event.detail?.levelId;
            if (typeof id !== "string") return;
            const normalized = id.replace(/^lesson_/, "level_");
            if (!units.some((entry) => entry.levels.some((level) => level.id === normalized))) return;
            navigate(`/learn#${normalized}`);
            // Repeated clicks on the same hash still scroll and focus the node.
            const node = document.getElementById(normalized);
            if (node) {
                node.scrollIntoView({ behavior: "smooth", block: "center" });
                node.focus({ preventScroll: true });
            }
        };
        window.addEventListener("duoclongo:navigate-level", handleNavigateLevel);
        return () => window.removeEventListener("duoclongo:navigate-level", handleNavigateLevel);
    }, [units, navigate]);

    useEffect(() => {
        if (loading || !unit) return;
        if (npcHashId) return;
        const activeId = hashZoneIdx >= 0 ? targetId : currentLevelId;
        window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: activeId } }));
        if (hashZoneIdx < 0) return;
        const frame = requestAnimationFrame(() => {
            const node = document.getElementById(targetId);
            node?.scrollIntoView({ behavior: "smooth", block: "center" });
            node?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [loading, unit, hashZoneIdx, targetId, currentLevelId, npcHashId]);

    // NPC navigation changes only the selected preview/encounter; eligibility stays in npcService.
    useEffect(() => {
        if (!npcHashId) { consumedNpcHash.current = ""; return; }
        if (loading || consumedNpcHash.current === location.hash) return;
        const idx = units.findIndex((entry) => getZoneNpcPins(getZoneByUnitId(entry.id)).some((pin) => pin.id === npcHashId));
        if (idx < 0) return;
        const owner = units[idx];
        const pin = getZoneNpcPins(getZoneByUnitId(owner.id)).find((entry) => entry.id === npcHashId);
        const unlocked = idx === 0 || getUnitMasteryStatus(units[idx - 1], user).isUnitMastered;
        const frame = requestAnimationFrame(() => {
            consumedNpcHash.current = location.hash;
            setSelectedZoneIdx(idx);
            setReplay(null);
            const available = isNpcAvailable(pin, owner, user, unlocked).available;
            setSelectedNpc(available ? { ...pin, unitId: owner.id } : null);
            if (!available) zoneButtonRef.current?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [npcHashId, location.hash, loading, units, user]);

    useEffect(() => {
        const navigateNpc = (event) => {
            const idx = units.findIndex((entry) => entry.id === event.detail?.unitId);
            if (idx < 0) return;
            const owner = units[idx];
            const pin = getZoneNpcPins(getZoneByUnitId(owner.id)).find((entry) => entry.id === event.detail?.npcId);
            if (!pin) return;
            const unlocked = idx === 0 || getUnitMasteryStatus(units[idx - 1], user).isUnitMastered;
            setSelectedZoneIdx(idx);
            setReplay(null);
            setSelectedNpc(event.detail?.openEncounter && isNpcAvailable(pin, owner, user, unlocked).available ? { ...pin, unitId: owner.id } : null);
            navigate({ pathname: "/learn", search: location.search, hash: "" });
        };
        window.addEventListener("duoclongo:navigate-npc", navigateNpc);
        return () => window.removeEventListener("duoclongo:navigate-npc", navigateNpc);
    }, [units, user, navigate, location.search]);

    const selectZone = (index) => {
        playNavTapSound();
        setReplay(null);
        setIsZoneMenuOpen(false);
        setSelectedZoneIdx(index);
        setSelectedNpc(null);
        navigate({ pathname: "/learn", search: location.search, hash: "" });
    };
    const handleAttemptLevel = (event, level) => {
        if ((user?.hearts ?? 5) <= 0) {
            event.preventDefault();
            setRemediationModal({ isOpen: true, title: level.title });
        }
    };
    const unitMastery = unit ? getUnitMasteryStatus(unit, user) : null;
    const prevUnitMastery = activeZoneIdx > 0 ? getUnitMasteryStatus(units[activeZoneIdx - 1], user) : null;
    const isUnitUnlocked = activeZoneIdx === 0 || Boolean(prevUnitMastery?.isUnitMastered);
    // Reevaluate with profile updates and the local calendar rollover used by the HUD.
    const progressionQuests = getProgressionQuests(user);
    const npcUnitIdx = selectedNpc ? units.findIndex((entry) => entry.id === selectedNpc.unitId) : -1;
    const npcUnit = units[npcUnitIdx];
    const npcZone = npcUnit ? getZoneByUnitId(npcUnit.id) : null;
    const npcUnitUnlocked = npcUnitIdx === 0 || (npcUnitIdx > 0 && getUnitMasteryStatus(units[npcUnitIdx - 1], user).isUnitMastered);

    const baseModalOpen = Boolean(layoutOverlayOpen || selectedNpc || selectedUnitForModal || guidebookState.isOpen || remediationModal.isOpen);
    const autoNpcGuide = !npcGuideDismissed && shouldStartNpcWelcomeGuide({ pathname: location.pathname, user, loading: loading || !unit, modalOpen: baseModalOpen });
    const npcGuideActive = Boolean(npcGuideManualOpen || autoNpcGuide);
    const modalOpen = Boolean(baseModalOpen || npcGuideActive);
    const onboardingActive = shouldStartOnboarding({ pathname: location.pathname, user, loading: loading || !unit, modalOpen: Boolean(modalOpen || npcGuideActive || (npcGuideDismissed && !user?.has_completed_onboarding)) });
    const finishNpcGuide = (startTrial = false) => {
        if (!user?.has_completed_onboarding) markGuideSeen("learn").catch((error) => console.error("Could not save orientation:", error));
        setNpcGuideManualOpen(false); setNpcGuideDismissed(true);
        if (startTrial) navigate("/lesson/trial");
    };
    const narrativeUser = user ? { ...user, seen_narrative_beats: [...(user.seen_narrative_beats || []), ...(dismissed.userId === user.id ? dismissed.ids : [])] } : null;
    const pendingBeat = getPendingNarrativeBeat({ pathname: location.pathname, user: narrativeUser, units, zone, isUnitUnlocked, loading, modalOpen: Boolean(modalOpen || isNodePreviewOpen), onboardingActive });
    const canReplay = location.pathname === "/learn" && user?.has_completed_onboarding && !modalOpen && !onboardingActive && isUnitUnlocked;
    const replayBeat = canReplay && replay?.userId === user.id && replay.zoneKey === zone?.zoneKey ? replay : null;
    const narrativeBeat = npcGuideActive ? null : replayBeat?.beat || pendingBeat;
    const dismissNarrative = () => {
        if (!narrativeBeat) return;
        const beatId = narrativeBeat.beatId;
        setDismissed((previous) => ({ userId: user.id, ids: [...(previous.userId === user.id ? previous.ids : []), beatId] }));
        setReplay(null);
        markNarrativeBeatSeen(beatId).catch((error) => console.error("Could not save briefing:", error));
    };

    const onboardingNeedsZoneMenu = onboardingActive && (onboardingStepId === "onb_inspect_shelving" || onboardingStepId === "onb_return_storage");
    const zoneMenuOpen = (onboardingActive || isZoneMenuOpen) && (!onboardingActive || onboardingNeedsZoneMenu);
    useEffect(() => {
        if (!isZoneMenuOpen || onboardingActive) return;
        const closeOutside = (event) => { if (!zoneMenuRef.current?.contains(event.target)) setIsZoneMenuOpen(false); };
        const closeOnEscape = (event) => { if (event.key === "Escape" && !event.defaultPrevented) { setIsZoneMenuOpen(false); zoneButtonRef.current?.focus(); } };
        window.addEventListener("pointerdown", closeOutside);
        window.addEventListener("keydown", closeOnEscape);
        return () => { window.removeEventListener("pointerdown", closeOutside); window.removeEventListener("keydown", closeOnEscape); };
    }, [isZoneMenuOpen, onboardingActive]);
    const objective = getCurrentZoneObjective({ unit, unitIdx: activeZoneIdx, zone, user, isUnitUnlocked, allUnits: units });
    const zoneSelector = zone && <nav ref={zoneMenuRef} className="learn-zone-selector" aria-label="Pharmacy zones">
        <button type="button" className="learn-zone-step" aria-label="Previous Zone" disabled={activeZoneIdx === 0} onClick={() => selectZone(activeZoneIdx - 1)}><ArrowLeft size={13} /></button>
        <button ref={zoneButtonRef} type="button" data-onboarding-target="zone-selector" className={`pharmacy-mastery-pill ${unitMastery.isUnitMastered ? "platinum" : ""}`} aria-expanded={zoneMenuOpen} aria-haspopup="menu" aria-controls="learn-zone-menu" onClick={() => { playNavTapSound(); setIsZoneMenuOpen((open) => !open); }}>
            <span>Zone {zone.unitNumber}: {zone.zoneName} · {unitMastery.earnedStars}/{unitMastery.maxStars} <AppIcon name="star" size={12} tone={unitMastery.isUnitMastered ? "platinum" : "gold"} filled /> Platinum</span><ChevronDown size={14} />
        </button>
        <button type="button" className="learn-zone-step" aria-label="Next Zone" disabled={activeZoneIdx === PHARMACY_ZONES.length - 1} onClick={() => selectZone(activeZoneIdx + 1)}><ArrowRight size={13} /></button>
        {zoneMenuOpen && <div id="learn-zone-menu" className="learn-zone-menu" role="menu" aria-label="Choose pharmacy zone">
            {PHARMACY_ZONES.map((entry, index) => {
                const mastery = getUnitMasteryStatus(units[index], user);
                const unlocked = index === 0 || getUnitMasteryStatus(units[index - 1], user).isUnitMastered;
                return <button role="menuitem" data-onboarding-target={`zone-tab-${entry.unitNumber}`} key={entry.unitId} type="button" onClick={() => selectZone(index)} aria-current={index === activeZoneIdx ? "location" : undefined} className={`learn-zone-tab ${index === activeZoneIdx ? "selected" : ""}`} style={{ "--zone-accent": entry.accentColor }}>
                    <span className="learn-zone-color-dot" /><span className="learn-zone-tab-name">{entry.unitNumber}. {entry.zoneName}</span>
                    {mastery.isUnitMastered ? <AppIcon name="check-seal" size={15} className="learn-zone-platinum" /> : !unlocked ? <AppIcon name="lock" size={14} aria-label="Locked zone preview" /> : null}
                    <span className="learn-zone-tab-stars">{mastery.earnedStars}/{mastery.maxStars || 24} <AppIcon name="star" size={12} tone={mastery.isUnitMastered ? "platinum" : "gold"} filled /></span>
                </button>;
            })}
        </div>}
    </nav>;

    return (
        <div className="learn-layout learn-adventure">
            {loading ? <p className="learn-loading">Loading pharmacy map…</p> : unit && zone ? <>
                <div key={zone.zoneKey} className="ui-zone-enter"><PharmacyMap unit={unit} unitIdx={activeZoneIdx} zone={zone} user={user} isUnitUnlocked={isUnitUnlocked} unitMastery={unitMastery} prevUnitMastery={prevUnitMastery}
                    activeProgressionQuests={progressionQuests.filter((quest) => zone.progressionQuestIds.includes(quest.id) && !quest.isClaimed)}
                    onPreviewOpenChange={setIsNodePreviewOpen} zoneSelectorSlot={zoneSelector} hotspotsDisabled={Boolean(modalOpen || onboardingActive || narrativeBeat)}
                    onAttemptLevel={handleAttemptLevel} onOpenOverview={() => setSelectedUnitForModal(unit)}
                    onOpenGuidebook={() => setGuidebookState({ isOpen: true, levelId: zone.unitNumber, levelTitle: unit.description || unit.title })}
                    onOpenBriefing={() => { if (canReplay) setReplay({ userId: user.id, zoneKey: zone.zoneKey, beat: ZONE_NARRATIVE_BEATS[zone.zoneKey], key: Date.now() }); }}
                    onSelectNpc={(pin) => setSelectedNpc({ ...pin, unitId: unit.id })} /></div>
                {objective && <aside className="learn-objective-bar" aria-label="Current Objective">
                    <div className="learn-objective-copy"><span className="learn-objective-label">Current Objective</span><strong>{objective.badge}</strong><p><IconText>{objective.title}</IconText></p></div>
                    {objective.route ? <Link className="duo-button duo-button-primary" to={objective.route} onClick={(event) => { playNavTapSound(); if (objective.kind === "stage") handleAttemptLevel(event, objective.level); }}>{objective.ctaLabel} <ArrowRight size={15} /></Link>
                        : <button type="button" className="duo-button duo-button-primary" onClick={() => { if (objective.kind === "npc") { playNavTapSound(); setSelectedNpc({ ...objective.pin, unitId: unit.id }); } else selectZone(objective.targetZoneIdx); }}>{objective.ctaLabel} <ArrowRight size={15} /></button>}
                </aside>}
            </> : <p className="learn-loading">The pharmacy map could not be loaded. Please refresh to try again.</p>}
            {npcGuideActive && <VNDialogueBox sceneMode stageCast={NPC_GUIDE_STAGE_CAST} lines={NPC_GUIDE_WELCOME_LINES} badgeText="INTERN ORIENTATION · SAFE TRIAL" allowSkip showLogButton onComplete={() => finishNpcGuide(true)} onSkip={() => finishNpcGuide()} onClose={() => finishNpcGuide()} topSlot={({ lineIndex, totalLines }) => lineIndex === totalLines - 1 ? <div className="npc-guide-trial-actions"><button type="button" className="duo-button duo-button-primary" onClick={() => finishNpcGuide(true)}>START TRIAL SHIFT</button><button type="button" className="duo-button duo-button-secondary" onClick={() => finishNpcGuide()}>SKIP TO MAP</button></div> : null} />}
            {onboardingActive && <OnboardingTour key={user.id} onStepChange={(_, step) => setOnboardingStepId(step?.id || null)} />}
            {narrativeBeat && <PillyDialogueBox key={`${user.id}:${narrativeBeat.beatId}:${replayBeat?.key || "automatic"}`} lines={narrativeBeat.lines} badgeText={narrativeBeat.title} allowSkip onComplete={dismissNarrative} onSkip={dismissNarrative} />}
            <GuidebookModal zone={zone} onStartNpcGuide={() => { setGuidebookState((prev) => ({ ...prev, isOpen: false })); setNpcGuideManualOpen(true); }} isOpen={guidebookState.isOpen} onClose={() => setGuidebookState((previous) => ({ ...previous, isOpen: false }))} levelId={guidebookState.levelId} levelTitle={guidebookState.levelTitle} />
            <UnitDescriptionModal isOpen={Boolean(selectedUnitForModal)} onClose={() => setSelectedUnitForModal(null)} unit={selectedUnitForModal} />
            <OutOfHeartsModal isOpen={remediationModal.isOpen} levelTitle={remediationModal.title} onClose={() => setRemediationModal({ isOpen: false, title: "" })} />
            {selectedNpc && npcZone && <NpcEncounterModal key={selectedNpc.id} npcPin={selectedNpc} zoneName={npcZone.zoneName} zoneAccent={npcZone.accentColor} onCompleted={(nextLevelId) => { if (nextLevelId && npcUnit?.levels.some((level) => level.id === nextLevelId)) requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("duoclongo:navigate-level", { detail: { levelId: nextLevelId } }))); }} unit={npcUnit} isUnitUnlocked={npcUnitUnlocked} user={user} onClose={() => setSelectedNpc(null)} />}
        </div>
    );
}

export default Learn;
