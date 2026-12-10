import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { ArrowLeftRight, ChevronUp, FlaskConical, Map, X } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";

const SANDBOX_ROUTES = [
    { label: "Landing", path: "/testUI" },
    { label: "Login", path: "/testUI/login" },
    { label: "Sign Up", path: "/testUI/signup" },
    { label: "Practice", path: "/testUI/practice" },
    { label: "Quests", path: "/testUI/quests" },
    { label: "Shop", path: "/testUI/shop" },
    { label: "Profile", path: "/testUI/profile" },
    { label: "Settings", path: "/testUI/settings" }
];

function getStandardEquivalent(pathname) {
    const clean = pathname.replace(/\/+$/, "") || "/";
    if (clean === "/testUI") return "/";
    if (clean.startsWith("/testUI/")) {
        return clean.slice("/testUI".length) || "/";
    }
    return "/";
}

/**
 * Floating EXPERIMENTAL /testUI SANDBOX switcher pill.
 * Allows instant 1-click toggle between /testUI/* and live routes plus sandbox quick navigation.
 */
export default function TestUiSandboxPill() {
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const standardPath = getStandardEquivalent(location.pathname);

    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        const onPointerDown = (e) => {
            if (!wrapRef.current?.contains(e.target)) setOpen(false);
        };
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
            className={`testui-sandbox-switcher${open ? " is-open" : ""}`}
            aria-label="Experimental /testUI Sandbox Switcher"
            data-testid="testui-sandbox-switcher"
        >
            {open && (
                <div className="testui-sandbox-panel" role="region" aria-label="Sandbox navigation">
                    <div className="testui-sandbox-panel-head">
                        <span className="testui-sandbox-panel-title">
                            <FlaskConical size={14} aria-hidden="true" />
                            <span>/testUI Sandbox</span>
                        </span>
                        <button
                            type="button"
                            className="testui-sandbox-close"
                            aria-label="Close sandbox menu"
                            onClick={() => { playNavTapSound(); setOpen(false); }}
                        >
                            <X size={14} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="testui-sandbox-links">
                        {SANDBOX_ROUTES.map((item) => {
                            const active = location.pathname.replace(/\/+$/, "") === item.path;
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`testui-sandbox-chip${active ? " is-active" : ""}`}
                                    onClick={() => { playNavTapSound(); setOpen(false); }}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>

                    <div className="testui-sandbox-footer-actions">
                        <Link
                            to={standardPath}
                            className="testui-sandbox-compare-btn"
                            onClick={() => playNavTapSound()}
                        >
                            <ArrowLeftRight size={14} aria-hidden="true" />
                            <span>Switch to Live ({standardPath})</span>
                        </Link>
                        <Link
                            to="/learn"
                            className="testui-sandbox-learn-btn"
                            onClick={() => playNavTapSound()}
                        >
                            <Map size={14} aria-hidden="true" />
                            <span>Open /learn Map (Untouched)</span>
                        </Link>
                    </div>
                </div>
            )}

            <div className="testui-sandbox-pill-row">
                <button
                    type="button"
                    className="testui-sandbox-trigger"
                    aria-expanded={open}
                    onClick={() => { playNavTapSound(); setOpen((prev) => !prev); }}
                >
                    <FlaskConical size={14} aria-hidden="true" />
                    <span>EXPERIMENTAL /testUI SANDBOX</span>
                    <ChevronUp size={14} className={`testui-sandbox-chevron${open ? " is-open" : ""}`} aria-hidden="true" />
                </button>
                <Link
                    to={standardPath}
                    className="testui-sandbox-quick-live"
                    title={`Compare live route (${standardPath})`}
                    onClick={() => playNavTapSound()}
                >
                    <ArrowLeftRight size={13} aria-hidden="true" />
                    <span>Live</span>
                </Link>
            </div>
        </aside>
    );
}
