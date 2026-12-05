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

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY;
const OUTPUT_FORMAT = "mp3_44100_128";
const outputBaseDir = path.join(rootDir, "public", "assets", "audio", "themes");
const manifestPath = path.join(rootDir, "src", "data", "themeSfxManifest.json");

export const THEME_SFX_DEFINITIONS = {
    midnight_galaxy: {
        rarity: "rare",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.52,
                prompt: "Delicate crystalline cosmic glass ping with soft starry shimmer tail, short modern game UI tap sound, clean dry studio mix"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Sparkling celestial celesta and twinkling starlight gem pickup chime, polished space fantasy game reward sound, clean studio master"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.68,
                prompt: "Ethereal triumphant constellation synth pad swell with shimmering glass chimes and cosmic harp arpeggio fanfare, game stage clear jingle, studio master"
            }
        }
    },
    neon_lab: {
        rarity: "rare",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.5,
                prompt: "Warm crisp cyberpunk analog synthesizer UI blip with subtle electric cyan snap, very short clean studio game button click"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.58,
                prompt: "Futuristic glowing neon synth arpeggio crystal diamond pickup chime, sleek cyber-lab game collectible SFX, crisp studio mix"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.66,
                prompt: "Upbeat cyberpunk synthwave victory fanfare with bright glowing harmonic chords, punchy futuristic chime cascade, clean studio master"
            }
        }
    },
    sakura: {
        rarity: "rare",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.52,
                prompt: "Gentle Japanese koto string pluck paired with a tiny delicate porcelain wind chime tap, soft short game UI click, clean studio mix"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.58,
                prompt: "Graceful pentatonic koto glissando and sparkling glass wind-chime diamond pickup, serene cherry blossom game reward sound"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.66,
                prompt: "Uplifting Japanese pentatonic koto, sparkling glockenspiel chimes, and warm blooming major chord victory fanfare, polished game jingle"
            }
        }
    },
    arctic: {
        rarity: "rare",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.52,
                prompt: "Crisp frozen crystal icicle tap with airy frost sparkle, very short clean high-clarity winter game UI button click"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Shimmering glacial crystal bell and frosty glass diamond pickup chime, bright sub-zero fantasy game gem collect SFX"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.66,
                prompt: "Radiant arctic aurora victory fanfare with crystalline ice bells, sparkling winter harp arpeggio, and bright major chord glow"
            }
        }
    },
    sunset: {
        rarity: "rare",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.54,
                prompt: "Warm golden wooden kalimba pluck with soft sunlit bell overtone, short cozy game UI button tap, clean dry studio recording"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Warm glowing harp and golden marimba diamond pickup chime, twilight horizon game reward sound, clean studio mix"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.68,
                prompt: "Radiant golden-hour victory fanfare with warm marimba flourish, shimmering sunlit bells, and rich uplifting major chord swell"
            }
        }
    },
    ember: {
        rarity: "epic",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.54,
                prompt: "Crisp warm volcanic forge spark with damped resonant brass tap, short tactile fantasy game UI click, clean studio foley"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.62,
                prompt: "Glowing molten crystal gem chime with soft crackling ember sparkle, rich fiery RPG diamond pickup sound, clean studio master"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.7,
                prompt: "Heroic fiery victory fanfare with warm brass horn chord, sparkling golden ember chimes, and triumphant resonant orchestral cadence"
            }
        }
    },
    mystic_forest: {
        rarity: "epic",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.52,
                prompt: "Enchanted wooden marimba tap with tiny magical fairy dust chime shimmer, short whimsical forest RPG UI button press"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Bioluminescent firefly celesta and magical woodland harp gem pickup chime, enchanted fantasy game reward SFX, clean studio mix"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.68,
                prompt: "Magical enchanted forest victory fanfare with shimmering emerald harp arpeggio, sparkling celesta bells, and warm woodland chord swell"
            }
        }
    },
    retro_terminal: {
        rarity: "epic",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.72,
                defaultGain: 0.48,
                prompt: "Crisp vintage 1984 computer terminal phosphor keystroke electronic beep, short clean retro chiptune UI button click"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.7,
                defaultGain: 0.56,
                prompt: "Classic bright 16-bit arcade chiptune ascending gem pickup arpeggio, crisp vintage synth game collectible chime"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.7,
                defaultGain: 0.64,
                prompt: "Triumphant classic 16-bit FM synthesizer stage-clear victory fanfare jingle, bright energetic retro computer game win melody"
            }
        }
    },
    biohazard_lab: {
        rarity: "epic",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.52,
                prompt: "Sleek high-tech scientific containment scanner chirp and pneumatic switch click, short clean sci-fi lab UI button sound"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Crisp sci-fi biosafety verification chime with bright crystalline amber synth lock-in, futuristic laboratory gem pickup SFX"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.66,
                prompt: "Triumphant high-tech laboratory decontamination-complete fanfare with gleaming futuristic synth chords and bright holographic chimes"
            }
        }
    },
    candy_pop: {
        rarity: "epic",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.54,
                prompt: "Playful glossy bubble pop with bright sweet xylophone tap, short cheerful mobile puzzle game UI button click"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.6,
                prompt: "Sugary sparkling rainbow glockenspiel and bouncy pop-candy gem collect chime, joyful colorful game reward SFX"
            },
            victory: {
                durationSeconds: 2.2,
                promptInfluence: 0.68,
                defaultGain: 0.68,
                prompt: "Joyful bubbly candy-pop victory fanfare with bouncy marimba melody, sparkling bell glissando, and cheerful celebratory chord"
            }
        }
    },
    cosmic_nebula: {
        rarity: "legendary",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.54,
                prompt: "Iridescent prismatic starlight crystal pulse tap with lush velvety cosmic resonance, short legendary space game UI click"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.64,
                prompt: "Breathtaking prismatic nebula harp cascade and shimmering stellar diamond pickup chime, grand legendary sci-fi fantasy gem SFX"
            },
            victory: {
                durationSeconds: 2.3,
                promptInfluence: 0.68,
                defaultGain: 0.72,
                prompt: "Grand breathtaking interstellar nebula victory fanfare with lush ethereal synth-choir swell, cascading crystal chimes, and radiant cosmic major chord"
            }
        }
    },
    golden_scholar: {
        rarity: "legendary",
        cues: {
            tap: {
                durationSeconds: 0.5,
                promptInfluence: 0.7,
                defaultGain: 0.54,
                prompt: "Refined gilded 24k gold desk bell ping with crisp warm wooden resonance, short prestigious royal academy UI tap sound"
            },
            diamond: {
                durationSeconds: 1.0,
                promptInfluence: 0.68,
                defaultGain: 0.64,
                prompt: "Opulent royal golden harp arpeggio and shimmering gilded treasure chime, prestigious legendary game diamond collect SFX"
            },
            victory: {
                durationSeconds: 2.3,
                promptInfluence: 0.68,
                defaultGain: 0.72,
                prompt: "Majestic regal imperial victory fanfare with warm orchestral brass horns, shimmering golden tubular bells, and grand triumphant academic chord"
            }
        }
    }
};

const args = process.argv.slice(2);
const force = args.includes("--force");
const themeFilter = args.find((a) => a.startsWith("--theme="))?.split("=")[1]?.trim().toLowerCase() || "";

if (!ELEVENLABS_API_KEY) {
    console.error("ERROR: ELEVENLABS_API_KEY (or XI_API_KEY) not found in .env.local or environment.");
    process.exit(1);
}

async function generateClip(themeId, cueName, cue, attempt = 1) {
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

    if ((res.status === 429 || res.status >= 500) && attempt <= 5) {
        await new Promise((r) => setTimeout(r, 1100 * attempt));
        return generateClip(themeId, cueName, cue, attempt + 1);
    }

    if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`ElevenLabs HTTP ${res.status} for ${themeId}/${cueName}: ${body.slice(0, 220)}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length <= 1024) {
        throw new Error(`Invalid tiny MP3 (${buf.length} bytes) for ${themeId}/${cueName}`);
    }
    return buf;
}

const targetThemeIds = themeFilter
    ? Object.keys(THEME_SFX_DEFINITIONS).filter((id) => id === themeFilter)
    : Object.keys(THEME_SFX_DEFINITIONS);

if (targetThemeIds.length === 0) {
    console.error(`Unknown --theme=${themeFilter}. Available: ${Object.keys(THEME_SFX_DEFINITIONS).join(", ")}`);
    process.exit(1);
}

const jobs = [];
for (const themeId of targetThemeIds) {
    const def = THEME_SFX_DEFINITIONS[themeId];
    const themeDir = path.join(outputBaseDir, themeId);
    fs.mkdirSync(themeDir, { recursive: true });
    for (const [cueName, cue] of Object.entries(def.cues)) {
        jobs.push({ themeId, cueName, cue, filePath: path.join(themeDir, `${cueName}.mp3`) });
    }
}

console.log("================================================================");
console.log("   LASA-QUEST — ELEVENLABS THEME SFX GENERATOR (36 CLIPS)");
console.log("================================================================");

let generated = 0;
let skipped = 0;
let cursor = 0;
const CONCURRENCY = 2;

async function worker() {
    while (cursor < jobs.length) {
        const job = jobs[cursor++];
        if (!force && fs.existsSync(job.filePath) && fs.statSync(job.filePath).size > 1024) {
            skipped += 1;
            console.log(`  [skip] ${job.themeId}/${job.cueName}.mp3 (${fs.statSync(job.filePath).size} bytes)`);
            continue;
        }
        const buf = await generateClip(job.themeId, job.cueName, job.cue);
        fs.writeFileSync(job.filePath, buf);
        generated += 1;
        console.log(`  [ok]   ${job.themeId}/${job.cueName}.mp3 (${buf.length} bytes, ${job.cue.durationSeconds}s)`);
        await new Promise((r) => setTimeout(r, 180));
    }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

const manifest = {
    provider: "ElevenLabs",
    format: OUTPUT_FORMAT,
    generatedAt: new Date().toISOString(),
    themes: {}
};

let totalBytes = 0;
let validClips = 0;
let expectedClips = 0;

for (const [themeId, def] of Object.entries(THEME_SFX_DEFINITIONS)) {
    manifest.themes[themeId] = { rarity: def.rarity, cues: {} };
    for (const [cueName, cue] of Object.entries(def.cues)) {
        expectedClips += 1;
        const filePath = path.join(outputBaseDir, themeId, `${cueName}.mp3`);
        const size = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
        if (size > 1024) validClips += 1;
        totalBytes += size;
        manifest.themes[themeId].cues[cueName] = {
            path: `/assets/audio/themes/${themeId}/${cueName}.mp3`,
            durationSeconds: cue.durationSeconds,
            defaultGain: cue.defaultGain,
            fileSizeBytes: size
        };
    }
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("================================================================");
console.log(`COMPLETE: generated=${generated}, skipped=${skipped}, valid=${validClips}/${expectedClips}, total=${(totalBytes / 1024).toFixed(1)} KB`);
console.log("Updated: src/data/themeSfxManifest.json");
console.log("================================================================");

if (validClips !== expectedClips) {
    console.error(`ERROR: Expected ${expectedClips} valid clips (> 1 KB), got ${validClips}.`);
    process.exit(1);
}
