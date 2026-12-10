import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

for (const envName of [".env", ".env.local"]) {
    const envPath = path.join(rootDir, envName);
    if (!fs.existsSync(envPath)) continue;
    for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#") || !line.includes("=")) continue;
        const eq = line.indexOf("=");
        const key = line.slice(0, eq).trim();
        const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
        if (key && !process.env[key]) process.env[key] = val;
    }
}

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
if (!ELEVENLABS_API_KEY) {
    console.error("ERROR: ELEVENLABS_API_KEY missing.");
    process.exit(1);
}

const OUTPUT_FORMAT = "mp3_44100_128";
const labDir = path.join(rootDir, "public", "audio", "sfx", "lab");
const manifestPath = path.join(rootDir, "src", "data", "sfxLabTakes.json");
fs.mkdirSync(labDir, { recursive: true });

const LAB_TAKES = [
    {
        id: "streak_torch_live",
        targetCue: "streak_ignite",
        label: "Take 1 — Torch Whoosh + Crackle (Active Live)",
        styleNote: "Warm punchy fire ignition whoosh erupting into a blazing torch flame with crisp ember crackle. Zero bells/coins.",
        path: "/audio/sfx/streak_ignite.mp3",
        outPath: path.join(rootDir, "public", "audio", "sfx", "streak_ignite.mp3"),
        durationSeconds: 1.4,
        promptInfluence: 0.75,
        defaultGain: 0.72,
        isLive: true,
        prompt: "Warm punchy fire ignition whoosh erupting into a roaring blazing torch flame with crisp crackling embers and deep glowing campfire warmth, celebratory fire streak lit sound effect, no bells, no coins, no chimes, no music, clean dry studio foley"
    },
    {
        id: "streak_match_blaze",
        targetCue: "streak_ignite",
        label: "Take 2 — Match Strike -> Campfire Flare",
        styleNote: "Crisp wooden match strike sparking into a lively blazing bonfire flare with sizzling embers.",
        path: "/audio/sfx/lab/streak_match_blaze.mp3",
        outPath: path.join(labDir, "streak_match_blaze.mp3"),
        durationSeconds: 1.5,
        promptInfluence: 0.75,
        defaultGain: 0.72,
        isLive: false,
        prompt: "Crisp wooden match strike sparking into a bright blazing bonfire whoosh with lively sizzling embers and warm flame crackle, energetic game streak lit fire sound effect, no metallic chimes, no coins, no bells, clean studio audio"
    },
    {
        id: "streak_inferno_burst",
        targetCue: "streak_ignite",
        label: "Take 3 — Bold Inferno Ignition Swell",
        styleNote: "Dramatic deep fire burst ignition whoosh with roaring flame swell and bright fiery ember tail.",
        path: "/audio/sfx/lab/streak_inferno_burst.mp3",
        outPath: path.join(labDir, "streak_inferno_burst.mp3"),
        durationSeconds: 1.5,
        promptInfluence: 0.75,
        defaultGain: 0.72,
        isLive: false,
        prompt: "Bold dramatic fire burst ignition whoosh with roaring flame swell and bright fiery ember crackle tail, satisfying epic streak flame lit game sound effect, zero coins, zero bells, zero high metallic pings, clean dry studio foley"
    }
];

async function generateClip(take, attempt = 1) {
    const res = await fetch(`https://api.elevenlabs.io/v1/sound-generation?output_format=${OUTPUT_FORMAT}`, {
        method: "POST",
        headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
            text: take.prompt,
            duration_seconds: take.durationSeconds,
            prompt_influence: take.promptInfluence
        })
    });
    if ((res.status === 429 || res.status >= 500) && attempt <= 4) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        return generateClip(take, attempt + 1);
    }
    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} for ${take.id}: ${body.slice(0, 220)}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1500) throw new Error(`Small MP3 (${buf.length} bytes) for ${take.id}`);
    return buf;
}

const manifest = {
    generatedAt: new Date().toISOString(),
    takes: []
};

for (const take of LAB_TAKES) {
    const buf = await generateClip(take);
    fs.writeFileSync(take.outPath, buf);
    console.log(`[ok] ${take.id} -> ${take.path} (${buf.length} bytes, ${take.durationSeconds}s)`);
    manifest.takes.push({
        id: take.id,
        targetCue: take.targetCue,
        label: take.label,
        styleNote: take.styleNote,
        path: take.path,
        durationSeconds: take.durationSeconds,
        defaultGain: take.defaultGain,
        fileSizeBytes: buf.length,
        isLive: take.isLive
    });
    await new Promise((r) => setTimeout(r, 250));
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

// Sync streak_ignite fileSizeBytes in src/data/sfxManifest.json
const sfxManifestPath = path.join(rootDir, "src", "data", "sfxManifest.json");
const sfxManifest = JSON.parse(fs.readFileSync(sfxManifestPath, "utf8"));
const liveTake = manifest.takes.find((t) => t.isLive);
if (liveTake && sfxManifest.cues) {
    sfxManifest.cues.streak_ignite = {
        path: "/audio/sfx/streak_ignite.mp3",
        durationSeconds: liveTake.durationSeconds,
        defaultGain: liveTake.defaultGain,
        fileSizeBytes: liveTake.fileSizeBytes
    };
    fs.writeFileSync(sfxManifestPath, JSON.stringify(sfxManifest, null, 2) + "\n", "utf8");
}
console.log("Updated src/data/sfxLabTakes.json and src/data/sfxManifest.json");
