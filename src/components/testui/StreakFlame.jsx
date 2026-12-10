/**
 * Crisp Duolingo-inspired geometric flame SVG supporting 3 states:
 * - "dead": extinguished slate-gray dormant flame
 * - "igniting": burst animation lighting up from dead slate to vibrant amber-gold
 * - "lit": warm active streak flame with gentle calm sway
 */
export default function StreakFlame({ state = "lit", size = 96, className = "" }) {
    const isDead = state === "dead";
    const isIgniting = state === "igniting";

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
                {/* Ground shadow disc */}
                <ellipse cx="50" cy="96" rx="22" ry="6" className="duo-flame-shadow" />

                {/* Ignition burst sparks (visible during igniting) */}
                <g className="duo-flame-sparks">
                    <circle cx="20" cy="36" r="4" className="duo-flame-spark s1" />
                    <circle cx="82" cy="30" r="3.5" className="duo-flame-spark s2" />
                    <circle cx="50" cy="8" r="4.2" className="duo-flame-spark s3" />
                    <circle cx="24" cy="70" r="3" className="duo-flame-spark s4" />
                    <circle cx="78" cy="68" r="3.2" className="duo-flame-spark s5" />
                </g>

                {/* Base Dead Flame Silhouette (always underneath for clean ignition wipe) */}
                <path
                    d="M50 12C53 24 44 33 38 39C35 35 33 30 33 25C23 36 18 49 18 61C18 80 32 94 50 94C68 94 82 80 82 61C82 40 66 23 50 12Z"
                    className="duo-flame-dead-body"
                />
                <path
                    d="M50 56C43 62 39 69 39 76C39 83 44 88 50 88C56 88 61 83 61 76C61 69 57 62 50 56Z"
                    className="duo-flame-dead-core"
                />

                {/* Lit Amber-Orange Flame (scales/ignites up from bottom when active) */}
                {!isDead && (
                    <g className={`duo-flame-lit-group${isIgniting ? " is-igniting" : ""}`}>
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
            </svg>
        </span>
    );
}
