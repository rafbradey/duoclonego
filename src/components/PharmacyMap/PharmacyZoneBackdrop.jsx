import { getZoneBackdropAssets } from "../../config/zoneAssets.js";

function Shelf({ x, y, width = 170, label }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <rect width={width} height="100" rx="8" />
            {[32, 64].map((line) => <path key={line} d={`M8 ${line} H${width - 8}`} />)}
            {[16, 47, 78, 109].map((offset) => (
                <g key={offset} transform={`translate(${offset} 12)`}>
                    <rect width="17" height="17" rx="3" /><rect y="32" width="17" height="17" rx="3" />
                </g>
            ))}
            <text x="10" y="88">{label}</text>
        </g>
    );
}

export default function PharmacyZoneBackdrop({ zoneKey, isLocked }) {
    const { desktop, mobile } = getZoneBackdropAssets(zoneKey);
    if (desktop || mobile) {
        return (
            <picture className={`pharmacy-backdrop-picture ${isLocked ? "is-locked" : ""}`} aria-hidden="true">
                {mobile && <source media="(max-width: 768px)" srcSet={mobile} />}
                <img
                    src={desktop || mobile}
                    alt=""
                    className={`pharmacy-backdrop pharmacy-backdrop-art ${isLocked ? "is-locked" : ""}`}
                />
            </picture>
        );
    }

    return (
        <svg className={`pharmacy-backdrop ${isLocked ? "is-locked" : ""}`} viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect className="pharmacy-floor" x="12" y="12" width="876" height="496" rx="24" />
            <g className="pharmacy-floor-grid">
                {[100, 200, 300, 400, 500, 600, 700, 800].map((x) => <path key={x} d={`M${x} 20 V500`} />)}
                {[100, 200, 300, 400].map((y) => <path key={y} d={`M20 ${y} H880`} />)}
            </g>
            <g className="pharmacy-furniture">
                {zoneKey === "storage" && <>
                    <Shelf x={35} y={35} label="STOCK A–M" />
                    <Shelf x={550} y={35} label="STOCK N–Z" />
                    <g transform="translate(750 35)"><rect width="110" height="135" rx="10" /><path d="M0 60 H110 M90 20 V43 M90 80 V112" /><text x="14" y="30">COLD CHAIN</text></g>
                    <g transform="translate(330 400)"><rect width="90" height="65" rx="4" /><rect x="95" y="12" width="75" height="53" rx="4" /><path d="M0 0 L45 24 L90 0 M45 24 V65" /></g>
                    <path strokeDasharray="12 8" d="M35 480 H270 M600 480 H865" />
                </>}
                {zoneKey === "shelving" && <>
                    <Shelf x={35} y={35} label="hydrOXYzine" /><Shelf x={555} y={35} label="hydrALAZINE" />
                    <Shelf x={335} y={390} width={230} label="SEPARATE LOOK-ALIKE BINS" />
                    <path strokeDasharray="6 8" d="M230 35 V165 M535 35 V165" />
                    <rect x="745" y="45" width="110" height="105" rx="8" /><path d="M745 80 H855 M800 45 V150" />
                </>}
                {zoneKey === "prescription_counter" && <>
                    <rect x="40" y="35" width="820" height="105" rx="14" />
                    <rect x="55" y="46" width="130" height="70" rx="8" /><text x="70" y="90">Rx INTAKE</text>
                    <rect x="565" y="49" width="95" height="55" rx="5" /><path d="M610 104 V120 M590 120 H630" />
                    <rect x="700" y="78" width="75" height="40" rx="5" /><path d="M712 77 V55 H765 V77 M715 100 H760" />
                    <rect x="285" y="420" width="120" height="55" rx="8" /><rect x="425" y="420" width="120" height="55" rx="8" />
                    <path d="M780 415 Q815 470 850 415 Z M822 414 L845 385" /><text x="300" y="454">VERIFY Rx</text>
                </>}
                {zoneKey === "counseling_booth" && <>
                    <path strokeWidth="9" d="M40 175 V35 H860 V175 M680 35 V170" />
                    <rect x="65" y="60" width="150" height="90" rx="8" /><text x="80" y="96">MEDICATION</text><text x="80" y="116">SAFETY GUIDE</text>
                    <rect x="550" y="60" width="105" height="75" rx="30" />
                    <rect x="325" y="407" width="230" height="65" rx="20" /><path d="M350 473 V492 M530 473 V492" />
                    <rect x="745" y="80" width="95" height="60" rx="20" /><rect x="765" y="150" width="55" height="35" rx="12" />
                    <path d="M60 442 Q100 385 140 442 M100 412 V482" /><text x="345" y="448">PRIVATE CONSULTATION</text>
                </>}
            </g>
        </svg>
    );
}
