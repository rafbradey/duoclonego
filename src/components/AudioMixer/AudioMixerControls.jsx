import { useEffect, useState } from "react";
import { Music, Volume2, VolumeX } from "lucide-react";
import { getBgmVolume, isBgmMuted, setBgmMuted, setBgmVolume } from "../../services/bgmService.js";
import { getSfxVolume, isSfxMuted, setSfxMuted, setSfxVolume } from "../../services/audioService.js";
import { playNavTapSound } from "../../utils/uiSfx.js";
import "./AudioMixerControls.css";

export default function AudioMixerControls({ variant = "popover" }) {
    const [bgmMuted, setBgmMutedState] = useState(() => isBgmMuted());
    const [bgmVol, setBgmVolState] = useState(() => Math.round(getBgmVolume() * 100));
    const [sfxMuted, setSfxMutedState] = useState(() => isSfxMuted());
    const [sfxVol, setSfxVolState] = useState(() => Math.round(getSfxVolume() * 100));

    useEffect(() => {
        const sync = () => {
            setBgmMutedState(isBgmMuted());
            setBgmVolState(Math.round(getBgmVolume() * 100));
            setSfxMutedState(isSfxMuted());
            setSfxVolState(Math.round(getSfxVolume() * 100));
        };
        window.addEventListener("duoclongo:audio-mixer-changed", sync);
        window.addEventListener("duoclongo:sfx-mute-changed", sync);
        window.addEventListener("storage", sync);
        return () => {
            window.removeEventListener("duoclongo:audio-mixer-changed", sync);
            window.removeEventListener("duoclongo:sfx-mute-changed", sync);
            window.removeEventListener("storage", sync);
        };
    }, []);

    const handleToggleBgm = () => {
        const next = !bgmMuted;
        setBgmMuted(next);
        setBgmMutedState(next);
        playNavTapSound();
    };

    const handleBgmSlider = (event) => {
        const pct = Math.max(0, Math.min(100, Number(event.target.value) || 0));
        setBgmVolState(pct);
        setBgmVolume(pct / 100);
        if (pct > 0 && bgmMuted) {
            setBgmMuted(false);
            setBgmMutedState(false);
        }
    };

    const handleToggleSfx = () => {
        const next = !sfxMuted;
        setSfxMuted(next);
        setSfxMutedState(next);
        if (!next) playNavTapSound({ forceUnmuted: true });
    };

    const handleSfxSlider = (event) => {
        const pct = Math.max(0, Math.min(100, Number(event.target.value) || 0));
        setSfxVolState(pct);
        setSfxVolume(pct / 100);
        if (pct > 0 && sfxMuted) {
            setSfxMuted(false);
            setSfxMutedState(false);
        }
    };

    const idPrefix = `audio-mixer-${variant}`;

    return (
        <div className={`audio-mixer-controls is-${variant}`} data-testid={`audio-mixer-${variant}`}>
            <div className="audio-mixer-row">
                <div className="audio-mixer-row-head">
                    <button
                        type="button"
                        data-testid="mixer-bgm-mute-btn"
                        className={`audio-mixer-mute-btn${bgmMuted ? " is-muted" : ""}`}
                        aria-pressed={bgmMuted}
                        aria-label={bgmMuted ? "Unmute Music" : "Mute Music"}
                        onClick={handleToggleBgm}
                    >
                        {bgmMuted ? <VolumeX size={15} aria-hidden="true" /> : <Music size={15} aria-hidden="true" />}
                        <span>{bgmMuted ? "Music Muted" : "Mute Music"}</span>
                    </button>
                    <label className="audio-mixer-pct" htmlFor={`${idPrefix}-bgm`}>
                        {bgmMuted ? "0%" : `${bgmVol}%`}
                    </label>
                </div>
                <input
                    id={`${idPrefix}-bgm`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={bgmMuted ? 0 : bgmVol}
                    onChange={handleBgmSlider}
                    data-testid="mixer-bgm-volume"
                    className="audio-mixer-slider"
                    aria-label="Music volume"
                />
            </div>

            <div className="audio-mixer-row">
                <div className="audio-mixer-row-head">
                    <button
                        type="button"
                        data-testid="mixer-sfx-mute-btn"
                        className={`audio-mixer-mute-btn${sfxMuted ? " is-muted" : ""}`}
                        aria-pressed={sfxMuted}
                        aria-label={sfxMuted ? "Unmute Sound Effects" : "Mute Sound Effects"}
                        onClick={handleToggleSfx}
                    >
                        {sfxMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                        <span>{sfxMuted ? "SFX Muted" : "Mute SFX"}</span>
                    </button>
                    <label className="audio-mixer-pct" htmlFor={`${idPrefix}-sfx`}>
                        {sfxMuted ? "0%" : `${sfxVol}%`}
                    </label>
                </div>
                <input
                    id={`${idPrefix}-sfx`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={sfxMuted ? 0 : sfxVol}
                    onChange={handleSfxSlider}
                    data-testid="mixer-sfx-volume"
                    className="audio-mixer-slider"
                    aria-label="Sound effects volume"
                />
            </div>
        </div>
    );
}
