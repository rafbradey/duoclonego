import AppIcon from "../icons/AppIcon.jsx";
import Mascot from "../Mascot/Mascot.jsx";
import { getZoneBackdropAsset } from "../../config/zoneAssets.js";
import "./HubHero.css";

export default function HubHero({ zoneKey, eyebrow, title, subtitle, icon: Icon, iconName, pillyExpression = "neutral", mascotSlot = null, accentColor = "var(--color-primary)", children = null, className = "" }) {
    const backdrop = getZoneBackdropAsset(zoneKey);
    return <header className={`hub-hero ${className}`} style={{ "--hub-accent": accentColor }}>
        {backdrop && <img className="hub-hero-backdrop" src={backdrop} alt="" aria-hidden="true" />}
        <div className="hub-hero-scrim" aria-hidden="true" />
        <div className="hub-hero-content">
            <span className="hub-hero-eyebrow">{iconName ? <AppIcon name={iconName} size={15} /> : Icon && <Icon size={15} />}{eyebrow}</span>
            <h1>{title}</h1><p className="hub-hero-subtitle">{subtitle}</p>
            {children && <div className="hub-hero-details">{children}</div>}
        </div>
        <div className="hub-hero-visual">{mascotSlot || <Mascot mascotType={pillyExpression} size={136} animationType="float" className="hub-hero-pilly" />}</div>
    </header>;
}
