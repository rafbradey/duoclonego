import { useEffect, useId, useRef, useState } from "react";

export default function WorkshopInfoTip({ label, text, align = "left" }) {
    const id = useId();
    const ref = useRef(null);
    const [position, setPosition] = useState(null);
    const open = Boolean(position);
    const locate = () => {
        const rect = ref.current.getBoundingClientRect();
        const width = Math.min(260, window.innerWidth - 40);
        const desired = align === "right" ? rect.right - width : align === "center" ? rect.left + rect.width / 2 - width / 2 : rect.left;
        return { left: Math.max(20, Math.min(desired, window.innerWidth - width - 20)), top: Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 150)) };
    };
    useEffect(() => {
        if (!open) return;
        const outside = e => { if (!ref.current?.contains(e.target)) setPosition(null); };
        const other = e => { if (e.detail !== id) setPosition(null); };
        const key = e => {
            if (e.key === "Escape") {
                e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
                setPosition(null); ref.current?.querySelector("button")?.focus();
            }
        };
        const close = () => setPosition(null);
        document.addEventListener("pointerdown", outside);
        window.addEventListener("keydown", key, true);
        window.addEventListener("duoclongo:workshop-tip-open", other);
        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);
        return () => {
            document.removeEventListener("pointerdown", outside);
            window.removeEventListener("keydown", key, true);
            window.removeEventListener("duoclongo:workshop-tip-open", other);
            window.removeEventListener("resize", close);
            window.removeEventListener("scroll", close, true);
        };
    }, [open, id]);
    return <span ref={ref} className="workshop-info-wrap">
        <button type="button" className="workshop-info-btn" aria-label={`Info about ${label}`} aria-expanded={open} aria-controls={id} onClick={() => {
            if (open) setPosition(null);
            else { window.dispatchEvent(new CustomEvent("duoclongo:workshop-tip-open", { detail: id })); setPosition(locate()); }
        }}>i</button>
        {open && <span role="tooltip" id={id} className={`workshop-info-popover is-${align}`} style={position}>{text}</span>}
    </span>;
}
