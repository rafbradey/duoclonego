import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { ArrowLeftRight, ChevronUp, FlaskConical, X } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";

const SANDBOX_VIEWS = [
    { label: "Practice", path: "/testUI/practice" },
    { label: "Quests", path: "/testUI/quests" },
    { label: "Streak Flame", path: "/testUI/streak" },
    { label: "Review Peek", path: "/testUI/review-interstitial" }
];

function getLiveCounterpart(pathname) {
    if (pathname.startsWith("/testUI/quests") || pathname.startsWith("/testUI/achievements")) return "/quests";
    if (pathname.startsWith("/testUI/practice")) return "/practice";
    return "/learn";
}

/**
 * Compact collapsible /testUI Sandbox switcher pill.
 * Stays neatly tucked at bottom-right (clearing mobile bottom nav) without crowding the native HUD.
 */
export default function TestUiSwitcherPill() {
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const livePath = getLiveCounterpart(location.pathname);

    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (e) => { if (e.key === "Escape") setOpen(false); };
        const onPointerDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("mousedown", onPointerDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("mousedown", onPointerDown);
        };
    }, [open]);

    return (
        <aside
            ref={wrapRef}
            className="lasa-testui-switcher"
            aria-label="/testUI Sandbox Switcher"
            data-testid="testui-sandbox-switcher"
        >
            {open && (
                <div className="lasa-testui-switcher-menu" role="region" aria-label="Sandbox views">
                    <div className="lasa-testui-switcher-head">
                        <span>/testUI Sandbox</span>
                        <button
                            type="button"
                            className="lasa-testui-switcher-close"
                            aria-label="Close sandbox menu"
                            onClick={() => { playNavTapSound(); setOpen(false); }}
                        >
                            <X size={14} aria-hidden="true" />
                        </button>
                    </div>
                    <div className="lasa-testui-switcher-links">
                        {SANDBOX_VIEWS.map((view) => {
                            const active = location.pathname === view.path;
                            return (
                                <Link
                                    key={view.path}
                                    to={view.path}
                                    className={`lasa-testui-switcher-chip${active ? " is-active" : ""}`}
                                    onClick={() => { playNavTapSound(); setOpen(false); }}
                                >
                                    {view.label}
                                </Link>
                            );
                        })}
                    </div>
                    <Link
                        to={livePath}
                        className="lasa-testui-switcher-live"
                        onClick={() => { playNavTapSound(); setOpen(false); }}
                    >
                        <ArrowLeftRight size={14} aria-hidden="true" />
                        <span>Compare Live ({livePath})</span>
                    </Link>
                </div>
            )}

            <button
                type="button"
                className="lasa-testui-switcher-trigger"
                aria-expanded={open}
                onClick={() => { playNavTapSound(); setOpen((prev) => !prev); }}
            >
                <FlaskConical size={14} aria-hidden="true" />
                <span>/testUI</span>
                <ChevronUp size={14} className={`lasa-testui-switcher-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
            </button>
        </aside>
    );
}
