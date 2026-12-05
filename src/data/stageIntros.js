/** Short station briefings only; no scoring or progression side effects. */
export function buildStageIntroScene({ lesson, unit, zone } = {}) {
    if (!lesson || lesson.isPractice || !zone) return null;
    const npc = zone.npcPin;
    if (!npc) return null;
    const name = npc.name.split(" (")[0];
    const isMastery = Boolean(lesson.isMasteryLevel || lesson.type === "unit_mastery" || lesson.id?.includes("mastery"));
    const index = unit?.normalLevels?.findIndex((level) => level.id === lesson.id?.replace(/^lesson_/, "level_"));
    const stageNum = index >= 0 ? index + 1 : Number(lesson.levelNumber) || 1;
    const stageCues = ["Read both full names and look for the letters that differ.", "Build the capitals one part at a time.", "Listen to the whole name, then compare the capital letters.", "Try the capital letters from memory, then check the whole name.", "Read the whole name back to check that it is the one you meant."];
    const stationCue = { storage: "Check each stock label before restocking.", shelving: "Read the distinguishing letters before choosing a shelf bin.", prescription_counter: "Match the full drug name and strength to the order.", counseling_booth: "Listen carefully, then confirm the full medication name." }[zone.zoneKey];
    const npcBeat = (text) => ({ speakerName: name, speakerRole: npc.role, portraitSrc: null, accentColor: zone.accentColor, text });
    const lines = isMastery ? [npcBeat(`You've reached the final ${zone.zoneName} stage. Well done!`),
        { speakerName: "Pilly", expression: "happy", text: "Aim for no mistakes to earn 3-Star Platinum!" },
        npcBeat("Take a breath and check each full name. You’ve got this!")]
        : [npcBeat(`Welcome to ${zone.zoneName}! Let’s get ready for Stage ${stageNum}.`),
            { speakerName: "Pilly", expression: "guide", text: stageCues[stageNum - 1] || stationCue || "Read the full name and double-check the distinguishing letters." }];
    return { stageCast: { left: { speakerName: "Pilly", speakerRole: "Pharmacy Mentor", accentColor: "#2ecc71" }, right: { speakerName: name, speakerRole: npc.role, npcId: npc.id, portraitAlt: npc.name, accentColor: zone.accentColor } },
        badgeText: `${zone.zoneName} · ${isMastery ? "Unit Mastery" : `Stage ${stageNum}`}`, lines };
}
