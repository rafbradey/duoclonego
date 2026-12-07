import { Lock } from "lucide-react";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./PracticeScopeSelector.css";

export default function PracticeScopeSelector({
    scope,
    zoneValue = "all",
    stageValue = "all",
    pairCount = 0,
    onChangeZone,
    onChangeStage
}) {
    const zones = scope?.zones || [];
    const activeZone = zoneValue === "all"
        ? null
        : zones.find((z) => z.isUnlocked && String(z.zoneNumber) === String(zoneValue)) || null;
    const hasLockedContent = zones.some((z) => !z.isUnlocked || z.stages.some((s) => !s.isUnlocked));

    return (
        <div className="practice-scope-selector" data-testid="practice-scope-selector">
            <div className="practice-scope-selector-head">
                <span className="practice-scope-selector-title">Zone &amp; Stage Scope</span>
                <span className="practice-scope-ready-pill" data-testid="practice-scope-ready-count">
                    {pairCount} {pairCount === 1 ? "pair" : "pairs"} ready
                </span>
            </div>

            <div className="practice-scope-chip-row" role="group" aria-label="Choose unlocked Pharmacy Zone">
                <button
                    type="button"
                    data-testid="scope-all-unlocked-btn"
                    className={`practice-scope-chip${zoneValue === "all" ? " is-active" : ""}`}
                    aria-pressed={zoneValue === "all"}
                    onClick={() => {
                        playNavTapSound();
                        onChangeZone("all");
                        onChangeStage("all");
                    }}
                >
                    <span>All Unlocked Pairs</span>
                </button>

                {zones.map((zone) => {
                    const isSelected = String(zoneValue) === String(zone.zoneNumber);
                    if (!zone.isUnlocked) {
                        return (
                            <button
                                key={zone.unitId}
                                type="button"
                                disabled
                                aria-disabled="true"
                                data-locked="true"
                                data-testid={`scope-zone-${zone.zoneNumber}`}
                                className="practice-scope-chip is-locked"
                                title={zone.lockReason}
                            >
                                <Lock size={12} aria-hidden="true" />
                                <span>{`Zone ${zone.zoneNumber}: ${zone.zoneName} · Locked`}</span>
                            </button>
                        );
                    }
                    return (
                        <button
                            key={zone.unitId}
                            type="button"
                            data-testid={`scope-zone-${zone.zoneNumber}`}
                            className={`practice-scope-chip${isSelected ? " is-active" : ""}`}
                            aria-pressed={isSelected}
                            onClick={() => {
                                playNavTapSound();
                                onChangeZone(String(zone.zoneNumber));
                                onChangeStage("all");
                            }}
                        >
                            <span>{`Zone ${zone.zoneNumber}: ${zone.zoneName}`}</span>
                        </button>
                    );
                })}
            </div>

            {activeZone && (
                <div className="practice-scope-stages-block">
                    <span className="practice-scope-sub-label">
                        {`Stages in Zone ${activeZone.zoneNumber}`}
                    </span>
                    <div className="practice-scope-chip-row" role="group" aria-label={`Choose unlocked Stage in Zone ${activeZone.zoneNumber}`}>
                        <button
                            type="button"
                            data-testid="scope-stage-all"
                            className={`practice-scope-chip is-stage${stageValue === "all" ? " is-active" : ""}`}
                            aria-pressed={stageValue === "all"}
                            onClick={() => {
                                playNavTapSound();
                                onChangeStage("all");
                            }}
                        >
                            <span>All Unlocked Stages</span>
                        </button>

                        {activeZone.stages.map((st) => {
                            const isSelected = String(stageValue) === String(st.stageNumber);
                            if (!st.isUnlocked) {
                                return (
                                    <button
                                        key={st.levelId}
                                        type="button"
                                        disabled
                                        aria-disabled="true"
                                        data-locked="true"
                                        data-testid={`scope-stage-${st.stageNumber}`}
                                        className="practice-scope-chip is-stage is-locked"
                                        title={st.lockReason}
                                    >
                                        <Lock size={12} aria-hidden="true" />
                                        <span>{`${st.label} · Locked`}</span>
                                    </button>
                                );
                            }
                            return (
                                <button
                                    key={st.levelId}
                                    type="button"
                                    data-testid={`scope-stage-${st.stageNumber}`}
                                    className={`practice-scope-chip is-stage${isSelected ? " is-active" : ""}`}
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        playNavTapSound();
                                        onChangeStage(String(st.stageNumber));
                                    }}
                                >
                                    <span>{st.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {hasLockedContent && (
                <p className="practice-scope-lock-note">
                    Locked Zones and Stages unlock automatically as you advance on the Learning Map.
                </p>
            )}
        </div>
    );
}
