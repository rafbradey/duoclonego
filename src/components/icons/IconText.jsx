import { Fragment } from "react";
import AppIcon from "./AppIcon.jsx";

const emojiIcons = Object.freeze({ "💎": "diamond", "❤️": "heart", "❤": "heart", "🔥": "streak", "🏆": "trophy", "💡": "insight", "🎨": "theme-palette", "⚡": "xp" });
// Only presentation uses this adapter. Legacy service/model text and spoken clinical data stay intact.
export default function IconText({ children, size = 14, rewards = false }) {
    if (typeof children !== "string") return children;
    const parts = children.split(/(💎|❤️|❤|🔥|🏆|💡|🎨|⚡|\+\d[\d,]*\s+(?:diamonds?|gems?|XP))/gi);
    return parts.map((part, index) => {
        const name = Object.hasOwn(emojiIcons, part) ? emojiIcons[part] : null;
        if (name) return <AppIcon key={index} name={name} size={size} />;
        const reward = rewards && part.match(/^(\+\d[\d,]*)\s+(diamonds?|gems?|XP)$/i);
        return reward ? <span key={index} className="quest-reward-chip" aria-label={part}>{reward[1]}<AppIcon name={reward[2].toUpperCase() === "XP" ? "xp" : "diamond"} size={size} />{reward[2].toUpperCase() === "XP" ? " XP" : null}</span> : <Fragment key={index}>{part}</Fragment>;
    });
}
