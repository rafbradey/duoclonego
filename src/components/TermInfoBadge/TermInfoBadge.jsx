import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, X } from "lucide-react";
import { findGlossaryTermsInText, lookupGlossaryEntry } from "../../data/plainEnglishGlossary.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./TermInfoBadge.css";

const TERM_OPEN_EVENT = "lasa:term-info-open";

/**
 * Reusable accessible `(i)` toggletip badge displaying plain-English definitions
 * for pharmacological, clinical, and LASA safety terms.
 */
export default function TermInfoBadge({
    term = "",
    text = "",
    terms = null,
    label = "",
    heading = "Quick Guide",
    maxTerms = 3,
    size = "sm",
    className = ""
}) {
    const badgeId = useId();
    const popoverId = `${badgeId}-popover`;
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({
        top: 12,
        left: 12,
        width: 280,
        placement: "top",
        arrowX: 24,
        ready: false
    });

    const triggerRef = useRef(null);
    const popoverRef = useRef(null);
    const hoverOpenTimerRef = useRef(null);
    const hoverCloseTimerRef = useRef(null);

    const items = useMemo(() => {
        if (Array.isArray(terms) && terms.length > 0) {
            return terms.slice(0, maxTerms);
        }
        if (term) {
            const single = lookupGlossaryEntry(term);
            if (single) return [single];
        }
        if (text) {
            return findGlossaryTermsInText(text, maxTerms);
        }
        return [];
    }, [terms, term, text, maxTerms]);

    const clearHoverTimers = useCallback(() => {
        if (hoverOpenTimerRef.current) {
            window.clearTimeout(hoverOpenTimerRef.current);
            hoverOpenTimerRef.current = null;
        }
        if (hoverCloseTimerRef.current) {
            window.clearTimeout(hoverCloseTimerRef.current);
            hoverCloseTimerRef.current = null;
        }
    }, []);

    const openPopover = useCallback(() => {
        clearHoverTimers();
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent(TERM_OPEN_EVENT, { detail: { id: badgeId } }));
        }
        setOpen(true);
    }, [badgeId, clearHoverTimers]);

    const closePopover = useCallback(() => {
        clearHoverTimers();
        setOpen(false);
    }, [clearHoverTimers]);

    const updatePosition = useCallback(() => {
        if (!open || !triggerRef.current || typeof window === "undefined") return;
        const margin = 12;
        const gap = 8;
        const vw = window.innerWidth || document.documentElement.clientWidth || 390;
        const vh = window.innerHeight || document.documentElement.clientHeight || 844;
        const maxWidth = Math.max(200, Math.min(310, vw - margin * 2));

        const rect = triggerRef.current.getBoundingClientRect();
        const popEl = popoverRef.current;
        const popWidth = Math.min(maxWidth, popEl ? popEl.offsetWidth || maxWidth : maxWidth);
        const popHeight = popEl ? popEl.offsetHeight || 110 : 110;

        const spaceAbove = rect.top - margin - gap;
        const spaceBelow = vh - rect.bottom - margin - gap;
        const placement = spaceAbove >= popHeight || spaceAbove >= spaceBelow ? "top" : "bottom";

        const rawTop = placement === "top" ? rect.top - popHeight - gap : rect.bottom + gap;
        const top = Math.max(margin, Math.min(vh - popHeight - margin, rawTop));

        const triggerCenter = rect.left + rect.width / 2;
        const rawLeft = triggerCenter - popWidth / 2;
        const left = Math.max(margin, Math.min(vw - popWidth - margin, rawLeft));
        const arrowX = Math.max(16, Math.min(popWidth - 16, triggerCenter - left));

        setCoords({ top, left, width: maxWidth, placement, arrowX, ready: true });
    }, [open]);

    useLayoutEffect(() => {
        if (!open) return undefined;
        updatePosition();
        const raf = window.requestAnimationFrame(() => updatePosition());
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        return () => {
            window.cancelAnimationFrame(raf);
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [open, updatePosition, items.length]);

    useEffect(() => {
        if (!open || typeof window === "undefined") return undefined;

        const handleOtherOpen = (event) => {
            if (event.detail?.id && event.detail.id !== badgeId) {
                closePopover();
            }
        };
        const handlePointerDown = (event) => {
            const target = event.target;
            if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
                return;
            }
            closePopover();
        };
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closePopover();
                triggerRef.current?.focus();
            }
        };

        window.addEventListener(TERM_OPEN_EVENT, handleOtherOpen);
        document.addEventListener("pointerdown", handlePointerDown, true);
        window.addEventListener("keydown", handleKeyDown, true);
        return () => {
            window.removeEventListener(TERM_OPEN_EVENT, handleOtherOpen);
            document.removeEventListener("pointerdown", handlePointerDown, true);
            window.removeEventListener("keydown", handleKeyDown, true);
        };
    }, [open, badgeId, closePopover]);

    useEffect(() => () => clearHoverTimers(), [clearHoverTimers]);

    if (items.length === 0) return null;

    const ariaName =
        label ||
        (items.length === 1
            ? `Explain ${items[0].title} in plain English`
            : `Explain medical terms (${items.map((item) => item.title).join(", ")}) in plain English`);

    return (
        <span className={`term-info-wrap size-${size}${className ? ` ${className}` : ""}`}>
            <button
                ref={triggerRef}
                type="button"
                className={`term-info-btn${open ? " is-open" : ""}`}
                data-testid="term-info-trigger"
                aria-label={ariaName}
                aria-expanded={open}
                aria-controls={open ? popoverId : undefined}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                    event.stopPropagation();
                    playNavTapSound();
                    if (open) closePopover();
                    else openPopover();
                }}
                onPointerEnter={(event) => {
                    if (event.pointerType !== "mouse") return;
                    clearHoverTimers();
                    hoverOpenTimerRef.current = window.setTimeout(() => {
                        openPopover();
                    }, 150);
                }}
                onPointerLeave={(event) => {
                    if (event.pointerType !== "mouse") return;
                    clearHoverTimers();
                    hoverCloseTimerRef.current = window.setTimeout(() => {
                        closePopover();
                    }, 150);
                }}
            >
                <span className="term-info-pill" aria-hidden="true">
                    <Info size={size === "md" ? 13 : 11} strokeWidth={2.6} />
                </span>
            </button>

            {open && typeof document !== "undefined" && createPortal(
                <div
                    ref={popoverRef}
                    id={popoverId}
                    role="tooltip"
                    data-testid="term-info-popover"
                    data-placement={coords.placement}
                    className={`term-info-popover placement-${coords.placement}${coords.ready ? " is-ready" : ""}`}
                    style={{
                        top: `${coords.top}px`,
                        left: `${coords.left}px`,
                        maxWidth: `${coords.width}px`,
                        "--term-arrow-x": `${coords.arrowX}px`
                    }}
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                    onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") {
                            clearHoverTimers();
                        }
                    }}
                    onPointerLeave={(event) => {
                        if (event.pointerType !== "mouse") return;
                        clearHoverTimers();
                        hoverCloseTimerRef.current = window.setTimeout(() => {
                            closePopover();
                        }, 150);
                    }}
                >
                    <span className="term-info-arrow" aria-hidden="true" />
                    <div className="term-info-popover-header">
                        <span className="term-info-eyebrow">{heading}</span>
                        <button
                            type="button"
                            className="term-info-close"
                            aria-label="Close explanation"
                            onClick={(event) => {
                                event.stopPropagation();
                                closePopover();
                                triggerRef.current?.focus();
                            }}
                        >
                            <X size={13} aria-hidden="true" />
                        </button>
                    </div>
                    <div className="term-info-popover-body">
                        {items.map((entry) => (
                            <div key={entry.id} className="term-info-entry">
                                <strong className="term-info-entry-title">{entry.title}</strong>
                                <p className="term-info-entry-desc">{entry.summary}</p>
                            </div>
                        ))}
                    </div>
                </div>,
                document.body
            )}
        </span>
    );
}
