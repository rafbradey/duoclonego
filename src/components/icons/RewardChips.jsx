import AppIcon from "./AppIcon.jsx";

/** In-flow, atomic value/icon groups; usable inside narrow scrolling quest cards. */
export default function RewardChips({ diamonds, xp = 0, className = "" }) {
    return <span className={`reward-chips ${className}`.trim()}>
        {diamonds != null && <span className="quest-reward-chip" aria-label={`+${diamonds} diamonds`}>+{diamonds}<AppIcon name="diamond" size={13} /></span>}
        {xp > 0 && <span className="quest-reward-chip" aria-label={`+${xp} XP`}>+{xp} XP<AppIcon name="xp" size={13} /></span>}
    </span>;
}
