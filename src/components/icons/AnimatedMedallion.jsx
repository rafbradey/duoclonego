import "./AnimatedMedallion.css";

const MEDALLION_ASSETS = Object.freeze({
    "daily-quests": "daily-quests",
    daily: "daily-quests",
    streak: "daily-quests",
    "progression-quests": "progression-quests",
    progression: "progression-quests",
    "global-achievements": "global-achievements",
    achievements: "global-achievements",
    global: "global-achievements",
    "lasa-badges": "lasa-badges",
    badges: "lasa-badges",
    "daily-review": "daily-review",
    "weakness-repair": "weakness-repair",
    "rapid-reflex": "rapid-reflex",
    "ear-training": "ear-training",
    "pairs-reference": "pairs-reference"
});

/**
 * Renders a migrated 30fps supersampled animated WebP medallion (144x144 @2x)
 * with an automatic static PNG fallback under prefers-reduced-motion.
 * Intended strictly for Achievements, Quests, Badges, and Streak stat cards — never in nav bars.
 */
export default function AnimatedMedallion({ name = "daily-quests", size = 48, className = "", label = "" }) {
    const slug = MEDALLION_ASSETS[name] || "daily-quests";
    const animatedSrc = `/animated-icons/${slug}.webp`;
    const staticSrc = `/animated-icons/${slug}-static.png`;

    return (
        <span
            className={`animated-medallion${className ? ` ${className}` : ""}`}
            style={{ "--medallion-size": `${size}px` }}
            data-animated-medallion={slug}
            aria-hidden={label ? undefined : "true"}
        >
            <picture className="animated-medallion-picture">
                <source media="(prefers-reduced-motion: reduce)" srcSet={staticSrc} />
                <img
                    src={animatedSrc}
                    alt={label}
                    width={size}
                    height={size}
                    decoding="async"
                    draggable="false"
                    className="animated-medallion-img"
                />
            </picture>
        </span>
    );
}
