import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { useEffect, useRef } from "react";
import TallManText from "../../components/TallManText/TallManText.jsx";
import PharmacyMap from "../../components/PharmacyMap/PharmacyMap.jsx";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import { CLASS_MODES } from "../../services/classZoneService.js";

export default function ClassZoneView({ manifest, onAttempt, bottomSlot = null }) {
    const roomKey = (manifest.backdropKey || manifest.backdropId || manifest.roomId || "storage").toLowerCase().replaceAll(" ", "_");
    const zone = PHARMACY_ZONES.find(room => room.zoneKey === roomKey || room.zoneName.toLowerCase().replaceAll(" ", "_") === roomKey) || PHARMACY_ZONES[0];
    return <div className="ui-zone-enter class-zone-map"><PharmacyMap key={`${manifest.code}:${manifest.revision}`} unit={{ id: `class_${manifest.code}`, levels: [] }} unitIdx={0} zone={zone} isUnitUnlocked classZone={manifest} onAttemptLevel={onAttempt} bottomSlot={bottomSlot} hotspotsDisabled /></div>;
}

export function ClassZoneBriefing({ manifest, onClose }) {
    const ref = useRef(null);
    useEffect(() => {
        const previous = document.activeElement;
        ref.current?.querySelector("button")?.focus();
        const key = event => {
            if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); onClose(); }
            if (event.key === "Tab") {
                const nodes = [...ref.current.querySelectorAll("button, a[href]")];
                const index = nodes.indexOf(document.activeElement);
                if (index < 0 || (event.shiftKey ? index === 0 : index === nodes.length - 1)) { event.preventDefault(); nodes[event.shiftKey ? nodes.length - 1 : 0]?.focus(); }
            }
        };
        document.addEventListener("keydown", key);
        return () => { document.removeEventListener("keydown", key); if (previous?.isConnected) previous.focus(); };
    }, [onClose]);
    return <div className="class-join-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section ref={ref} className="class-join-card class-zone-briefing" role="dialog" aria-modal="true" aria-labelledby="class-zone-briefing-title">
        <header><h2 id="class-zone-briefing-title"><img src={emblemClassPortal} alt="" className="class-portal-emblem" />{manifest.title}</h2><button type="button" onClick={onClose} aria-label="Close class briefing">Close</button></header>
        <p>{manifest.description || "Practice the medication pairs selected for this custom zone."}</p><p>{CLASS_MODES[manifest.drillMode]} · Class Code {manifest.code} · Revision {manifest.revision}</p>
        <p>Complete each stage to open the next. Class results stay separate from core stars and unlocks.</p>
        {manifest.frozenSnapshot.stages.map(stage => <section className="class-zone-briefing-stage" key={stage.id}><h3>Stage {stage.index} · {CLASS_MODES[manifest.drillMode]}</h3>{stage.pairIds.map(id => { const pair = manifest.frozenSnapshot.pairs.find(pair => pair.id === id); return pair && <p className="class-pair-preview" key={id}><TallManText name={pair.drugA.tallManName} /> ↔ <TallManText name={pair.drugB.tallManName} /></p>; })}</section>)}
    </section></div>;
}