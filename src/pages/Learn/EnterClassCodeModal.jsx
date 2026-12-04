import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { useEffect, useRef, useState } from "react";
import { joinClassZoneByCodeOrPayload } from "../../services/classZoneService.js";

export default function EnterClassCodeModal({ onClose, onJoined }) {
    const [input, setInput] = useState(""), [error, setError] = useState("");
    const ref = useRef(null), fileRef = useRef(null);
    useEffect(() => {
        const previous = document.activeElement; ref.current?.querySelector("input")?.focus();
        const key = event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } if (event.key === "Tab") { const nodes = [...ref.current.querySelectorAll("button:not(:disabled),input:not([hidden])")]; const index = nodes.indexOf(document.activeElement); if (index < 0 || (event.shiftKey ? index === 0 : index === nodes.length - 1)) { event.preventDefault(); nodes[event.shiftKey ? nodes.length - 1 : 0]?.focus(); } } };
        document.addEventListener("keydown",key); return () => { document.removeEventListener("keydown",key); if (previous?.isConnected) previous.focus(); };
    }, [onClose]);
    const join = value => { const result = joinClassZoneByCodeOrPayload(value); if (!result.ok) setError(result.error); else onJoined(result.manifest,result.warnings); };
    return <div className="class-join-backdrop"><section ref={ref} className="class-join-card" role="dialog" aria-modal="true" aria-labelledby="class-join-title"><h2 id="class-join-title"><img src={emblemClassPortal} alt="" aria-hidden="true" className="class-portal-emblem" />Enter Class Code</h2><p>Codes work on this device. Joining from another device? Paste your instructor’s Invite Link or import their Class JSON file.</p><form onSubmit={e => { e.preventDefault(); join(input); }}><label htmlFor="class-code-input">Class Code or Invite Link</label><input id="class-code-input" value={input} placeholder="e.g. PHRM-7K" onChange={e => setInput(e.target.value)} /><button className="duo-button duo-button-primary" disabled={!input.trim()}>Join Class Zone</button></form><input hidden ref={fileRef} type="file" accept=".json" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; try { if (file.size > 300000) throw Error("This Class JSON file is too large."); join(await file.text()); } catch (error) { setError(error.message); } }} /><button onClick={() => fileRef.current?.click()}>Or import Class JSON file</button>{error && <p role="alert">{error}</p>}<button onClick={onClose}>Cancel</button></section></div>;
}
