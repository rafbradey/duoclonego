const ICON_ALIASES = {
    "rapid-reflex": "rapid-reflex",
    "weakness-repair": "weakness-repair",
    "daily-review": "daily-review",
    "ear-training": "ear-training",
    "pairs-reference": "pairs-reference",
    "daily-quests": "daily-quests",
    daily: "daily-quests",
    "progression-quests": "progression-quests",
    progression: "progression-quests",
    "global-achievements": "global-achievements",
    global: "global-achievements",
    "lasa-badges": "lasa-badges",
    badges: "lasa-badges",
    shop: "shop",
    inventory: "shop",
    settings: "settings",
    security: "settings",
    demo: "settings",
    profile: "profile",
    analytics: "weakness-repair",
    audio: "ear-training",
    cohort: "pairs-reference",
    admin: "progression-quests"
};

/**
 * Renders a crisp, high-resolution, programmatically generated looping WebP icon
 * (144x144 @ 2x DPR, ~30fps) with automatic static PNG fallback under prefers-reduced-motion.
 */
export function AnimatedIcon({ name, size = 64, className = "", label = "" }) {
    const slug = ICON_ALIASES[name] || "profile";
    const animatedSrc = `/testui-anims/${slug}.webp`;
    const staticSrc = `/testui-anims/${slug}-static.png`;

    return (
        <span
            className={`testui-anim-icon-stage${className ? ` ${className}` : ""}`}
            style={{ "--testui-icon-size": `${size}px` }}
            aria-hidden={label ? undefined : "true"}
        >
            <picture className="testui-anim-picture">
                <source media="(prefers-reduced-motion: reduce)" srcSet={staticSrc} />
                <img
                    src={animatedSrc}
                    alt={label}
                    width={size}
                    height={size}
                    decoding="async"
                    draggable="false"
                    className="testui-anim-img"
                />
            </picture>
        </span>
    );
}

export default AnimatedIcon;
