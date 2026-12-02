import { Link } from "react-router";
import { BookOpen, CheckCircle2, Compass, Info, Lock, Star, Trophy, UserRound } from "lucide-react";
import { isNpcAvailable } from "../../services/npcService.js";
import { isLevelUnlocked } from "../../services/lessonService.js";
import { getNpcPortraitAsset } from "../../config/npcAssets.js";
import PharmacyZoneBackdrop from "./PharmacyZoneBackdrop.jsx";
import "./PharmacyMap.css";

function isCompleted(user, id) {
    return (user?.completed_lessons || []).some((entry) => entry.replace(/^lesson_/, "level_") === id);
}

function StarBadge({ stars }) {
    return (
        <span className={`pharmacy-star-badge ${stars === 4 ? "platinum" : ""}`} aria-label={stars === 4 ? "4-Star Platinum · 0 errors" : `${stars} of 4 stars`}>
            {Array.from({ length: stars === 4 ? 4 : 3 }, (_, i) => <Star key={i} size={10} fill={i < stars ? "currentColor" : "none"} />)}
            <span>{stars === 4 ? "4★ Platinum" : `${stars}★`}</span>
        </span>
    );
}

export default function PharmacyMap({ unit, unitIdx, zone, user, isUnitUnlocked, unitMastery, prevUnitMastery, activeProgressionQuests = [], onAttemptLevel, onOpenOverview, onOpenGuidebook, onOpenBriefing, onSelectNpc }) {
    const levels = unit.levels || [];
    const completed = levels.map((level) => isCompleted(user, level.id));
    const npcCompleted = (user?.completed_npcs || []).includes(zone.npcPin.id);
    const { available: npcAvailable } = isNpcAvailable(zone.npcPin, unit, user, isUnitUnlocked);

    return (
        <section className="pharmacy-zone" style={{ "--zone-accent": zone.accentColor }} aria-labelledby="pharmacy-zone-title">
            <header className="pharmacy-zone-header">
                <div>
                    <p className="pharmacy-eyebrow">ZONE {zone.unitNumber} • {zone.zoneName.toUpperCase()}</p>
                    <h1 id="pharmacy-zone-title">{zone.zoneSubtitle}</h1>
                    <p className="pharmacy-unit-subtitle">{unit.description || unit.title}</p>
                    <div className={`pharmacy-mastery-pill ${unitMastery.isUnitMastered ? "platinum" : ""}`}>
                        <Star size={14} fill="currentColor" />
                        <span>{unitMastery.earnedStars} / {unitMastery.maxStars} Stars</span>
                        <span>{unitMastery.platinumLevels}/{unitMastery.totalLevels} Platinum</span>
                    </div>
                </div>
                <div className="pharmacy-zone-actions">
                    {isUnitUnlocked && <button type="button" className="pharmacy-briefing-button" onClick={onOpenBriefing}><UserRound size={16} /> BRIEFING</button>}
                    <button type="button" onClick={onOpenOverview}><Info size={16} /> OVERVIEW</button>
                    <button type="button" onClick={onOpenGuidebook}><BookOpen size={16} /> GUIDEBOOK</button>
                </div>
            </header>

            {unitIdx > 0 && !isUnitUnlocked && prevUnitMastery && (
                <div className="pharmacy-gate-banner" role="status">
                    <Lock size={20} />
                    <p>Earn 4-Star Platinum (0 errors) in all {prevUnitMastery.totalLevels} stages of Zone {unitIdx} (<strong>{prevUnitMastery.earnedStars}/{prevUnitMastery.maxStars} Stars</strong>) to unlock {zone.zoneName}.</p>
                </div>
            )}

            {activeProgressionQuests.length > 0 && (
                <nav className="pharmacy-zone-quests" aria-label="Zone progression quests">
                    {activeProgressionQuests.map((quest) => (
                        <Link key={quest.id} to="/quests" className={quest.canClaim ? "claimable" : ""}>
                            <Compass size={15} /><span>{quest.title} · {quest.canClaim ? "Reward ready" : `${quest.current}/${quest.target}`}</span>
                        </Link>
                    ))}
                </nav>
            )}

            <div className={`pharmacy-map-canvas ${!isUnitUnlocked ? "zone-locked" : ""}`}>
                <PharmacyZoneBackdrop zoneKey={zone.zoneKey} isLocked={!isUnitUnlocked} />
                <svg className="pharmacy-path-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    {zone.nodePositions.slice(0, -1).map((position, i) => {
                        const next = zone.nodePositions[i + 1];
                        const middle = (position.x + next.x) / 2;
                        const done = isUnitUnlocked && completed[i] && completed[i + 1];
                        return <path key={i} className={done ? "segment-completed" : "segment-locked"} d={`M ${position.x} ${position.y} C ${middle} ${position.y}, ${middle} ${next.y}, ${next.x} ${next.y}`} vectorEffect="non-scaling-stroke" />;
                    })}
                </svg>

                {levels.map((level, index) => {
                    const pos = zone.nodePositions[index];
                    const mastery = level.type === "unit_mastery" || level.isMasteryLevel;
                    const unlocked = isUnitUnlocked && isLevelUnlocked(level, user);
                    const done = completed[index];
                    const rawStars = Number(user?.level_stars?.[level.id]);
                    const stars = Number.isFinite(rawStars) ? Math.min(4, Math.max(0, rawStars)) : 0;
                    const targetQuests = activeProgressionQuests.filter((quest) => quest.id.endsWith("stages_1_3") ? index < 3 && !done : quest.id.endsWith("_mastery") && stars < 4);
                    const route = mastery ? `/unit/${unit.id}/mastery` : `/lesson/${level.id}`;
                    const state = !unlocked ? "locked" : done ? "completed" : "active";
                    const Icon = !unlocked ? Lock : done ? CheckCircle2 : mastery ? Trophy : Star;
                    return (
                        <div key={level.id} id={level.id} tabIndex={-1} className={`pharmacy-map-node ${state} ${mastery ? "capstone" : ""}`} style={{ "--node-x": `${pos.x}%`, "--node-y": `${pos.y}%`, "--node-order": index }} onFocus={() => window.dispatchEvent(new CustomEvent("duoclongo:active-level", { detail: { levelId: level.id } }))}>
                            <div className="pharmacy-node-control">
                                {unlocked ? (
                                    <Link data-onboarding-target={level.id === "level_001" ? "first-stage-node" : undefined} to={route} className="pharmacy-node-circle" onClick={(event) => onAttemptLevel(event, level)} aria-label={`${done ? "Review" : "Start"} ${mastery ? "Unit Mastery" : `Stage ${index + 1}`}: ${level.title}`}>
                                        <Icon size={26} />
                                    </Link>
                                ) : (
                                    <button type="button" className="pharmacy-node-circle" disabled aria-label={`${level.title} is locked`}><Icon size={25} /></button>
                                )}
                                {targetQuests.length > 0 && <span className="pharmacy-node-quest" role="img" aria-label={`Quest: ${targetQuests.map((quest) => quest.title).join(", ")}`} title={targetQuests.map((quest) => quest.title).join(" · ")}><Compass size={13} /></span>}
                            </div>
                            <span className="pharmacy-stage-label">{mastery ? "UNIT MASTERY" : `STAGE ${index + 1}`}</span>
                            {done ? <StarBadge stars={stars} /> : unlocked ? <span className="pharmacy-xp-tag">+{level.xp} XP</span> : <span className="pharmacy-locked-label">Locked</span>}
                            <span className="pharmacy-node-title" title={level.title}>{level.title}</span>
                        </div>
                    );
                })}

                <button type="button" className={`pharmacy-npc-pin ${npcAvailable ? "available" : "encounter-locked"}`} style={{ "--node-x": `${zone.npcPin.x}%`, "--node-y": `${zone.npcPin.y}%` }} onClick={() => onSelectNpc(zone.npcPin)} aria-label={`${npcAvailable ? "Assist" : "View unlock requirements for"} ${zone.npcPin.role}: ${zone.npcPin.challengeMode}`}>
                    <span className="pharmacy-npc-icon">
                        {getNpcPortraitAsset(zone.npcPin.id) ? (
                            <img src={getNpcPortraitAsset(zone.npcPin.id)} alt="" className="pharmacy-npc-pin-portrait" />
                        ) : (
                            <UserRound size={22} />
                        )}
                    </span>
                    <span><strong>{zone.npcPin.role}</strong><small>{npcCompleted ? "Completed" : npcAvailable ? "NPC · Assist" : "NPC · Clear Stage 1"}</small></span>
                    {npcCompleted ? <CheckCircle2 size={15} /> : !npcAvailable ? <Lock size={12} /> : null}
                </button>
            </div>
            <p className="pharmacy-map-caption">Follow the path · 5 stages + Unit Mastery · 4-Star Platinum in every stage opens the next zone</p>
        </section>
    );
}
