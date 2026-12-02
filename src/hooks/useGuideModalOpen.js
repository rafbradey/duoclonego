import { useEffect, useState } from "react";

// Shared guard for page dialogs, native dialogs, and the persistent mobile HUD overlays.
export default function useGuideModalOpen() {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        const inspect = () => setOpen([...document.querySelectorAll('dialog[open], [role="dialog"]:not([data-pilly-dialogue]), [aria-modal="true"]:not([data-pilly-dialogue]), .mobile-quests-popover')]
            .some((node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden"));
        inspect();
        const observer = new MutationObserver(inspect);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "hidden", "class", "style", "aria-hidden"] });
        return () => observer.disconnect();
    }, []);
    return open;
}
