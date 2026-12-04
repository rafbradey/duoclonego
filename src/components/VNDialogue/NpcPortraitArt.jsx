import AppIcon from "../icons/AppIcon.jsx";

import { getNpcPortraitAsset } from "../../config/npcAssets.js";

/** PNG portraits automatically supersede these original cel-shaded busts. */
export default function NpcPortraitArt({ npcId, alt = "", className = "" }) {
    const image = getNpcPortraitAsset(npcId);
    if (image) return <img src={image} alt={alt} className={className} />;
    const base = String(npcId || "").replace(/_[abc]$/, "");
    const kind = { npc_shelving_nurse: "sam", npc_counter_pharmacist: "jordan", npc_booth_patient: "taylor" }[base];
    if (!kind) return <AppIcon name="profile" className={`vn-fallback-portrait ${className}`} aria-label={alt || "NPC portrait"} />;
    const sam = kind === "sam", jordan = kind === "jordan";
    const shirt = sam ? "#5aa0d6" : jordan ? "#faf6e9" : "#8d80c8";
    return <svg viewBox="0 0 200 200" role="img" aria-label={alt || `${sam ? "Sam" : jordan ? "Jordan" : "Taylor"} portrait`} className={`vn-fallback-portrait ${className}`}>
        <path d="M14 175Q0 86 47 39Q99 4 151 40Q204 80 187 175Q102 211 14 175" fill={sam ? "#bfdfee" : jordan ? "#b8ddd4" : "#d6c6ef"} />
        <g stroke="#382d30" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
            {sam && <ellipse cx="103" cy="35" rx="25" ry="20" fill="#493336" />}
            <path d={jordan ? "M57 104Q39 64 62 43Q66 26 88 32Q105 16 119 33Q150 24 148 61L145 109Z" : "M51 134Q40 54 68 39Q103 18 137 42Q159 60 151 139Z"} fill={jordan ? "#302d35" : sam ? "#493336" : "#754b3e"} />
            <path d="M77 104L75 132L124 132L122 104" fill="#dfac88" />
            <path d="M23 183Q22 139 75 126L100 145L124 126Q177 136 178 183Q99 211 23 183Z" fill={shirt} />
            <path d="M65 59Q102 43 137 59L133 91Q130 119 101 122Q72 119 67 92Z" fill="#efc5a3" />
            <path d="M62 63Q60 35 96 36Q126 29 140 62Q121 61 109 48Q90 63 62 63Z" fill={jordan ? "#302d35" : sam ? "#493336" : "#754b3e"} />
            <path d="M79 79L86 79M115 79L122 79M98 87L96 95L102 96M88 104Q102 114 115 103" fill="none" />
            {jordan && <><rect x="72" y="70" width="24" height="19" rx="6" fill="none" /><rect x="106" y="70" width="24" height="19" rx="6" fill="none" /><path d="M96 77L106 77M76 129L89 183M124 129L112 183" fill="none" /><path d="M88 138L100 146L114 137L110 183L92 183Z" fill="#30475b" /><circle cx="143" cy="151" r="12" fill="#e9bf62" /><text x="143" y="155" textAnchor="middle" stroke="none" fill="#382d30" fontSize="11" fontWeight="bold">Rx</text></>}
            {sam && <><path d="M72 131Q60 164 85 165Q109 163 120 133M85 165L115 175" fill="none" stroke="#d3e6ec" strokeWidth="5" /><circle cx="117" cy="175" r="7" fill="#608290" /><rect x="135" y="150" width="20" height="26" rx="3" fill="#fff6dc" /><path d="M140 160L149 160M140 166L149 166" /></>}
            {!sam && !jordan && <><path d="M78 130L100 149L123 130L114 184L86 184Z" fill="#fff1dc" /><path d="M115 151L148 145L157 180L121 187Z" fill="#fffaf0" /><path d="M125 159L145 155M127 166L146 162M129 173L148 169" stroke="#a0a8b6" /><path d="M46 176Q68 156 94 180M155 178Q147 167 134 178" fill="none" /></>}
        </g>
    </svg>;
}
