import { useEffect, useRef } from "react";

/**
 * Native modal <dialog> wrapper for Practice Hub briefing and setup dialogs.
 * Uses showModal() for built-in top-layer rendering, inert page, focus return,
 * Esc dismissal, declarative light-dismiss (closedby="any"), and a Safari fallback.
 */
export default function PracticeModalDialog({
    open,
    onClose,
    labelledBy,
    testId,
    className = "",
    children
}) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;

        if (open) {
            if (!dialog.open) {
                dialog.showModal();
            }
        } else if (dialog.open) {
            dialog.close();
        }
        return undefined;
    }, [open]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || !open) return undefined;
        if (typeof HTMLDialogElement === "undefined" || "closedBy" in HTMLDialogElement.prototype) {
            return undefined;
        }

        const isOutside = (event) => {
            const rect = dialog.getBoundingClientRect();
            return (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            );
        };

        let pressedOutside = false;
        const onPointerDown = (event) => {
            pressedOutside = isOutside(event);
        };
        const onPointerUp = (event) => {
            if (pressedOutside && isOutside(event) && dialog.open) {
                dialog.close();
            }
            pressedOutside = false;
        };

        dialog.addEventListener("pointerdown", onPointerDown);
        dialog.addEventListener("pointerup", onPointerUp);
        return () => {
            dialog.removeEventListener("pointerdown", onPointerDown);
            dialog.removeEventListener("pointerup", onPointerUp);
        };
    }, [open]);

    const handleNativeClose = () => {
        if (dialogRef.current) {
            dialogRef.current.returnValue = "";
        }
        onClose?.();
    };

    return (
        <dialog
            ref={dialogRef}
            className={`practice-modal-dialog duo-card${className ? ` ${className}` : ""}`}
            aria-labelledby={labelledBy}
            data-testid={testId}
            onClose={handleNativeClose}
            {...{ closedby: "any" }}
        >
            {open ? children : null}
        </dialog>
    );
}
