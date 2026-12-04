import assert from "node:assert/strict";
import { getCelebrationTier, playVictorySound, launchCelebration, isCelebrationMuted, setCelebrationMuted, STAR_INTERVAL_MS, getStarRevealDelayMs } from "../src/utils/celebrationEffects.js";

assert.equal(STAR_INTERVAL_MS, 180);
assert.deepEqual([0, 1, 2, 3].map(getStarRevealDelayMs), [160, 340, 520, 700]);
assert.deepEqual([0, 1, 2, 3, 4].map((stars) => getCelebrationTier(stars).particles), [0, 0, 40, 100, 220]);
assert.deepEqual([0, 1, 2, 3, 4].map((stars) => getCelebrationTier(stars).expression), ["warning", "thinking", "neutral", "happy", "happy"]);
assert.deepEqual(getCelebrationTier(4).notes, [523.25, 659.25, 783.99, 1046.5]);
assert.equal(getCelebrationTier(Infinity).stars, 0);
assert.doesNotThrow(() => launchCelebration(4).dispose()); // SSR has no audio or canvas.

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) };
const windowMock = new EventTarget();
let reduced = false, closed = 0, contexts = 0, canvases = 0, removed = 0;
const frequencies = [];
class AudioMock {
    constructor() { contexts++; this.state = "running"; this.currentTime = 0; this.destination = {}; }
    createOscillator() { return { frequency: { setValueAtTime: (frequency) => frequencies.push(frequency) }, connect() {}, start() {}, stop() {}, disconnect() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
    close() { closed++; return Promise.resolve(); }
}
Object.assign(windowMock, { AudioContext: AudioMock, innerWidth: 375, innerHeight: 667, devicePixelRatio: 3, matchMedia: () => ({ matches: reduced }) });
globalThis.window = windowMock;
const documentMock = new EventTarget();
Object.assign(documentMock, { body: { append: () => { canvases++; } }, createElement: () => ({ style: {}, setAttribute() {}, remove() { removed++; }, getContext: () => ({ scale() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, fillRect() {} }) }) });
globalThis.document = documentMock;
let frameId = 0;
const frames = new Map();
globalThis.requestAnimationFrame = (callback) => { frames.set(++frameId, callback); return frameId; };
globalThis.cancelAnimationFrame = (id) => frames.delete(id);
try {
    setCelebrationMuted(true);
    assert.equal(isCelebrationMuted(), true);
    playVictorySound(4)();
    assert.equal(contexts, 0);
    setCelebrationMuted(false);
    const stop = playVictorySound(4);
    assert.equal(frequencies.length, 12); // Four star ticks, four notes, four bell overtones.
    stop(); stop();
    assert.equal(closed, 1);
    reduced = true;
    const still = launchCelebration(4, { muted: true });
    assert.equal(canvases, 0);
    still.dispose();
    reduced = false;
    for (const stars of [0, 1]) launchCelebration(stars, { muted: true }).dispose();
    assert.equal(canvases, 0);
    const burst = launchCelebration(2, { muted: true });
    assert.equal(canvases, 1);
    assert.equal(frames.size, 1);
    burst.dispose(); burst.dispose();
    assert.equal(removed, 1);
    assert.equal(frames.size, 0);
    launchCelebration(4, { muted: true });
    const [id, tick] = frames.entries().next().value;
    frames.delete(id);
    tick(performance.now() + 5000);
    assert.equal(removed, 2);
    assert.equal(frames.size, 0);
    windowMock.AudioContext = class extends AudioMock {
        constructor() { super(); this.state = "suspended"; }
        resume() { return Promise.reject(new Error("Autoplay denied")); }
    };
    const denied = playVictorySound(3);
    await new Promise((resolve) => setTimeout(resolve, 0));
    denied();
    assert.equal(closed, 2);
} finally {
    for (const key of ["window", "document", "localStorage", "requestAnimationFrame", "cancelAnimationFrame"]) delete globalThis[key];
}
console.log("Celebration tier palettes/cues, mute, SSR/reduced motion, autoplay rejection, and audio/canvas cleanup checks passed.");
