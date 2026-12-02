/** Short station briefings only; no scoring or progression side effects. */
export function buildStageIntroScene({ lesson, unit, zone } = {}) {
    if (!lesson || lesson.isPractice || !zone) return null;
    const npc = zone.npcPin;
    if (!npc) return null;
    const name = npc.name.split(" (")[0];
    const isMastery = Boolean(lesson.isMasteryLevel || lesson.type === "unit_mastery" || lesson.id?.includes("mastery"));
    const index = unit?.normalLevels?.findIndex((level) => level.id === lesson.id?.replace(/^lesson_/, "level_"));
    const stageNum = index >= 0 ? index + 1 : Number(lesson.levelNumber) || 1;
    const focus = (lesson.title || lesson.name || "LASA safety").replace(/[.!?]+$/, "");
    const stageCues = ["Compare both full names before recognizing the pair.", "Build the distinguishing uppercase letters, one segment at a time.", "Listen to every syllable and check the Tall Man contrast.", "Recall the distinguishing letters before checking your reconstruction.", "Read the full name back to confirm the intended medication."];
    const stationCue = { storage: "Check each stock label before restocking.", shelving: "Read the distinguishing letters before choosing a shelf bin.", prescription_counter: "Match the full drug name and strength to the order.", counseling_booth: "Listen carefully, then confirm the full medication name." }[zone.zoneKey];
    const npcBeat = (text) => ({ speakerName: name, speakerRole: npc.role, portraitSrc: null, accentColor: zone.accentColor, text });
    const lines = isMastery ? [npcBeat(`You've reached the ${zone.zoneName} capstone. Well done!`),
        { speakerName: "Pilly", expression: "happy", text: "Aim for 0 errors to earn 4-Star Platinum station clearance!" },
        npcBeat("Take a breath, check every syllable, and show us your mastery!")]
        : [npcBeat(`Welcome to ${zone.zoneName}! Stage ${stageNum}: ${focus}.`),
            { speakerName: "Pilly", expression: "guide", text: stageCues[stageNum - 1] || stationCue || "Read the full name and double-check the distinguishing letters." }];
    return { stageCast: { left: { speakerName: "Pilly", speakerRole: "Pharmacy Mentor", accentColor: "#2ecc71" }, right: { speakerName: name, speakerRole: npc.role, npcId: npc.id, portraitAlt: npc.name, accentColor: zone.accentColor } },
        badgeText: `${zone.zoneName} · ${isMastery ? "Unit Mastery" : `Stage ${stageNum}`}`, lines };
}
