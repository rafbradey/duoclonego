import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function loadLocalEnv() {
    for (const envName of [".env", ".env.local"]) {
        const envPath = path.join(rootDir, envName);
        if (!fs.existsSync(envPath)) continue;
        for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
            const line = rawLine.trim();
            if (!line || line.startsWith("#") || !line.includes("=")) continue;
            const eq = line.indexOf("=");
            const key = line.slice(0, eq).trim();
            const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
            if (key && !process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

loadLocalEnv();

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const OUTPUT_FORMAT = "mp3_44100_128";
const outputDir = path.join(rootDir, "public", "audio", "sfx");
const manifestPath = path.join(rootDir, "src", "data", "sfxManifest.json");

export const STUDIO_SFX_CUES = [
    {
        id: "nav_tap",
        fileName: "nav_tap.mp3",
        durationSeconds: 0.5,
        promptInfluence: 0.7,
        defaultGain: 0.52,
        prompt: "Subtle ultra-crisp soft tactile wooden bubble click for modern mobile UI button press, very short dry studio foley, no reverb, no noise"
    },
    {
        id: "correct",
        fileName: "correct.mp3",
        durationSeconds: 0.7,
        promptInfluence: 0.65,
        defaultGain: 0.60,
        prompt: "Bright warm ascending two-note marimba and soft crystal bell confirmation chime, polished Duolingo-style correct answer UI sound, crisp dry studio mix"
    },
    {
        id: "incorrect",
        fileName: "incorrect.mp3",
        durationSeconds: 0.65,
        promptInfluence: 0.65,
        defaultGain: 0.58,
        prompt: "Clear warm low two-note descending wooden marimba error nudge, distinct non-harsh Duolingo-style wrong answer UI feedback, clean full-level dry studio recording"
    },
    {
        id: "heart_loss",
        fileName: "heart_loss.mp3",
        durationSeconds: 0.7,
        promptInfluence: 0.65,
        defaultGain: 0.52,
        prompt: "Soft warm descending glassy pulse with gentle low thump, subtle mobile learning game life-lost cue, clean studio production"
    },
    {
        id: "diamond_launch",
        fileName: "diamond_launch.mp3",
        durationSeconds: 0.6,
        promptInfluence: 0.65,
        defaultGain: 0.55,
        prompt: "Airy crystalline sparkle whoosh with bright delicate glass bell shimmer, polished mobile game gem reward launch SFX, clean studio mix"
    },
    {
        id: "quest_claim",
        fileName: "quest_claim.mp3",
        durationSeconds: 1.2,
        promptInfluence: 0.65,
        defaultGain: 0.54,
        prompt: "Joyful ascending crystal harp arpeggio and warm marimba flourish, polished mobile learning app quest reward claimed chime, clean studio audio"
    },
    {
        id: "purchase",
        fileName: "purchase.mp3",
        durationSeconds: 0.9,
        promptInfluence: 0.65,
        defaultGain: 0.68,
        prompt: "Crisp satisfying crystal gem chime and sparkling coin collect sound, sleek mobile game shop purchase confirmation, clean dry studio SFX"
    },
    {
        id: "equip_whoosh",
        fileName: "equip_whoosh.mp3",
        durationSeconds: 0.6,
        promptInfluence: 0.65,
        defaultGain: 0.52,
        prompt: "Smooth airy silk fabric swoosh finishing with a soft crisp tactile snap, modern game wardrobe item equip sound, clean studio foley"
    },
    {
        id: "match_success",
        fileName: "match_success.mp3",
        durationSeconds: 0.55,
        promptInfluence: 0.65,
        defaultGain: 0.55,
        prompt: "Crisp pleasant ascending wooden xylophone and crystal bell lock-in chime, tactile puzzle pair matched UI feedback, clean dry studio sound"
    },
    {
        id: "match_complete",
        fileName: "match_complete.mp3",
        durationSeconds: 1.1,
        promptInfluence: 0.65,
        defaultGain: 0.56,
        prompt: "Uplifting four-note ascending marimba and bright shimmering bell cascade, puzzle board cleared celebration cue, polished studio UI SFX"
    },
    {
        id: "victory_standard",
        fileName: "victory_standard.mp3",
        durationSeconds: 1.9,
        promptInfluence: 0.65,
        defaultGain: 0.66,
        prompt: "Warm celebratory ascending marimba, bright glockenspiel chimes, and gentle uplifting major-chord fanfare for completing a learning stage, polished mobile game jingle, clean studio master"
    },
    {
        id: "victory_platinum",
        fileName: "victory_platinum.mp3",
        durationSeconds: 2.4,
        promptInfluence: 0.65,
        defaultGain: 0.70,
        prompt: "Grand sparkling victory fanfare with shimmering harp arpeggio, bright crystal chimes, warm marimba, and triumphant major-chord swell for perfect mastery, polished mobile game master, clean studio audio"
    },
    {
        id: "streak_ignite",
        fileName: "streak_ignite.mp3",
        durationSeconds: 1.4,
        promptInfluence: 0.75,
        defaultGain: 0.22,
        prompt: "Warm punchy fire ignition whoosh erupting into a roaring blazing torch flame with crisp crackling embers and deep glowing campfire warmth, celebratory fire streak lit sound effect, no bells, no coins, no chimes, no music, clean dry studio foley"
    },
    {
        id: "streak_freeze",
        fileName: "streak_freeze.mp3",
        durationSeconds: 1.4,
        promptInfluence: 0.75,
        defaultGain: 0.38,
        prompt: "Crisp magical frost shield freezing over with shimmering crystalline ice crackle and cool airy winter wind whoosh locking into a protective ice barrier, polished mobile game streak freeze saved sound effect, no music, clean dry studio foley"
    },
    {
        id: "streak_broken",
        fileName: "streak_broken.mp3",
        durationSeconds: 1.2,
        promptInfluence: 0.72,
        defaultGain: 0.82,
        prompt: "Gentle soft dying campfire flame puffing out with a brief warm sizzling ember hiss and subtle soft low wooden sigh, calm non-harsh mobile learning game streak extinguished sound effect, clean dry studio foley"
    }
];

const args = process.argv.slice(2);
const force = args.includes("--force");
const cueFilter = args.find((a) => a.startsWith("--cue="))?.split("=")[1]?.trim().toLowerCase() || "";

if (!ELEVENLABS_API_KEY) {
    console.error("ERROR: ELEVENLABS_API_KEY not found in .env.local or environment.");
    process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });

async function generateCue(cue, attempt = 1) {
    const url = `https://api.elevenlabs.io/v1/sound-generation?output_format=${OUTPUT_FORMAT}`;
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
            text: cue.prompt,
            duration_seconds: cue.durationSeconds,
            prompt_influence: cue.promptInfluence
        })
    });

    if ((res.status === 429 || res.status >= 500) && attempt <= 4) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        return generateCue(cue, attempt + 1);
    }

    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`ElevenLabs SFX HTTP ${res.status} for "${cue.id}": ${body.slice(0, 240)}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1500) {
        throw new Error(`Unexpectedly small SFX MP3 (${buf.length} bytes) for "${cue.id}"`);
    }
    return buf;
}

const targets = cueFilter
    ? STUDIO_SFX_CUES.filter((c) => c.id === cueFilter)
    : STUDIO_SFX_CUES;

if (targets.length === 0) {
    console.error(`Unknown --cue=${cueFilter}. Available: ${STUDIO_SFX_CUES.map((c) => c.id).join(", ")}`);
    process.exit(1);
}

console.log("================================================================");
console.log("   LASA-QUEST — ELEVENLABS STUDIO SFX GENERATOR (44.1kHz/128k)");
console.log("================================================================");

let generated = 0;
let skipped = 0;

for (const cue of targets) {
    const filePath = path.join(outputDir, cue.fileName);
    if (!force && fs.existsSync(filePath) && fs.statSync(filePath).size >= 1500) {
        console.log(`  [skip] ${cue.id} (${fs.statSync(filePath).size} bytes)`);
        skipped += 1;
        continue;
    }
    const buf = await generateCue(cue);
    fs.writeFileSync(filePath, buf);
    generated += 1;
    console.log(`  [ok]   ${cue.id} -> public/audio/sfx/${cue.fileName} (${buf.length} bytes, ${cue.durationSeconds}s)`);
    await new Promise((r) => setTimeout(r, 200));
}

// Write compact runtime manifest (preserving previously calibrated defaultGain values)
const existingManifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : { cues: {} };
const nowIso = new Date().toISOString();
const manifest = {
    provider: "ElevenLabs",
    format: OUTPUT_FORMAT,
    generatedAt: nowIso,
    cues: {}
};

let totalBytes = 0;
for (const cue of STUDIO_SFX_CUES) {
    const filePath = path.join(outputDir, cue.fileName);
    const size = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
    totalBytes += size;
    const preservedGain = existingManifest?.cues?.[cue.id]?.defaultGain;
    manifest.cues[cue.id] = {
        path: `/audio/sfx/${cue.fileName}`,
        durationSeconds: cue.durationSeconds,
        defaultGain: typeof preservedGain === "number" ? preservedGain : cue.defaultGain,
        fileSizeBytes: size
    };
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("================================================================");
console.log(`COMPLETE: generated=${generated}, skipped=${skipped}, totalSize=${(totalBytes / 1024).toFixed(1)} KB`);
console.log("Updated: src/data/sfxManifest.json");
console.log("================================================================");
