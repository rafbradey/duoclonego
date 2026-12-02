import { useEffect, useRef } from "react";
import { Check, ScrollText, UserRound, X } from "lucide-react";
import TallManText from "../TallManText/TallManText.jsx";

export default function DialogueLogDrawer({ isOpen, entries = [], title = "Dialogue Log", onClose }) {
    const closeRef = useRef(null);
    const listRef = useRef(null);
    const drawerRef = useRef(null);
    useEffect(() => {
        if (!isOpen) return;
        const previousFocus = document.activeElement;
        closeRef.current?.focus({ preventScroll: true });
        if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
        const handleKey = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopImmediatePropagation();
                onClose?.();
            } else if (event.key === "Tab") {
                const nodes = [...drawerRef.current.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')];
                const index = nodes.indexOf(document.activeElement);
                event.preventDefault();
                event.stopImmediatePropagation();
                nodes[index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + nodes.length) % nodes.length]?.focus();
            }
        };
        // Capture runs before parent scene/tutorial Escape handlers, even outside React portals.
        window.addEventListener("keydown", handleKey, true);
        return () => {
            window.removeEventListener("keydown", handleKey, true);
            if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
        };
    }, [isOpen, onClose]);
    if (!isOpen) return null;
    // Keep the log inside the existing spotlight tutorial interaction boundary.
    return <div data-pilly-dialogue className="vn-log-overlay" onClick={(event) => { if (event.target === event.currentTarget) onClose?.(); }}>
        <section ref={drawerRef} data-pilly-dialogue className="vn-log-drawer" role="dialog" aria-modal="true" aria-label={title}>
            <header className="vn-log-header"><ScrollText size={16} /><h2>{title}</h2><span className="vn-log-count">{entries.length} lines</span><button ref={closeRef} type="button" onClick={onClose} aria-label="Close dialogue log"><X size={18} /></button></header>
            <div ref={listRef} className="vn-log-list" tabIndex={0} aria-label="Conversation transcript">
                {entries.length === 0 && <p className="vn-log-empty">No dialogue recorded yet.</p>}
                {entries.map((entry, index) => <article key={index} className={`vn-log-entry${entry.kind === "choice" ? " is-choice" : ""}`} style={{ "--vn-entry-accent": entry.accentColor || "var(--color-primary)" }}>
                    <span className="vn-log-thumb">{entry.kind === "choice" ? <Check size={18} /> : entry.portraitSrc ? <img src={entry.portraitSrc} alt={`${entry.speakerName} portrait`} /> : <UserRound size={18} />}</span>
                    <div className="vn-log-entry-content"><div className="vn-log-speaker"><strong>{entry.kind === "choice" ? "Your Decision" : entry.speakerName}</strong><span>{entry.speakerRole}</span>{entry.kind === "choice" && typeof entry.isCorrect === "boolean" && <span className={`vn-log-verdict ${entry.isCorrect ? "is-verified" : "is-review"}`}>{entry.isCorrect ? "Verified" : "Review"}</span>}</div>
                        <p>{entry.kind === "choice" ? <TallManText name={entry.text} /> : entry.text}</p></div>
                </article>)}
            </div>
        </section>
    </div>;
}
