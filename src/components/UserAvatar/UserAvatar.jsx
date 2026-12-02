import { AudioLines, BadgeCheck, Crown, Cross, ShieldCheck, Stethoscope, Type } from "lucide-react";
import { getAvatarById, getEmblemById, getProfileBorderById } from "../../data/customizations.js";
import maleAvatar from "../../assets/avatars/default_avatar_male.png";
import femaleAvatar from "../../assets/avatars/default_avatar_female.png";
import "./UserAvatar.css";

const emblemIcons = { letters: Type, audio: AudioLines, check: BadgeCheck, clinical: Cross, crown: Crown };

export default function UserAvatar({ avatarId, emblemId = null, borderId = null, displayName = "Learner", size = 44, className = "" }) {
    const activeBorder = getProfileBorderById(borderId);
    const avatar = getAvatarById(avatarId) || getAvatarById("default_male");
    const emblem = getEmblemById(emblemId);
    const EmblemIcon = emblemIcons[emblem?.icon] || BadgeCheck;
    return (
        <span className={`user-avatar ${activeBorder && !activeBorder.isDefault ? `border-${borderId}` : ""} ${className}`} style={{ "--avatar-size": `${size}px`, "--avatar-color": avatar.color }}>
            {activeBorder && !activeBorder.isDefault && <span className="avatar-border-ring" aria-hidden="true" />}
            {avatar.isDefault ? <img src={avatar.id === "default_female" ? femaleAvatar : maleAvatar} alt={`${displayName}'s avatar: ${avatar.name}`} /> : (
                <svg className="user-avatar-illustration" viewBox="0 0 80 80" role="img" aria-label={`${displayName}'s avatar: ${avatar.name}`}>
                    <circle cx="40" cy="40" r="38" fill={avatar.color} />
                    <circle cx="40" cy="25" r="12" fill="#f3cfac" />
                    <path d="M16 71 Q14 44 40 43 Q66 44 64 71" fill="#f4f5ee" />
                    <path d="M35 43 L40 64 L45 43 M40 64 V74" stroke="#31556b" strokeWidth="2" fill="none" />
                    {avatar.icon === "coat" && <path d="M49 52 V63 M44 57 H54" stroke={avatar.color} strokeWidth="4" />}
                    {avatar.icon === "mortar" && <g fill={avatar.color}><path d="M25 56 H56 Q52 70 41 70 Q30 70 25 56" /><path d="M43 56 L54 44 L58 48 L48 59" /></g>}
                    {avatar.icon === "stethoscope" && <Stethoscope x={25} y={47} width={30} height={28} color={avatar.color} strokeWidth={2.5} />}
                    {avatar.icon === "shield" && <ShieldCheck x={26} y={46} width={28} height={28} color={avatar.color} strokeWidth={2.5} />}
                    {avatar.icon === "platinum" && <><Crown x={24} y={3} width={32} height={20} fill="#e4faff" color="#345b6b" /><path d="M49 52 V65 M43 58 H55" stroke={avatar.color} strokeWidth="4" /></>}
                </svg>
            )}
            {emblem && <span className="user-avatar-emblem" style={{ backgroundColor: emblem.color }} role="img" aria-label={emblem.name} title={emblem.name}><EmblemIcon size={14} aria-hidden="true" /></span>}
        </span>
    );
}
