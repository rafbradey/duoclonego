import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const sfxManifestPath = path.join(rootDir, "src", "data", "sfxManifest.json");
const themeManifestPath = path.join(rootDir, "src", "data", "themeSfxManifest.json");

const CALIBRATE = process.argv.includes("--calibrate");

const CATEGORY_SPECS = {
    tap: {
        targetRmsDb: -32.0,
        maxRmsDb: -28.0,
        targetPeakDb: -14.0,
        maxPeakDb: -11.5,
        minGain: 0.16,
        maxGain: 0.82
    },
    mid: {
        targetRmsDb: -26.5,
        maxRmsDb: -23.5,
        targetPeakDb: -10.0,
        maxPeakDb: -7.5,
        minGain: 0.18,
        maxGain: 0.82
    },
    victory: {
        targetRmsDb: -23.5,
        maxRmsDb: -21.5,
        targetPeakDb: -9.0,
        maxPeakDb: -7.0,
        minGain: 0.22,
        maxGain: 0.72
    }
};

function classifyCue(cueId) {
    const id = String(cueId).toLowerCase();
    if (id === "tap" || id === "nav_tap") return "tap";
    if (id.includes("victory")) return "victory";
    return "mid";
}

function computeCalibratedGain(rmsDb, peakDb, category) {
    const spec = CATEGORY_SPECS[category];
    const gainForRms = Math.pow(10, (spec.targetRmsDb - rmsDb) / 20);
    const gainForPeak = Math.pow(10, (spec.targetPeakDb - peakDb) / 20);
    const raw = Math.min(gainForRms, gainForPeak);
    const clamped = Math.max(spec.minGain, Math.min(spec.maxGain, raw));
    return Math.round(clamped * 100) / 100;
}

const sfxManifest = JSON.parse(fs.readFileSync(sfxManifestPath, "utf8"));
const themeManifest = JSON.parse(fs.readFileSync(themeManifestPath, "utf8"));

const entries = [];
for (const [cueId, meta] of Object.entries(sfxManifest.cues || {})) {
    entries.push({
        source: "studio",
        label: `studio/${cueId}`,
        cueId,
        category: classifyCue(cueId),
        urlPath: meta.path,
        defaultGain: meta.defaultGain ?? 0.55
    });
}
for (const [themeId, themeData] of Object.entries(themeManifest.themes || {})) {
    for (const [cueId, meta] of Object.entries(themeData.cues || {})) {
        entries.push({
            source: "theme",
            themeId,
            label: `${themeId}/${cueId}`,
            cueId,
            category: classifyCue(cueId),
            urlPath: meta.path,
            defaultGain: meta.defaultGain ?? 0.55
        });
    }
}

const port = 5288;
const debugPort = 9488;
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "lasa-sfx-audit-"));

const vite = spawn("npx", ["vite", "--port", String(port), "--host", "127.0.0.1"], {
    cwd: rootDir,
    shell: true,
    stdio: "pipe"
});

const chrome = spawn(CHROME_PATH, [
    "--headless=new",
    "--disable-gpu",
    "--disable-extensions",
    "--no-first-run",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank"
], { stdio: "pipe" });

async function waitForHttp(url, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url);
            if (res.ok) return;
        } catch { /* retry */ }
        await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Timed out waiting for ${url}`);
}

let ws;
let exitCode = 0;

try {
    await waitForHttp(`http://127.0.0.1:${port}`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/list`);
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        ws.addEventListener("open", resolve);
        ws.addEventListener("error", reject);
    });
    let nextId = 1;
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const cid = nextId++;
        const onMsg = (event) => {
            const msg = JSON.parse(event.data);
            if (msg.id === cid) {
                ws.removeEventListener("message", onMsg);
                if (msg.error) reject(new Error(msg.error.message));
                else resolve(msg.result);
            }
        };
        ws.addEventListener("message", onMsg);
        ws.send(JSON.stringify({ id: cid, method, params }));
    });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/` });
    await new Promise((r) => setTimeout(r, 400));

    const urls = entries.map((e) => e.urlPath);
    const expr = `(async () => {
        const ctx = new OfflineAudioContext(1, 44100, 44100);
        const list = ${JSON.stringify(urls)};
        const out = [];
        for (const u of list) {
            const r = await fetch(u);
            if (!r.ok) { out.push({ u, error: 'HTTP ' + r.status }); continue; }
            const ab = await r.arrayBuffer();
            const buf = await ctx.decodeAudioData(ab);
            const ch = buf.getChannelData(0);
            let peak = 0, sum = 0;
            for (let i = 0; i < ch.length; i++) {
                const v = Math.abs(ch[i]);
                if (v > peak) peak = v;
                sum += v * v;
            }
            const rms = Math.sqrt(sum / Math.max(1, ch.length));
            out.push({
                u,
                dur: +buf.duration.toFixed(2),
                rmsDb: +(rms > 0 ? 20 * Math.log10(rms) : -100).toFixed(1),
                peakDb: +(peak > 0 ? 20 * Math.log10(peak) : -100).toFixed(1)
            });
        }
        return out;
    })()`;

    const evalRes = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (evalRes.exceptionDetails) throw new Error(evalRes.exceptionDetails.text);
    const measurements = new Map(evalRes.result.value.map((m) => [m.u, m]));

    let adjusted = 0;
    const violations = [];

    for (const entry of entries) {
        const m = measurements.get(entry.urlPath);
        if (!m || m.error) {
            violations.push(`${entry.label}: decode failed (${m?.error || "missing"})`);
            continue;
        }
        let gain = entry.defaultGain;
        if (CALIBRATE) {
            const nextGain = computeCalibratedGain(m.rmsDb, m.peakDb, entry.category);
            if (nextGain !== gain) {
                adjusted += 1;
                gain = nextGain;
                if (entry.source === "studio") {
                    sfxManifest.cues[entry.cueId].defaultGain = nextGain;
                } else {
                    themeManifest.themes[entry.themeId].cues[entry.cueId].defaultGain = nextGain;
                }
            }
        }
        const gainDb = 20 * Math.log10(Math.max(0.001, gain));
        const effRmsDb = +(m.rmsDb + gainDb).toFixed(1);
        const effPeakDb = +(m.peakDb + gainDb).toFixed(1);
        const spec = CATEGORY_SPECS[entry.category];
        const tooLoud = effRmsDb > spec.maxRmsDb || effPeakDb > spec.maxPeakDb;
        if (tooLoud) {
            violations.push(
                `${entry.label} [${entry.category}]: effRMS=${effRmsDb}dB (max ${spec.maxRmsDb}), effPeak=${effPeakDb}dB (max ${spec.maxPeakDb}), gain=${gain}`
            );
        }
        console.log(
            `${tooLoud ? "[LOUD]" : "[ ok ]"} ${entry.label.padEnd(28)} cat=${entry.category.padEnd(7)} gain=${gain.toFixed(2)} rawRMS=${m.rmsDb.toFixed(1).padStart(5)}dB -> effRMS=${effRmsDb.toFixed(1).padStart(5)}dB effPeak=${effPeakDb.toFixed(1).padStart(5)}dB`
        );
    }

    if (CALIBRATE) {
        fs.writeFileSync(sfxManifestPath, JSON.stringify(sfxManifest, null, 2) + "\n", "utf8");
        fs.writeFileSync(themeManifestPath, JSON.stringify(themeManifest, null, 2) + "\n", "utf8");
        console.log(`\nCalibrated ${adjusted} SFX defaultGain entries across sfxManifest.json and themeSfxManifest.json.`);
    }

    if (violations.length > 0) {
        console.error(`\nSFX Loudness Audit FAILED (${violations.length} clips too loud):\n - ${violations.join("\n - ")}`);
        exitCode = 1;
    } else {
        console.log(`\nSFX Loudness Audit PASSED: all ${entries.length}/${entries.length} studio & theme SFX clips are balanced within safe RMS & peak ceilings!`);
    }
} catch (err) {
    console.error(err);
    exitCode = 1;
} finally {
    try { ws?.close(); } catch { /* ignore */ }
    try { chrome.kill(); } catch { /* ignore */ }
    try { vite.kill(); } catch { /* ignore */ }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
    process.exit(exitCode);
}
