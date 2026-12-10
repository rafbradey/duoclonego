import { Children, useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./HorizontalShelf.css";

/**
 * Reusable horizontally scrollable shelf for Shop & Inventory categories and rarity tiers.
 * Shows desktop prev/next buttons only when the row overflows horizontally.
 */
export default function HorizontalShelf({
    title = "",
    countLabel = "",
    accentColor = "",
    showAccentDot = false,
    cardSize = "cosmetic", // "theme" | "cosmetic" | "wide"
    headingAs = "h3",
    ariaLabel = "",
    testId = "",
    className = "",
    children
}) {
    const headingId = useId();
    const trackRef = useRef(null);
    const items = Children.toArray(children).filter(Boolean);
    const [scrollState, setScrollState] = useState({ canLeft: false, canRight: false });

    const syncScrollState = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
        const nextLeft = el.scrollLeft > 4;
        const nextRight = maxScroll > 4 && el.scrollLeft < maxScroll - 4;
        setScrollState((prev) => (
            prev.canLeft === nextLeft && prev.canRight === nextRight
                ? prev
                : { canLeft: nextLeft, canRight: nextRight }
        ));
    }, []);

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return undefined;

        const rafId = window.requestAnimationFrame(syncScrollState);
        el.addEventListener("scroll", syncScrollState, { passive: true });
        window.addEventListener("resize", syncScrollState);

        let observer = null;
        if (typeof ResizeObserver !== "undefined") {
            observer = new ResizeObserver(syncScrollState);
            observer.observe(el);
        }

        return () => {
            window.cancelAnimationFrame(rafId);
            el.removeEventListener("scroll", syncScrollState);
            window.removeEventListener("resize", syncScrollState);
            observer?.disconnect();
        };
    }, [syncScrollState, items.length]);

    if (items.length === 0) return null;

    const hasOverflow = scrollState.canLeft || scrollState.canRight;
    const scrollByStep = (direction) => {
        const el = trackRef.current;
        if (!el) return;
        playNavTapSound();
        const step = Math.max(260, Math.round(el.clientWidth * 0.78));
        el.scrollBy({ left: direction * step, behavior: "smooth" });
    };

    const HeadingTag = headingAs === "h2" ? "h2" : "h3";
    const resolvedLabel = ariaLabel || title || "Items";

    return (
        <section
            className={`horizontal-shelf size-${cardSize}${className ? ` ${className}` : ""}`}
            aria-labelledby={title ? headingId : undefined}
            aria-label={title ? undefined : resolvedLabel}
            style={accentColor ? { "--shelf-accent": accentColor } : undefined}
        >
            {(title || countLabel || hasOverflow) && (
                <div className={`horizontal-shelf-header${showAccentDot ? " is-rarity" : ""}`}>
                    <div className="horizontal-shelf-title-group">
                        {showAccentDot && <span className="horizontal-shelf-dot" aria-hidden="true" />}
                        {title && <HeadingTag id={headingId} className="horizontal-shelf-title">{title}</HeadingTag>}
                        {countLabel && <span className="horizontal-shelf-count">{countLabel}</span>}
                    </div>

                    {hasOverflow && (
                        <div className="horizontal-shelf-nav" aria-label={`Scroll ${resolvedLabel}`}>
                            <button
                                type="button"
                                className="horizontal-shelf-nav-btn"
                                disabled={!scrollState.canLeft}
                                onClick={() => scrollByStep(-1)}
                                aria-label={`Scroll ${resolvedLabel} left`}
                            >
                                <ChevronLeft size={16} aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                className="horizontal-shelf-nav-btn"
                                disabled={!scrollState.canRight}
                                onClick={() => scrollByStep(1)}
                                aria-label={`Scroll ${resolvedLabel} right`}
                            >
                                <ChevronRight size={16} aria-hidden="true" />
                            </button>
                        </div>
                    )}
                </div>
            )}

            <div
                ref={trackRef}
                className={`horizontal-shelf-track${scrollState.canLeft ? " has-more-left" : ""}${scrollState.canRight ? " has-more-right" : ""}`}
                data-testid={testId || undefined}
                role="list"
                aria-label={resolvedLabel}
            >
                {items.map((child, idx) => (
                    <div key={child?.key ?? idx} className="horizontal-shelf-slot" role="listitem">
                        {child}
                    </div>
                ))}
            </div>
        </section>
    );
}
