/**
 * Geometric streak flame SVG supporting full choreographed animation states:
 * - "dead": extinguished dormant flame
 * - "igniting": fiery burst lighting up from dormant to active accent flame
 * - "lit": warm active streak flame with gentle calm sway
 * - "freeze_risk": flickering weakened flame with gathering frost aura (pre-freeze)
 * - "freezing": dramatic crystalline ice-shield encasement + 6 radial frost shards + sheen sweep
 * - "frozen": calm crystalline hover with preserved inner ember pulse & twinkling frost glints
 * - "dying": sputtering shrinking flame right before extinguishing
 * - "extinguishing": crack draw-in + billowing smoke wisps
 * - "broken": calm extinguished cracked ash flame with gentle rising smoke
 */
export default function StreakFlame({ state = "lit", size = 96, className = "" }) {
    const isDead = state === "dead";
    const isIgniting = state === "igniting";
    const isFreezeRisk = state === "freeze_risk";
    const isFreezing = state === "freezing";
    const isFrozen = state === "frozen";
    const isDying = state === "dying";
    const isExtinguishing = state === "extinguishing";
    const isBroken = state === "broken";

    const showWarmFlame = state === "lit" || isIgniting || isFreezeRisk || isDying;
    const showIceCrystal = isFreezing || isFrozen;
    const showBrokenAsh = isExtinguishing || isBroken;

    return (
        <span
            className={`duo-flame-wrap is-${state}${className ? ` ${className}` : ""}`}
            style={{ "--flame-size": `${size}px` }}
            aria-hidden="true"
        >
            <svg
                width={size}
                height={size}
                viewBox="0 0 100 108"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="duo-flame-svg"
            >
                <ellipse cx="50" cy="96" rx="22" ry="6" className="duo-flame-shadow" />

                {/* Gathering frost ring during pre-freeze & freezing */}
                {(isFreezeRisk || showIceCrystal) && (
                    <ellipse cx="50" cy="94" rx="30" ry="9" className="duo-frost-ground-ring" />
                )}

                {/* Fiery ignition sparks */}
                <g className="duo-flame-sparks">
                    <circle cx="20" cy="36" r="4" className="duo-flame-spark s1" />
                    <circle cx="82" cy="30" r="3.5" className="duo-flame-spark s2" />
                    <circle cx="50" cy="8" r="4.2" className="duo-flame-spark s3" />
                    <circle cx="24" cy="70" r="3" className="duo-flame-spark s4" />
                    <circle cx="78" cy="68" r="3.2" className="duo-flame-spark s5" />
                </g>

                {/* Base dormant flame silhouette */}
                <path
                    d="M50 12C53 24 44 33 38 39C35 35 33 30 33 25C23 36 18 49 18 61C18 80 32 94 50 94C68 94 82 80 82 61C82 40 66 23 50 12Z"
                    className="duo-flame-dead-body"
                />
                <path
                    d="M50 56C43 62 39 69 39 76C39 83 44 88 50 88C56 88 61 83 61 76C61 69 57 62 50 56Z"
                    className="duo-flame-dead-core"
                />

                {/* Active / Igniting / Flickering / Dying warm flame */}
                {showWarmFlame && !isDead && (
                    <g
                        className={`duo-flame-lit-group${isIgniting ? " is-igniting" : ""}${isFreezeRisk ? " is-flickering" : ""}${isDying ? " is-dying" : ""}`}
                    >
                        <path
                            d="M50 12C53 24 44 33 38 39C35 35 33 30 33 25C23 36 18 49 18 61C18 80 32 94 50 94C68 94 82 80 82 61C82 40 66 23 50 12Z"
                            className="duo-flame-lit-body"
                        />
                        <path
                            d="M50 54C42 61 38 69 38 77C38 84 43.4 89 50 89C56.6 89 62 84 62 77C62 69 58 61 50 54Z"
                            className="duo-flame-lit-core"
                        />
                    </g>
                )}

                {/* Choreographed Crystalline Streak Freeze Shield */}
                {showIceCrystal && (
                    <g className={`duo-flame-frozen-group${isFreezing ? " is-freezing" : " is-frozen-idle"}`}>
                        {/* Outer faceted ice shell */}
                        <path
                            d="M50 10C54 22 44 32 38 38C35 34 33 29 33 24C22 36 16 49 16 62C16 81 31 95 50 95C69 95 84 81 84 62C84 40 67 22 50 10Z"
                            className="duo-flame-frozen-body"
                        />
                        {/* Translucent geometric crystal facet planes */}
                        <path
                            d="M50 14L67 44L50 92L33 44Z"
                            className="duo-flame-ice-facet"
                        />
                        <path
                            d="M32 45L50 32L68 45L50 64Z"
                            className="duo-flame-ice-highlight"
                        />
                        {/* Safely preserved warm ember pulsing INSIDE the ice shield! */}
                        <path
                            d="M50 55C43 62 40 69 40 77C40 83.5 44.4 88 50 88C55.6 88 60 83.5 60 77C60 69 57 62 50 55Z"
                            className="duo-flame-preserved-ember"
                        />
                        {/* Radial crystal shards & twinkling ice stars */}
                        <g className="duo-frost-shards">
                            <path d="M14 26L21 26M17.5 22.5L17.5 29.5" className="duo-frost-shard f1" strokeWidth="2.6" strokeLinecap="round" />
                            <path d="M79 20L87 20M83 16L83 24" className="duo-frost-shard f2" strokeWidth="2.8" strokeLinecap="round" />
                            <path d="M47 4L53 4M50 1L50 7" className="duo-frost-shard f3" strokeWidth="2.6" strokeLinecap="round" />
                            <path d="M10 62L16 62M13 59L13 65" className="duo-frost-shard f4" strokeWidth="2.4" strokeLinecap="round" />
                            <path d="M84 58L90 58M87 55L87 61" className="duo-frost-shard f5" strokeWidth="2.5" strokeLinecap="round" />
                            <polygon points="73,36 76,41 73,46 70,41" className="duo-frost-diamond f6" />
                        </g>
                    </g>
                )}

                {/* Extinguished / Cracked Ash Flame + Billowing Smoke Wisps */}
                {showBrokenAsh && (
                    <g className={`duo-flame-broken-group${isExtinguishing ? " is-extinguishing" : ""}`}>
                        <path
                            d="M47 26L55 43L43 58L55 77"
                            className="duo-flame-crack"
                            strokeWidth="3.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M42 22C37 14 44 8 49 2"
                            className="duo-flame-smoke sm1"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                        <path
                            d="M54 20C60 13 54 7 58 1"
                            className="duo-flame-smoke sm2"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                        />
                        <circle cx="48" cy="14" r="2.6" className="duo-flame-ash-puff sm3" />
                    </g>
                )}
            </svg>
        </span>
    );
}
