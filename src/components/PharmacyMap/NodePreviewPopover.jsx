import AppIcon from "../icons/AppIcon.jsx";
import RewardChips from "../icons/RewardChips.jsx";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { X } from "lucide-react";
import NpcPortraitArt from "../VNDialogue/NpcPortraitArt.jsx";
import "./NodePreviewPopover.css";
import { getPairPreviewEnabled, savePairPreviewEnabled, pairPreviewLaunchRoute } from "../../services/pairPreviewService.js";

/* eslint-disable react-refresh/only-export-components -- Pure SSR-tested preview/placement API. */
export function computePopoverPlacement({ anchorRect = {}, containerRect = {}, popoverWidth = 290, popoverHeight = 230, viewportWidth = 360, viewportHeight = 800, bottomClearance = 100, topClearance = viewportWidth <= 768 ? 64 : 16, edgeMargin = 16, preferSide = "below" } = {}) {
    const margin = Math.max(12, edgeMargin);
    const width = Math.max(0, Math.min(popoverWidth, viewportWidth - margin * 2));
    const maxBottom = Math.max(topClearance + 24, viewportHeight - Math.max(16, bottomClearance));
    const height = Math.min(popoverHeight, Math.max(0, maxBottom - topClearance));
    const anchorTop = anchorRect.top ?? containerRect.top ?? 0;
    const anchorBottom = anchorRect.bottom ?? (anchorTop + (anchorRect.height || 0));
    const center = (anchorRect.left ?? containerRect.left ?? 0) + (anchorRect.width || 0) / 2;
    const left = Math.max(margin, Math.min(center - width / 2, viewportWidth - width - margin));
    const belowTop = anchorBottom + 12;
    const aboveTop = anchorTop - height - 12;
    const fitsBelow = belowTop + height <= maxBottom;
    const fitsAbove = aboveTop >= topClearance;
    const side = preferSide === "above"
        ? (fitsAbove ? "above" : fitsBelow ? "below" : (maxBottom - belowTop >= anchorTop - topClearance ? "below" : "above"))
        : (fitsBelow ? "below" : fitsAbove ? "above" : (anchorTop - topClearance >= maxBottom - belowTop ? "above" : "below"));
    const rawTop = side === "below" ? belowTop : aboveTop;
    const top = Math.max(topClearance, Math.min(rawTop, maxBottom - height));
    return { left, top, width, side, caretX: Math.max(Math.min(22, width / 2), Math.min(center - left, width - 22)), maxHeight: Math.max(0, maxBottom - topClearance) };
}
export function buildStagePreviewModel({ level = {}, index = 0, zone, done = false, stars = 0, unlocked = false, isUnitUnlocked = true, unitIdx = 0, needsSignOff = false, preMasteryNpcName = "the checkpoint NPC" } = {}) {
    const mastery = level.type === "unit_mastery" || level.isMasteryLevel;
    if (!isUnitUnlocked || !unlocked) return { kind: "locked", title: "Locked", message: !isUnitUnlocked ? `Earn 24/24 ★ Platinum in Zone ${unitIdx} first` : mastery && needsSignOff ? `Complete ${preMasteryNpcName}’s Final Check first` : index > 0 ? `Complete Stage ${index} first` : "Complete the previous stage first" };
    const rating = Number.isFinite(Number(stars)) ? Math.min(4, Math.max(0, Math.trunc(Number(stars)))) : 0;
    const types = (level.questions || []).map((question) => question.type);
    const focusTag = mastery ? "Final Zone Mastery" : types.includes("dispensing_defense") ? "Label Check Practice" : types.includes("tall_man") ? "Tall Man Lettering" : types.includes("sound_alike") ? "Sound-Alike Practice" : types.includes("matching") ? "Pair Matching" : zone?.npcPin?.challengeMode || "Look-Alike Practice";
    const fullXp = level.xp || (mastery ? 25 : 15);
    return { kind: "stage", stageTag: mastery ? "UNIT MASTERY" : `STAGE ${index + 1}`, title: level.title, stars: rating, isPlatinum: rating === 4, done: Boolean(done), focusTag,
        ctaLabel: !done ? `START +${fullXp} XP` : rating < 4 ? `PRACTICE FOR PLATINUM +${Math.max(5, Math.round(fullXp * .5))} XP` : `REPLAY PLATINUM +${Math.min(5, Math.max(3, Math.round(fullXp * .25)))} XP` };
}
export function buildNpcPreviewModel({ pin = {}, availability = {}, completed = false, caseDef, isUnitUnlocked = true, unitIdx = 0 } = {}) {
    if (!isUnitUnlocked || !availability.available) return { kind: "locked", title: "Locked", message: !isUnitUnlocked ? `Earn 24/24 ★ Platinum in Zone ${unitIdx} first` : availability.requiredStageNumber ? `Complete Stage ${availability.requiredStageNumber} first` : availability.statusLabel };
    const npcFirstName = (pin.name || "NPC").split(" (")[0];
    return { kind: "npc", npcId: pin.id, checkpointTag: pin.gatesMastery ? "FINAL CHECK" : `CHECKPOINT ${pin.checkpointKey?.toUpperCase()}`, title: pin.sceneTitle || pin.checkpointLabel, npcFirstName, challengeMode: pin.challengeMode,
        completed, diamondsReward: caseDef?.diamondsReward || 20, xpReward: caseDef?.xpReward || 20,
        rewardText: completed ? "Completed ✓ · Practice Replay" : `+${caseDef?.diamondsReward || 20} 💎 · +${caseDef?.xpReward || 20} XP`, ctaLabel: completed ? "REPLAY CHECK →" : `TALK TO ${npcFirstName.toUpperCase()} →` };
}
export default function NodePreviewPopover({ model, anchorElement, anchorRect, route, firstStage = false, onStart, onDismiss }) {
    const [pairPreview, setPairPreview] = useState(() => getPairPreviewEnabled(route));
    const ref = useRef(null), ctaRef = useRef(null);
    const [placement, setPlacement] = useState(() => computePopoverPlacement({ anchorRect, popoverWidth: model?.kind === "locked" ? 240 : 290 }));
    useEffect(() => {
        if (!model) return;
        const update = () => {
            const rect = anchorElement?.getBoundingClientRect() || anchorRect;
            const objective = (document.querySelector(".learn-bottom-dock") || document.querySelector(".learn-objective-bar"))?.getBoundingClientRect();
            const mobileNav = document.querySelector(".mobile-bottom-nav")?.getBoundingClientRect();
            const reserved = [objective, mobileNav].filter((r) => r && r.width > 0 && r.height > 0 && r.top > 0).map((r) => window.innerHeight - r.top + 12);
            setPlacement(computePopoverPlacement({ anchorRect: rect, popoverWidth: model.kind === "locked" ? 240 : 290, popoverHeight: ref.current?.offsetHeight || 230, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight, bottomClearance: Math.max(window.innerWidth <= 768 ? 150 : 100, ...reserved) }));
        };
        update();
        const frame = requestAnimationFrame(() => ctaRef.current?.focus({ preventScroll: true }));
        const outside = (event) => { if (event.target?.closest?.(".pharmacy-node-circle, .pharmacy-npc-node")) return; if (!ref.current?.contains(event.target) && !anchorElement?.contains(event.target)) onDismiss?.(); };
        const escape = (event) => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onDismiss?.(); anchorElement?.focus({ preventScroll: true }); } };
        document.addEventListener("pointerdown", outside); window.addEventListener("keydown", escape); window.addEventListener("resize", update); window.addEventListener("scroll", update, true);
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null; if (ref.current) observer?.observe(ref.current);
        const dock = document.querySelector(".learn-bottom-dock") || document.querySelector(".learn-objective-bar");
        if (dock) observer?.observe(dock);
        const timer = model.kind === "locked" ? setTimeout(() => onDismiss?.(), 3500) : null;
        return () => { cancelAnimationFrame(frame); clearTimeout(timer); observer?.disconnect(); document.removeEventListener("pointerdown", outside); window.removeEventListener("keydown", escape); window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
    }, [anchorElement, anchorRect, model, onDismiss]);
    if (!model) return null;
    const content = <aside ref={ref} data-node-preview data-pilly-dialogue role="dialog" aria-label={model.kind === "locked" ? "Locked node" : model.kind === "npc" ? "NPC Preview" : "Stage Preview"} className={`node-preview-popover ${model.kind === "locked" ? "is-locked" : ""} side-${placement.side}`} style={{ left: placement.left, top: placement.top, width: placement.width, maxHeight: placement.maxHeight, "--popover-max-height": `${placement.maxHeight}px`, "--caret-x": `${placement.caretX}px` }}>
        <span className="node-popover-caret" aria-hidden="true" /><button type="button" className="node-popover-dismiss" aria-label="Close preview" onClick={onDismiss}><X size={14} /></button>
        <div className="node-popover-content">{model.kind === "locked" ? <p className="node-popover-lock"><AppIcon name="lock" size={14} />{model.message}</p> : <>
            <span className="node-popover-tag">{model.stageTag || model.checkpointTag}</span>
            {model.kind === "npc" && <div className="node-popover-npc"><NpcPortraitArt npcId={model.npcId} alt={model.npcFirstName} /><strong>{model.npcFirstName}</strong></div>}
            <h3>{model.title}</h3><p>{model.focusTag || model.challengeMode}</p>
            <div className="node-popover-stage-options">{model.kind === "stage" ? <div className={`node-popover-stars ${model.isPlatinum ? "is-platinum" : ""}`} aria-label={model.isPlatinum ? "3-Star Platinum" : `${Math.min(3, model.stars)}/3 stars`}>{[0, 1, 2].map((i) => <AppIcon key={i} name="star" size={15} tone={model.isPlatinum ? "platinum" : "gold"} filled={model.isPlatinum || i < model.stars} />)}</div> : <p className="node-popover-reward">{model.completed ? <span className="node-popover-assisted"><AppIcon name="check-seal" size={14} /> Assisted · Practice Replay</span> : <RewardChips diamonds={model.diamondsReward} xp={model.xpReward} />}</p>}
            {model.kind === "stage" && <label className="node-pair-preview-toggle"><span>Pair Preview<small>2-pair chunks</small></span><input type="checkbox" role="switch" checked={pairPreview} onChange={event => { const enabled = event.target.checked; setPairPreview(enabled); savePairPreviewEnabled(route, enabled); }} /><span className="node-pair-preview-state" aria-hidden="true">{pairPreview ? "ON" : "OFF"}</span></label>}</div>
            {route ? <Link ref={ctaRef} to={model.kind === "stage" ? pairPreviewLaunchRoute(route, pairPreview) : route} className="duo-button duo-button-primary node-popover-cta" data-onboarding-target={firstStage ? "first-stage-start-cta" : undefined} onClick={onStart}>{model.ctaLabel}</Link> : <button ref={ctaRef} type="button" className="duo-button duo-button-primary node-popover-cta" onClick={onStart}>{model.ctaLabel}</button>}
        </>}</div>
    </aside>;
    return typeof document === "undefined" ? content : createPortal(content, document.body);
}
