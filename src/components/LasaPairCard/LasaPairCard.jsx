import AppIcon from "../icons/AppIcon.jsx";
import { useState } from "react";
import TallManText from "../TallManText/TallManText.jsx";
import { ArrowLeftRight } from "lucide-react";
import { playMedicationAudio } from "../../services/audioService.js";
import "./LasaPairCard.css";

function LasaPairCard({ pair, srsRecord = null, isDue = false, className = "" }) {
    const [speakingDrug, setSpeakingDrug] = useState(null);

    if (!pair) return null;

    const pairNumber = pair.id ? pair.id.replace(/^lasa[-_]0*/i, "") : "";
    const displayLabel = pairNumber ? `Pair #${pairNumber}` : "Medication Pair";

    let srsBadge = null;
    if (srsRecord) {
        if (srsRecord.stage >= 3) {
            srsBadge = <span className="lasa-srs-tag srs-mastered">Mastered</span>;
        } else if (isDue) {
            srsBadge = <span className="lasa-srs-tag srs-due">Due</span>;
        } else if (srsRecord.stage >= 1) {
            srsBadge = <span className="lasa-srs-tag srs-learning">Practicing</span>;
        } else {
            srsBadge = <span className="lasa-srs-tag srs-due">Learning</span>;
        }
    }

    const handlePronounce = (drugName) => {
        if (!drugName) return;
        setSpeakingDrug(drugName);
        playMedicationAudio(drugName, {
            rate: 1.0,
            onStart: () => setSpeakingDrug(drugName),
            onEnd: () => setSpeakingDrug(null),
            onError: () => setSpeakingDrug(null)
        });
    };

    return (
        <div className={`lasa-pair-card duo-card ${className}`}>
            <div className="lasa-card-header">
                <div className="lasa-card-header-left">
                    <span className="lasa-id-badge">{displayLabel}</span>
                    <span className="lasa-level-tag">Level {pair.level}</span>
                </div>
                {srsBadge}
            </div>

            <div className="lasa-comparison-stack">
                <div className="lasa-drug-row primary-drug-row">
                    <div className="lasa-drug-meta">
                        <span className="lasa-drug-label">Primary Drug</span>
                        <h3 className="lasa-drug-name">
                            <TallManText name={pair.drugName} />
                        </h3>
                    </div>
                    <button
                        type="button"
                        className={`lasa-pronounce-btn ${speakingDrug === pair.drugName ? "speaking" : ""}`}
                        onClick={() => handlePronounce(pair.drugName)}
                        title={`Pronounce ${pair.drugName}`}
                        aria-label={`Pronounce ${pair.drugName}`}
                    >
                        <AppIcon name="sound-on" size={16} />
                    </button>
                </div>

                <div className="lasa-divider-strip" aria-hidden="true">
                    <span className="lasa-divider-line" />
                    <div className="lasa-divider-badge" title="Confused With">
                        <ArrowLeftRight size={13} className="lasa-divider-badge-icon" />
                        <span>Confused With</span>
                    </div>
                    <span className="lasa-divider-line" />
                </div>

                <div className="lasa-drug-row confused-drug-row">
                    <div className="lasa-drug-meta">
                        <span className="lasa-drug-label">Confused Medication</span>
                        <h3 className="lasa-drug-name">
                            <TallManText name={pair.confusedDrugName} />
                        </h3>
                    </div>
                    <button
                        type="button"
                        className={`lasa-pronounce-btn ${speakingDrug === pair.confusedDrugName ? "speaking" : ""}`}
                        onClick={() => handlePronounce(pair.confusedDrugName)}
                        title={`Pronounce ${pair.confusedDrugName}`}
                        aria-label={`Pronounce ${pair.confusedDrugName}`}
                    >
                        <AppIcon name="sound-on" size={16} />
                    </button>
                </div>
            </div>

            <div className="lasa-card-footer">
                <AppIcon name="alert-seal" size={14} className="lasa-alert-icon" />
                <span className="lasa-footer-note">
                    {pair.sourceCitation || pair.source || "ISMP List of Confused Drug Names"}
                </span>
            </div>
        </div>
    );
}

export default LasaPairCard;
