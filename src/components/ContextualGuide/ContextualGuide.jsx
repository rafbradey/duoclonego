import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getSpotlightGeometry, resolveOnboardingTarget } from "../../services/pillyService.js";
import { markGuideSeen } from "../../services/userService.js";
import PillyDialogueBox from "../PillyDialogue/PillyDialogueBox.jsx";
import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";
import "./ContextualGuide.css";

export default function ContextualGuide({ guideId, steps = [], onComplete, onStepChange, badgePrefix = "Step", persistOnFinish = true, allowSkip = false }) {
    const [index, setIndex] = useState(0);
    const [spotlight, setSpotlight] = useState(null);
    const finishing = useRef(false);
    const onCompleteRef = useRef(onComplete);
    const onStepChangeRef = useRef(onStepChange);
    useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
    useEffect(() => { onStepChangeRef.current = onStepChange; }, [onStepChange]);
    const [completed, setCompleted] = useState(false);
    const [floating, setFloating] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const modalOpen = useGuideModalOpen();
    const step = steps[index];
    const finish = useCallback(() => {
        if (finishing.current) return;
        finishing.current = true;
        // Release the spotlight immediately so the final target can open its preview.
        setCompleted(true);
        Promise.resolve(persistOnFinish ? markGuideSeen(guideId) : null).then(() => {
            onCompleteRef.current?.();
        }).catch((error) => { finishing.current = false; setCompleted(false); console.error("Could not save guide:", error); });
    }, [guideId, persistOnFinish]);

    useEffect(() => { if (step && !modalOpen && !completed) onStepChangeRef.current?.(index, step); }, [index, step, modalOpen, completed]);

    useEffect(() => {
        if (!step || modalOpen || completed) return;
        let frame;
        let advanceFrame;
        let scrollTimer;
        let target;
        let lastSnapshot = "";
        let pendingClick = false;
        let fallbackActive = false;
        let missingSince = null;
        const transitionFrame = requestAnimationFrame(() => setTransitioning(true));
        const transitionTimer = setTimeout(() => setTransitioning(false), 280);
        const floatingTimer = setTimeout(() => {
            if (!target && step.allowFloatingFallback) { fallbackActive = true; setFloating(step.id); }
        }, 250);
        const invalidate = () => { lastSnapshot = ""; setTransitioning(false); };
        const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(invalidate) : null;
        const mutationObserver = new MutationObserver(() => { if (target && !target.isConnected) target = null; });
        mutationObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
        window.addEventListener("resize", invalidate);
        window.addEventListener("scroll", invalidate, true);
        const advance = () => {
            if (pendingClick || finishing.current) return;
            pendingClick = true;
            if (index === steps.length - 1) finish();
            else advanceFrame = requestAnimationFrame(() => setIndex((previous) => previous + 1));
        };
        const track = () => {
            const next = resolveOnboardingTarget(step);
            if (!next) {
                missingSince ??= performance.now();
                if (step.allowFloatingFallback && !fallbackActive && performance.now() - missingSince >= 250) {
                    fallbackActive = true;
                    setFloating(step.id);
                }
            } else missingSince = null;
            if (next !== target) {
                resizeObserver?.disconnect();
                target = next;
                if (target) { fallbackActive = false; setFloating(false); }
                if (target) resizeObserver?.observe(target);
                target?.scrollIntoView({ block: target.getBoundingClientRect().height > window.innerHeight * .45 ? "start" : "center", inline: "nearest", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
                clearTimeout(scrollTimer);
                if (target) scrollTimer = setTimeout(invalidate, 320);
            }
            const rect = target?.getBoundingClientRect();
            const isTallBlock = rect && rect.height > window.innerHeight * 0.45;
            const candidateRect = isTallBlock
                ? { left: rect.left, right: rect.right, top: Math.max(70, rect.top), bottom: Math.min(window.innerHeight - 120, Math.max(70, rect.top) + window.innerHeight * 0.34) }
                : rect;
            const visualRect = candidateRect
                ? {
                    left: Math.max(0, Math.min(window.innerWidth, candidateRect.left)),
                    right: Math.max(0, Math.min(window.innerWidth, candidateRect.right)),
                    top: Math.max(0, Math.min(window.innerHeight, candidateRect.top)),
                    bottom: Math.max(0, Math.min(window.innerHeight, candidateRect.bottom))
                }
                : null;
            if (visualRect) { visualRect.width = visualRect.right - visualRect.left; visualRect.height = visualRect.bottom - visualRect.top; }
            const geometry = visualRect ? getSpotlightGeometry(visualRect, window.innerWidth, window.innerHeight, 6) : null;
            if (geometry) {
                const footerRect = document.querySelector(".lesson-runner-footer")?.getBoundingClientRect();
                const footerClearance = footerRect && footerRect.height > 0 ? Math.ceil(footerRect.height) + 12 : 0;
                geometry.footerClearance = footerClearance;
                if (geometry.dialoguePosition === "bottom") {
                    const bottomInset = footerClearance > 0 ? footerClearance : 20;
                    const roomBelow = window.innerHeight - geometry.bottom - bottomInset - 16;
                    const roomAbove = geometry.top - (window.innerWidth <= 768 ? 64 : 16);
                    if (roomBelow < 165 && roomAbove > roomBelow) {
                        geometry.dialoguePosition = "top";
                    }
                }
            }
            const snapshot = JSON.stringify(geometry);
            if (snapshot !== lastSnapshot) {
                lastSnapshot = snapshot;
                setSpotlight(geometry ? { ...geometry, stepId: step.id } : null);
            }
            frame = requestAnimationFrame(track);
        };
        const allowed = (node) => node instanceof Element && (node.closest("[data-pilly-dialogue]") || (step.requireTargetClick && target?.contains(node)));
        const blockOutside = (event) => {
            if (!target && !fallbackActive) return; // Release controls while a missing target is resolving.
            if (!allowed(event.target)) {
                event.preventDefault();
                event.stopImmediatePropagation();
            } else if (event.type === "click" && step.requireTargetClick && target?.contains(event.target)) advance();
        };
        const focusables = () => [...document.querySelectorAll("[data-pilly-dialogue] button, [data-pilly-dialogue] [tabindex='0']"), ...(step.requireTargetClick && target ? [target] : [])];
        const keyboard = (event) => {
            if (event.key === "Escape" && allowSkip) { event.preventDefault(); event.stopImmediatePropagation(); finish(); return; }
            if (!target && !fallbackActive) return;
            if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); }
            if (event.key === "Tab") {
                const nodes = focusables();
                const current = nodes.indexOf(document.activeElement);
                event.preventDefault();
                const next = current < 0 ? (event.shiftKey ? nodes.length - 1 : 0) : (current + (event.shiftKey ? -1 : 1) + nodes.length) % nodes.length;
                nodes[next]?.focus({ preventScroll: true });
            }
        };
        const focus = (event) => {
            if ((target || fallbackActive) && !allowed(event.target)) focusables()[0]?.focus({ preventScroll: true });
        };
        const events = ["pointerdown", "mousedown", "touchstart", "click", "auxclick", "contextmenu"];
        events.forEach((name) => document.addEventListener(name, blockOutside, { capture: true, passive: false }));
        document.addEventListener("keydown", keyboard, true);
        document.addEventListener("focusin", focus, true);
        // RAF tracks scrolling, resizing, transforms, and responsive target replacement every frame.
        frame = requestAnimationFrame(track);
        return () => {
            cancelAnimationFrame(frame);
            cancelAnimationFrame(transitionFrame);
            clearTimeout(transitionTimer);
            clearTimeout(floatingTimer);
            clearTimeout(scrollTimer);
            cancelAnimationFrame(advanceFrame);
            resizeObserver?.disconnect();
            mutationObserver.disconnect();
            window.removeEventListener("resize", invalidate);
            window.removeEventListener("scroll", invalidate, true);
            events.forEach((name) => document.removeEventListener(name, blockOutside, true));
            document.removeEventListener("keydown", keyboard, true);
            document.removeEventListener("focusin", focus, true);
        };
    }, [step, index, steps.length, finish, modalOpen, completed, allowSkip]);

    if (!step || completed || modalOpen) return null;
    const isFloating = (!spotlight || spotlight.stepId !== step.id) && (floating === step.id || (typeof document === "undefined" && step.allowFloatingFallback));
    if (isFloating) {
        const fallback = <div data-contextual-guide={guideId} className="contextual-guide-floating"><div className="onboarding-scrim contextual-guide-backdrop" /><PillyDialogueBox allowSkip={allowSkip} onSkip={finish} key={step.id} lines={step.lines} badgeText={badgePrefix} position="center" onComplete={() => index === steps.length - 1 ? finish() : setIndex((previous) => previous + 1)} /></div>;
        return typeof document === "undefined" ? fallback : createPortal(fallback, document.body);
    }
    if (!spotlight) return null;
    const { left, right, top, bottom, width, height, dialoguePosition, footerClearance = 0 } = spotlight;
    const bottomInset = footerClearance > 0 ? footerClearance : 20;
    const available = dialoguePosition === "top" ? top - 20 : window.innerHeight - bottom - (footerClearance > 0 ? bottomInset + 16 : 90);
    const dialogueStyle = {
        maxHeight: `${Math.max(48, available)}px`,
        ...(dialoguePosition === "bottom" && footerClearance > 0 ? { bottom: `${bottomInset}px` } : {})
    };
    const content = <div data-contextual-guide={guideId} className={transitioning ? "spotlight-transitioning" : ""}>
        <div className="onboarding-scrim" style={{ top: 0, left: 0, right: 0, height: top }} />
        <div className="onboarding-scrim" style={{ top: bottom, bottom: 0, left: 0, right: 0 }} />
        <div className="onboarding-scrim" style={{ top, left: 0, width: left, height }} />
        <div className="onboarding-scrim" style={{ top, left: right, right: 0, height }} />
        {!step.requireTargetClick && <div className="onboarding-cutout-blocker" style={{ top, left, width, height }} />}
        <div className="onboarding-highlight" style={{ top, left, width, height }} />
        <div className={`onboarding-arrow ${top > 64 ? "points-down" : "points-up"}`} style={{ left: left + width / 2, top: top > 64 ? top - 48 : bottom + 4 }} aria-hidden="true">{top > 64 ? "↓" : "↑"}</div>
        {spotlight.stepId === step.id && <PillyDialogueBox allowSkip={allowSkip} onSkip={finish} key={step.id} lines={step.lines} badgeText={`${badgePrefix} ${index + 1} of ${steps.length}`} actionPrompt={step.actionPrompt} hideContinueButton={step.requireTargetClick} position={dialoguePosition} style={dialogueStyle} onComplete={() => index === steps.length - 1 ? finish() : setIndex((previous) => previous + 1)} />}
    </div>;
    return createPortal(content, document.body);
}
