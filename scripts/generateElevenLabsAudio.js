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
// Strictly English-only model (1 language) so standalone Latin/pharma drug names
// NEVER trigger multilingual language-detection accent drift.
const MODEL_ID = "eleven_turbo_v2";
const OUTPUT_FORMAT = "mp3_22050_32";

export const HVPT_VOICES = [
    {
        key: "jenny",
        provider: "Azure AI Speech",
        elevenLabsId: null,
        fallbackElevenLabsId: "EXAVITQu4vr4xnSDxMaL",
        label: "Jenny (Azure)",
        gender: "female",
        accent: "American",
        role: "Azure Clinical Baseline",
        isDefault: true
    },
    {
        key: "eric",
        provider: "ElevenLabs",
        elevenLabsId: "cjVigY5qzO86Huf0OWal",
        label: "Eric (IPA)",
        gender: "male",
        accent: "American",
        role: "Standard American Clear",
        isDefault: false
    },
    {
        key: "matilda",
        provider: "ElevenLabs",
        elevenLabsId: "XrExE9yKIg1WjnnlVkGX",
        label: "Matilda (IPA)",
        gender: "female",
        accent: "American",
        role: "Standard American Professional",
        isDefault: false
    },
    {
        key: "brian",
        provider: "ElevenLabs",
        elevenLabsId: "nPczCjzI2devNBz1zQrb",
        label: "Brian (IPA)",
        gender: "male",
        accent: "American",
        role: "Standard American Narrator",
        isDefault: false
    }
];

const args = process.argv.slice(2);
const force = args.includes("--force");
const voiceFilter = args.find((a) => a.startsWith("--voice="))?.split("=")[1]?.trim().toLowerCase() || "";
const onlyArg = args.find((a) => a.startsWith("--only="))?.slice("--only=".length).trim() || "";
const onlyTargets = new Set();
if (onlyArg) {
    for (const rawToken of onlyArg.split(",")) {
        const token = rawToken.trim().toLowerCase();
        if (!token) continue;
        if (token.includes(":")) {
            onlyTargets.add(token);
        } else {
            for (const v of HVPT_VOICES) {
                onlyTargets.add(`${token}:${v.key}`);
            }
        }
    }
}
const isTargetedMode = onlyTargets.size > 0;

if (!ELEVENLABS_API_KEY) {
    console.error("ERROR: ELEVENLABS_API_KEY not found in .env.local or environment.");
    process.exit(1);
}

const lasaPairsPath = path.join(rootDir, "src", "data", "lasaPairs.json");
const ipaDictPath = path.join(rootDir, "src", "data", "lasaIpaDictionary.json");
const pronunciationPath = path.join(rootDir, "src", "data", "rawLasaSource_PRONUNCIATION_VERIFIED_SOURCES_FIXED.json");
const outputRoot = path.join(rootDir, "public", "audio", "lasa");
const manifestPath = path.join(rootDir, "src", "data", "audioManifest.json");
const mappingPath = path.join(rootDir, "src", "data", "audioMapping.json");
const voicesConfigPath = path.join(rootDir, "src", "data", "audioVoices.json");

const lasaData = JSON.parse(fs.readFileSync(lasaPairsPath, "utf8"));
const ipaDict = JSON.parse(fs.readFileSync(ipaDictPath, "utf8"));
const pairs = Array.isArray(lasaData.pairs) ? lasaData.pairs : [];
const pronunciationData = fs.existsSync(pronunciationPath)
    ? JSON.parse(fs.readFileSync(pronunciationPath, "utf8"))
    : [];

function buildPhonemeSynthesisPayload(spokenText) {
    const key = String(spokenText || "").trim().toLowerCase();
    const entry = ipaDict[key];
    if (!entry) {
        throw new Error(`Missing verified pronunciation entry in lasaIpaDictionary.json for "${spokenText}"`);
    }
    if (Array.isArray(entry.arpabetParts) && entry.arpabetParts.length > 0) {
        return (
            entry.arpabetParts
                .map(([word, ph]) => `<phoneme alphabet="cmu-arpabet" ph="${ph}">${word}</phoneme>`)
                .join(" ") + "."
        );
    }
    if (entry.arpabet) {
        return `<phoneme alphabet="cmu-arpabet" ph="${entry.arpabet}">${spokenText}</phoneme>.`;
    }
    if (Array.isArray(entry.parts) && entry.parts.length > 0) {
        return (
            entry.parts
                .map(([word, ph]) => `<phoneme alphabet="ipa" ph="${ph}">${word}</phoneme>`)
                .join(" ") + "."
        );
    }
    return `<phoneme alphabet="ipa" ph="${entry.ipa}">${spokenText}</phoneme>.`;
}

function cleanMedSlug(drug) {
    let name = drug.genericName || drug.tallManName || drug.displayName || "";
    if (drug.isBrand && drug.brandName) {
        name = drug.brandName;
    } else if (drug.displayName && drug.displayName.includes("(")) {
        name = drug.displayName.replace(/\s*\(.*?\)/, "");
    }
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function getDescriptiveFileName(pair, drug) {
    const num = String(pair.numericId).padStart(3, "0");
    return `lasa${num}_${cleanMedSlug(drug)}.mp3`;
}

/**
 * Always sends clean natural/lowercase text so ElevenLabs pronounces the drug
 * naturally instead of spelling out Tall Man uppercase runs as acronyms.
 */
function resolveSpokenDrugText(drug) {
    if (!drug) return "";
    let raw = (drug.isBrand ? (drug.brandName || drug.tallManName) : (drug.genericName || drug.tallManName)) || drug.displayName || "";
    raw = raw.replace(/\(.*?\)/g, "").trim();
    // Preserve intentional pharmaceutical suffixes like "XL" or "R" (e.g. Toprol-XL, Humulin R)
    // while lowercasing mid-word Tall Man capitals.
    if (drug.isBrand) {
        return raw
            .split(/(\s+|-)/)
            .map((part) => {
                if (part === "XL" || part === "R" || part === "ER" || part === "SR" || part === "XR") return part;
                if (/^[A-Za-z]+$/.test(part)) {
                    return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
                }
                return part;
            })
            .join("");
    }
    return raw.toLowerCase();
}

function lookupPronunciationMeta(pair, side) {
    const row = Array.isArray(pronunciationData)
        ? pronunciationData.find((p) => Number(p.id) === Number(pair.numericId))
        : null;
    if (!row) return { referencePronunciation: "", pronunciationSource: "", verified: "YES" };
    return side === "a"
        ? {
            referencePronunciation: row.drug_a_pronunciation || "",
            pronunciationSource: row.drug_a_source || "",
            verified: row.verified || "YES"
        }
        : {
            referencePronunciation: row.drug_b_pronunciation || "",
            pronunciationSource: row.drug_b_source || "",
            verified: row.verified || "YES"
        };
}

async function synthesizeElevenLabs(text, voiceId, attempt = 1) {
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=${OUTPUT_FORMAT}`;
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
            text,
            model_id: MODEL_ID,
            voice_settings: {
                stability: 0.78,
                similarity_boost: 0.80,
                style: 0.0,
                use_speaker_boost: true
            }
        })
    });

    if ((res.status === 429 || res.status >= 500) && attempt <= 4) {
        const delayMs = 800 * attempt;
        await new Promise((r) => setTimeout(r, delayMs));
        return synthesizeElevenLabs(text, voiceId, attempt + 1);
    }

    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`ElevenLabs HTTP ${res.status} for "${text}": ${body.slice(0, 240)}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1000) {
        throw new Error(`Received suspiciously small MP3 (${buf.length} bytes) for "${text}"`);
    }
    return buf;
}

const activeVoices = voiceFilter
    ? HVPT_VOICES.filter((v) => v.key === voiceFilter)
    : HVPT_VOICES;

if (activeVoices.length === 0) {
    console.error(`Unknown --voice=${voiceFilter}. Available: ${HVPT_VOICES.map((v) => v.key).join(", ")}`);
    process.exit(1);
}

console.log("================================================================");
console.log("   LASA-QUEST — ELEVENLABS MULTI-VOICE HVPT AUDIO GENERATOR");
console.log("================================================================");
console.log(`Model:  ${MODEL_ID} (${OUTPUT_FORMAT})`);
console.log(`Voices: ${activeVoices.map((v) => `${v.label} (${v.accent} ${v.gender})`).join(", ")}`);
console.log(`Pairs:  ${pairs.length} (${pairs.length * 2} clips per voice)\n`);

let totalApiCalls = 0;
let totalCharsSpent = 0;
let totalReused = 0;
let totalSkipped = 0;

// Build flat item list (100 items)
const items = [];
for (const pair of pairs) {
    items.push({ pair, side: "a", drug: pair.drugA });
    items.push({ pair, side: "b", drug: pair.drugB });
}

for (const voice of activeVoices) {
    const voiceDir = path.join(outputRoot, voice.key);
    fs.mkdirSync(voiceDir, { recursive: true });
    console.log(`\n--- Voice: ${voice.label} (${voice.key}, ${voice.accent} ${voice.gender}) ---`);

    const synthVoiceId = voice.elevenLabsId || (isTargetedMode ? voice.fallbackElevenLabsId : null);
    if (!synthVoiceId) {
        const existingCount = fs.readdirSync(voiceDir).filter((f) => f.endsWith(".mp3")).length;
        console.log(`  Using pre-archived ${voice.provider || "static"} baseline (${existingCount} MP3s on disk).`);
        totalSkipped += existingCount;
        continue;
    }

    // Cache by spoken text within this voice so duplicate drug names across pairs
    // (e.g., clonazepam, fluoxetine, ceftriaxone) reuse the exact clip without double-spending credits.
    const spokenCache = new Map();

    // Pre-populate spokenCache from any already-existing valid clips on disk (when not --force and not targeted)
    if (!force && !isTargetedMode) {
        for (const item of items) {
            const fileName = getDescriptiveFileName(item.pair, item.drug);
            const filePath = path.join(voiceDir, fileName);
            const spoken = resolveSpokenDrugText(item.drug);
            if (fs.existsSync(filePath) && fs.statSync(filePath).size >= 1000 && !spokenCache.has(spoken.toLowerCase())) {
                spokenCache.set(spoken.toLowerCase(), filePath);
            }
        }
    }

    let voiceGenerated = 0;
    for (const item of items) {
        const canonicalId = `${item.pair.id}_${item.side}`.toLowerCase();
        const targetKey = `${canonicalId}:${voice.key}`;
        const fileName = getDescriptiveFileName(item.pair, item.drug);
        const filePath = path.join(voiceDir, fileName);
        const spoken = resolveSpokenDrugText(item.drug);
        const cacheKey = spoken.toLowerCase();

        if (isTargetedMode && !onlyTargets.has(targetKey)) {
            totalSkipped += 1;
            continue;
        }

        if (!force && !isTargetedMode && fs.existsSync(filePath) && fs.statSync(filePath).size >= 1000) {
            totalSkipped += 1;
            continue;
        }

        if (spokenCache.has(cacheKey) && fs.existsSync(spokenCache.get(cacheKey))) {
            fs.copyFileSync(spokenCache.get(cacheKey), filePath);
            totalReused += 1;
            continue;
        }

        const phonemePayload = buildPhonemeSynthesisPayload(spoken);
        const audioBuf = await synthesizeElevenLabs(phonemePayload, synthVoiceId);
        fs.writeFileSync(filePath, audioBuf);
        spokenCache.set(cacheKey, filePath);
        totalApiCalls += 1;
        totalCharsSpent += spoken.length;
        voiceGenerated += 1;

        if (voiceGenerated % 20 === 0) {
            console.log(`  Generated ${voiceGenerated} clips for ${voice.label}...`);
        }
        // Polite pacing well within ElevenLabs concurrency limits
        await new Promise((r) => setTimeout(r, 120));
    }

    console.log(`  Done ${voice.label}: ${voiceGenerated} new API clips generated.`);
}

// Rebuild audioVoices.json, audioMapping.json, and audioManifest.json
const defaultVoice = HVPT_VOICES.find((v) => v.isDefault) || HVPT_VOICES[0];
const voicesJson = {
    provider: "ElevenLabs",
    model: MODEL_ID,
    outputFormat: OUTPUT_FORMAT,
    defaultVoice: defaultVoice.key,
    voices: HVPT_VOICES.map(({ key, label, gender, accent, role, isDefault }) => ({
        key,
        label,
        gender,
        accent,
        role,
        isDefault,
        basePath: `/audio/lasa/${key}`
    }))
};
fs.writeFileSync(voicesConfigPath, JSON.stringify(voicesJson, null, 2) + "\n", "utf8");

const newMapping = {};
const newManifest = {};
const nowIso = new Date().toISOString();

for (const item of items) {
    const { pair, side, drug } = item;
    const canonicalId = `${pair.id}_${side}`;
    const fileName = getDescriptiveFileName(pair, drug);
    const primaryWebPath = `/audio/lasa/${defaultVoice.key}/${fileName}`;
    const primaryDiskPath = path.join(outputRoot, defaultVoice.key, fileName);
    const spoken = resolveSpokenDrugText(drug);
    const pronMeta = lookupPronunciationMeta(pair, side);

    const variants = {};
    for (const v of HVPT_VOICES) {
        const diskPath = path.join(outputRoot, v.key, fileName);
        if (fs.existsSync(diskPath) && fs.statSync(diskPath).size >= 1000) {
            variants[v.key] = `/audio/lasa/${v.key}/${fileName}`;
        }
    }

    // Populate runtime lookup keys (canonical ID, descriptive stem, Tall Man, generic/brand lowercase)
    const stem = fileName.replace(/\.mp3$/i, "");
    newMapping[canonicalId] = primaryWebPath;
    newMapping[stem] = primaryWebPath;
    if (drug.tallManName) newMapping[drug.tallManName] = primaryWebPath;
    if (drug.genericName) newMapping[drug.genericName.toLowerCase()] = primaryWebPath;
    if (drug.brandName) {
        newMapping[drug.brandName] = primaryWebPath;
        newMapping[drug.brandName.toLowerCase()] = primaryWebPath;
    }
    if (spoken) newMapping[spoken.toLowerCase()] = primaryWebPath;

    const primaryStat = fs.existsSync(primaryDiskPath) ? fs.statSync(primaryDiskPath) : { size: 0 };
    const ipaMeta = ipaDict[spoken.toLowerCase()] || null;
    newManifest[canonicalId] = {
        pairId: pair.id,
        numericId: pair.numericId,
        side: side.toUpperCase(),
        medicationName: drug.tallManName || drug.displayName || spoken,
        genericName: drug.genericName || spoken,
        referencePronunciation: ipaMeta?.guide || pronMeta.referencePronunciation,
        ipa: ipaMeta?.ipa || "",
        arpabet: ipaMeta?.arpabet || "",
        pronunciationSource: pronMeta.pronunciationSource,
        verified: pronMeta.verified,
        audioFile: primaryWebPath,
        variants,
        format: "mp3",
        synthesisInput: spoken,
        synthesisMode: "CMU-ARPABET",
        voice: defaultVoice.label,
        voices: Object.keys(variants),
        locale: "en-US",
        provider: "Azure AI Speech (Jenny) + ElevenLabs CMU-Arpabet (Sarah/Eric/Matilda/Brian)",
        model: MODEL_ID,
        fileSizeBytes: primaryStat.size,
        generatedAt: nowIso,
        descriptiveFileName: fileName
    };
}

fs.writeFileSync(mappingPath, JSON.stringify(newMapping, null, 2) + "\n", "utf8");
fs.writeFileSync(manifestPath, JSON.stringify(newManifest, null, 2) + "\n", "utf8");

console.log("\n================================================================");
console.log(`COMPLETE: API calls=${totalApiCalls}, chars=${totalCharsSpent}, reused=${totalReused}, skipped=${totalSkipped}`);
console.log(`Updated: src/data/audioVoices.json, src/data/audioMapping.json, src/data/audioManifest.json`);
console.log("================================================================");
