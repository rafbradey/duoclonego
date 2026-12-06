import AppIcon from "../icons/AppIcon.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import TallManText from "../TallManText/TallManText.jsx";
import { Volume2 } from "lucide-react";
import { playMedicationAudio, stopSpeech } from "../../services/audioService.js";
import { getPairZoneStageMeta } from "../../services/drugService.js";
import { resolveLasaPairRecord } from "../../data/plainEnglishGlossary.js";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import "./LasaPairCard.css";

function LasaPairCard({ pair, srsRecord = null, isDue = false, zoneMeta = null, activeStageLabel = null, className = "" }) {
    const [speakingSide, setSpeakingSide] = useState(null); // "A" | "B" | null
    const seqRef = useRef(0);
    const compareTimerRef = useRef(null);

    const clearCompare = useCallback(() => {
        seqRef.current += 1;
        if (compareTimerRef.current) {
            window.clearTimeout(compareTimerRef.current);
            compareTimerRef.current = null;
        }
        setSpeakingSide(null);
    }, []);

    useEffect(() => () => {
        clearCompare();
        stopSpeech();
    }, [clearCompare]);

    if (!pair) return null;

    const pairNumber = pair.id ? pair.id.replace(/^lasa[-_]0*/i, "") : "";
    const displayLabel = pairNumber ? `Pair #${pairNumber}` : "Medication Pair";
    const resolvedZoneMeta = zoneMeta || getPairZoneStageMeta(pair.id);
    const pairRecord = resolveLasaPairRecord(pair.id);
    const drugAClass = pair.drugAClass || pairRecord?.drugA?.classOrIndication || "";
    const drugBClass = pair.drugBClass || pairRecord?.drugB?.classOrIndication || "";
    const badgeLabel = resolvedZoneMeta
        ? (activeStageLabel ? `Zone ${resolvedZoneMeta.zoneNumber} · ${activeStageLabel}` : resolvedZoneMeta.badgeLabel)
        : null;

    let srsBadge;
    if (srsRecord) {
        if (srsRecord.stage >= 3) {
            srsBadge = <span className="lasa-srs-tag srs-mastered">MASTERED</span>;
        } else if (isDue) {
            srsBadge = <span className="lasa-srs-tag srs-due">DUE</span>;
        } else if (srsRecord.stage >= 1) {
            srsBadge = <span className="lasa-srs-tag srs-learning">PRACTICING</span>;
        } else {
            srsBadge = <span className="lasa-srs-tag srs-new">LEARNING</span>;
        }
    } else {
        srsBadge = <span className="lasa-srs-tag srs-new">LEARNING</span>;
    }

    const handlePronounce = (side, drugName) => {
        if (!drugName) return;
        clearCompare();
        setSpeakingSide(side);
        playMedicationAudio(drugName, {
            rate: 1.0,
            onStart: () => setSpeakingSide(side),
            onEnd: () => setSpeakingSide((cur) => (cur === side ? null : cur)),
            onError: () => setSpeakingSide((cur) => (cur === side ? null : cur))
        });
    };

    const handleCompareBoth = () => {
        if (!pair.drugName || !pair.confusedDrugName) return;
        clearCompare();
        const seqId = seqRef.current;
        const playSecond = () => {
            if (seqRef.current !== seqId) return;
            playMedicationAudio(pair.confusedDrugName, {
                rate: 1.0,
                onStart: () => { if (seqRef.current === seqId) setSpeakingSide("B"); },
                onEnd: () => { if (seqRef.current === seqId) setSpeakingSide(null); },
                onError: () => { if (seqRef.current === seqId) setSpeakingSide(null); }
            });
        };
        playMedicationAudio(pair.drugName, {
            rate: 1.0,
            onStart: () => { if (seqRef.current === seqId) setSpeakingSide("A"); },
            onEnd: () => {
                if (seqRef.current !== seqId) return;
                setSpeakingSide(null);
                compareTimerRef.current = window.setTimeout(playSecond, 350);
            },
            onError: () => { if (seqRef.current === seqId) setSpeakingSide(null); }
        });
    };

    return (
        <div className={`lasa-pair-card duo-card ${className}`}>
            <div className="lasa-card-header">
                <div className="lasa-card-header-left">
                    <span className="lasa-id-badge">{displayLabel}</span>
                    {badgeLabel && (
                        <span className="lasa-level-tag" title={resolvedZoneMeta.detailLabel}>
                            {badgeLabel}
                        </span>
                    )}
                </div>
                {srsBadge}
            </div>

            <div className="lasa-comparison-stack">
                <div className={`lasa-drug-row primary-drug-row${speakingSide === "A" ? " is-audio-active" : ""}`}>
                    <div className="lasa-drug-meta">
                        <span className="lasa-drug-label">Primary Drug</span>
                        <h3 className="lasa-drug-name">
                            <TallManText name={pair.drugName} />
                        </h3>
                        {drugAClass && (
                            <span className="lasa-drug-class-row">
                                <span className="lasa-drug-class">{drugAClass}</span>
                                <TermInfoBadge term={drugAClass} label={`Explain ${drugAClass} in plain English`} />
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        className={`lasa-pronounce-btn ${speakingSide === "A" ? "speaking" : ""}`}
                        onClick={() => handlePronounce("A", pair.drugName)}
                        title={`Pronounce ${pair.drugName}`}
                        aria-label={`Pronounce ${pair.drugName}`}
                    >
                        <AppIcon name="sound-on" size={16} />
                    </button>
                </div>

                <div className="lasa-divider-strip">
                    <span className="lasa-divider-line" aria-hidden="true" />
                    <button
                        type="button"
                        className={`lasa-compare-audio-btn${speakingSide ? " is-playing" : ""}`}
                        onClick={handleCompareBoth}
                        aria-label={`Compare pronunciation of ${pair.drugName} and ${pair.confusedDrugName}`}
                    >
                        <Volume2 size={13} aria-hidden="true" />
                        <span>Compare A ↔ B</span>
                    </button>
                    <span className="lasa-divider-line" aria-hidden="true" />
                </div>

                <div className={`lasa-drug-row confused-drug-row${speakingSide === "B" ? " is-audio-active" : ""}`}>
                    <div className="lasa-drug-meta">
                        <span className="lasa-drug-label">Confused Medication</span>
                        <h3 className="lasa-drug-name">
                            <TallManText name={pair.confusedDrugName} />
                        </h3>
                        {drugBClass && (
                            <span className="lasa-drug-class-row">
                                <span className="lasa-drug-class">{drugBClass}</span>
                                <TermInfoBadge term={drugBClass} label={`Explain ${drugBClass} in plain English`} />
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        className={`lasa-pronounce-btn ${speakingSide === "B" ? "speaking" : ""}`}
                        onClick={() => handlePronounce("B", pair.confusedDrugName)}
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
