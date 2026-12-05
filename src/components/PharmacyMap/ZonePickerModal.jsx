import { useEffect, useRef } from "react";
import { X, Plus } from "lucide-react";
import AppIcon from "../icons/AppIcon.jsx";
import emblemClassPortal from "../../assets/ui/emblem-class-portal.png";
import { PHARMACY_ZONES } from "../../data/pharmacyZones.js";
import { getZoneBackdropAssets } from "../../config/zoneAssets.js";
import { getUnitMasteryStatus } from "../../services/lessonService.js";
import { getClassStageProgress } from "../../services/classZoneService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./ZonePickerModal.css";

export default function ZonePickerModal({
    isOpen,
    units = [],
    activeZoneIdx = 0,
    activeClass = null,
    user = null,
    classZonesEnabled = false,
    joinedClasses = [],
    onboardingLocked = false,
    onSelectZone,
    onSelectClass,
    onOpenClassJoin,
    onClose
}) {
    const closeBtnRef = useRef(null);

    useEffect(() => {
        if (!isOpen || onboardingLocked) return;
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
                event.preventDefault();
                playNavTapSound();
                onClose?.();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onboardingLocked, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className={`zone-picker-backdrop${onboardingLocked ? " is-onboarding" : ""}`}
            onClick={() => {
                if (onboardingLocked) return;
                playNavTapSound();
                onClose?.();
            }}
        >
            <section
                id="learn-zone-menu"
                className="zone-picker-sheet"
                role={onboardingLocked ? "region" : "dialog"}
                aria-modal={onboardingLocked ? undefined : "true"}
                aria-label="Choose pharmacy zone"
                onClick={(event) => event.stopPropagation()}
            >
                <header className="zone-picker-header">
                    <div>
                        <span className="zone-picker-eyebrow">PHARMACY STATIONS</span>
                        <h2>Choose a Zone</h2>
                    </div>
                    <button
                        ref={closeBtnRef}
                        type="button"
                        className="zone-picker-close-btn"
                        aria-label="Close zone picker"
                        onClick={() => { playNavTapSound(); onClose?.(); }}
                    >
                        <X size={20} />
                    </button>
                </header>

                <div className="zone-picker-grid">
                    {PHARMACY_ZONES.map((entry, index) => {
                        const mastery = units[index]
                            ? getUnitMasteryStatus(units[index], user)
                            : { earnedStars: 0, maxStars: 24, isUnitMastered: false };
                        const isCurrent = !activeClass && index === activeZoneIdx;
                        const artwork = getZoneBackdropAssets(entry.zoneKey);
                        const backdropSrc = artwork.desktop || artwork.mobile;

                        return (
                            <button
                                key={entry.unitId}
                                type="button"
                                data-onboarding-target={`zone-tab-${entry.unitNumber}`}
                                aria-current={isCurrent ? "location" : undefined}
                                className={`zone-picker-card${isCurrent ? " is-current" : ""}${mastery.isUnitMastered ? " is-platinum" : ""}`}
                                style={{ "--zone-accent": entry.accentColor }}
                                onClick={() => onSelectZone?.(index)}
                            >
                                {backdropSrc && (
                                    <img
                                        src={backdropSrc}
                                        alt=""
                                        aria-hidden="true"
                                        className="zone-picker-card-art"
                                    />
                                )}
                                <span className="zone-picker-card-scrim" aria-hidden="true" />
                                <div className="zone-picker-card-body">
                                    <div className="zone-picker-card-top">
                                        <span className="zone-picker-badge">ZONE {entry.unitNumber}</span>
                                        <div className="zone-picker-card-status">
                                            {isCurrent && <span className="zone-picker-current-pill">Current</span>}
                                            {mastery.isUnitMastered && (
                                                <AppIcon name="check-seal" size={16} className="zone-picker-platinum-seal" />
                                            )}
                                            <span className="zone-picker-stars">
                                                {mastery.earnedStars}/{mastery.maxStars || 24}{" "}
                                                <AppIcon
                                                    name="star"
                                                    size={12}
                                                    tone={mastery.isUnitMastered ? "platinum" : "gold"}
                                                    filled
                                                />
                                            </span>
                                        </div>
                                    </div>
                                    <strong className="zone-picker-card-title">{entry.zoneName}</strong>
                                    <p className="zone-picker-card-subtitle">{entry.zoneSubtitle}</p>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {classZonesEnabled && (
                    <div className="zone-picker-class-section">
                        <div className="zone-picker-class-header">
                            <strong>CLASS ZONES <span className="beta-feature-pill">BETA</span></strong>
                            <button
                                type="button"
                                className="zone-picker-class-join-btn"
                                onClick={() => onOpenClassJoin?.()}
                            >
                                <img src={emblemClassPortal} alt="" aria-hidden="true" className="zone-picker-class-emblem" />
                                <Plus size={14} />
                                <span>Enter Class Code</span>
                            </button>
                        </div>
                        {joinedClasses.length > 0 && (
                            <div className="zone-picker-class-list">
                                {joinedClasses.map((m) => (
                                    <button
                                        key={m.code}
                                        type="button"
                                        className={`zone-picker-class-item${activeClass?.code === m.code ? " is-current" : ""}`}
                                        aria-current={activeClass?.code === m.code ? "location" : undefined}
                                        onClick={() => onSelectClass?.(m.code)}
                                    >
                                        <span className="zone-picker-class-name">{m.title}</span>
                                        <span className="zone-picker-class-meta">
                                            {m.code} · {Object.keys(getClassStageProgress(m.code, m.revision)).length}/{m?.frozenSnapshot?.stages?.length ?? 0}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}
