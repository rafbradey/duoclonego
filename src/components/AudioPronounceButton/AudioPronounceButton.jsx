import AppIcon from "../icons/AppIcon.jsx";
import { useState, useEffect, useCallback, useRef } from "react";

import {
    playMedicationAudio,
    stopMedicationAudio,
    hasMedicationAudio
} from "../../services/audioService.js";
import "./AudioPronounceButton.css";

/**
 * Reusable Universal Medication Pronunciation Button.
 *
 * Uses ONLY the bundled static medication pronunciation recordings.
 * Never calls a synthesis provider at runtime or falls back to browser SpeechSynthesis,
 * and never leaks Tall Man capitalization in accessibility attributes.
 *
 * If no static audio asset exists for the resolved medication, this component
 * safely renders nothing (null).
 *
 * @param {Object} props
 * @param {string|Object} props.drug - Medication identifier, name, or question object
 * @param {string} [props.canonicalId] - Explicit canonical drug ID (e.g. "lasa_001_a")
 * @param {string} [props.className=""] - Additional CSS class names
 * @param {number} [props.size=18] - Lucide icon size in pixels
 * @param {boolean} [props.disabled=false] - Whether playback interaction is disabled
 */
function AudioPronounceButton({
    drug,
    canonicalId,
    className = "",
    size = 18,
    disabled = false,
    voiceId = null,
    voiceMode = "hvpt",
    isExternallyPlaying = false,
    onPlayStart = null,
    onPlayEnd = null
}) {
    const [isPlaying, setIsPlaying] = useState(false);
    const activeClipRef = useRef(null);
    const mountedRef = useRef(true);

    // Resolve target key: canonicalId > canonicalDrugId > string / object fields
    let targetKey = canonicalId || "";
    if (!targetKey && drug) {
        if (typeof drug === "string") {
            targetKey = drug.trim();
        } else if (typeof drug === "object") {
            targetKey =
                drug.canonicalDrugId ||
                drug.drugToPronounce ||
                drug.standardName ||
                drug.relatedDrug ||
                drug.tallManName ||
                drug.drugName ||
                drug.name ||
                "";
        }
    }

    const audioAvailable = Boolean(targetKey && hasMedicationAudio(targetKey));
    const playingVisual = isPlaying || isExternallyPlaying;

    const handlePronounce = useCallback(
        (e) => {
            if (e) e.stopPropagation();
            if (disabled || !targetKey || !audioAvailable) return;

            setIsPlaying(true);
            const clip = playMedicationAudio(targetKey, {
                fallback: false, // Strictly require archived static audio
                voiceId,
                voiceMode,
                onStart: (voiceMeta) => {
                    if (mountedRef.current) setIsPlaying(true);
                    if (typeof onPlayStart === "function") onPlayStart(voiceMeta);
                },
                onEnd: (voiceMeta) => {
                    if (activeClipRef.current === clip) {
                        activeClipRef.current = null;
                    }
                    if (mountedRef.current) setIsPlaying(false);
                    if (typeof onPlayEnd === "function") onPlayEnd(voiceMeta);
                },
                onError: (err) => {
                    if (activeClipRef.current === clip) {
                        activeClipRef.current = null;
                    }
                    if (mountedRef.current) setIsPlaying(false);
                    if (typeof onPlayEnd === "function") onPlayEnd(null);
                    console.warn("[AudioPronounceButton] Playback failed:", err?.message || err);
                }
            });
            activeClipRef.current = clip;
            if (!clip && mountedRef.current) {
                setIsPlaying(false);
                if (typeof onPlayEnd === "function") onPlayEnd(null);
            }
        },
        [disabled, targetKey, audioAvailable, voiceId, voiceMode, onPlayStart, onPlayEnd]
    );

    // Only stop THIS button's own clip on unmount (never interrupt another button's audio)
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            if (activeClipRef.current) {
                stopMedicationAudio(activeClipRef.current);
                activeClipRef.current = null;
            }
        };
    }, []);

    if (!audioAvailable) {
        return null;
    }

    return (
        <button
            type="button"
            onClick={handlePronounce}
            disabled={disabled}
            className={`audio-pronounce-btn ${playingVisual ? "playing" : ""} ${className}`}
            title="Listen to medication pronunciation"
            aria-label="Listen to medication pronunciation"
        >
            <AppIcon name="sound-on" size={size} />
        </button>
    );
}

export default AudioPronounceButton;
