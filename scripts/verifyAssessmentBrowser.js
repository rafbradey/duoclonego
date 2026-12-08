// Disposable local Chrome fixture; never contacts or modifies a live cohort.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const origin = process.env.ASSESSMENT_TEST_ORIGIN || "http://localhost:5174";
const artifacts = fs.mkdtempSync(path.join(os.tmpdir(), "lasa-assessment-browser-"));
const debugPort = 9491;
const chrome = spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", ["--headless=new", "--disable-gpu", "--no-first-run", "--autoplay-policy=no-user-gesture-required", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(artifacts, "profile")}`, "about:blank"], { stdio: "ignore" });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
    let targets;
    for (let i = 0; i < 100; i++) {
        try { targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json(); break; } catch { await pause(100); }
    }
    ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener("open", resolve); ws.addEventListener("error", reject); });
    let nextId = 1;
    const pending = new Map(), errors = [], writes = [];
    ws.addEventListener("message", (event) => {
        const m = JSON.parse(event.data);
        if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
        if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text);
        if (m.method === "Network.requestWillBeSent" && /supabase\./.test(m.params.request.url) && !["GET", "HEAD", "OPTIONS"].includes(m.params.request.method)) writes.push(m.params.request.url);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => { const id = nextId++; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
    };
    const wait = async (expression) => {
        for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await pause(100); }
        throw Error(`Timed out: ${expression}`);
    };
    const click = async (testId) => { await wait(`!!document.querySelector('[data-testid="${testId}"]')`); await evaluate(`document.querySelector('[data-testid="${testId}"]').click()`); };
    const navigate = async (route) => { await send("Page.navigate", { url: `${origin}${route}` }); await wait("document.readyState === 'complete'"); };
    const screenshot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); fs.writeFileSync(path.join(artifacts, `${name}.png`), Buffer.from(r.data, "base64")); };
    await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
    await send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: artifacts });
    await navigate("/");
    await evaluate("localStorage.clear()");

    for (const [width, height, assigned] of [[1280, 800, "A"], [390, 844, "B"]]) {
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
        await evaluate(`(async () => { const u = await import('/src/services/userService.js'); u.activateDemoAccount({id:'browser-${width}',email:'browser-${width}@example.test',role:'student',assigned_form:'${assigned}',pre_form:'${assigned}',post_form:'${assigned === "A" ? "B" : "A"}'}); u.setUserProfileCache({assigned_form:'${assigned}',pre_form:'${assigned}',post_form:'${assigned === "A" ? "B" : "A"}'}); })()`);
        const economy = await evaluate("(async()=>{const u=await(await import('/src/services/userService.js')).getCurrentUser(); return {hearts:u.hearts,xp:u.xp,diamonds:u.diamonds};})()");
        for (const wave of ["pre", "post", "retention"]) {
            if (wave === "post") await evaluate("(async()=>{const u=await import('/src/services/userService.js'); u.setUserProfileCache({completed_lessons:Array.from({length:12},(_,i)=>'level_'+String(i+1).padStart(3,'0'))});})()");
            if (wave === "retention") {
                await navigate("/assessment/retention");
                await wait("document.body.textContent.includes('Locked')");
                await evaluate(`(()=>{const key='lasa_assessment_attempts_v3';const all=JSON.parse(localStorage.getItem(key));all.find(a=>a.user_id==='browser-${width}'&&a.wave==='post').completed_at=new Date(Date.now()-48*60*60*1000-1000).toISOString();localStorage.setItem(key,JSON.stringify(all));})()`);
            }
            await navigate(`/assessment/${wave}`);
            await wait("!!document.querySelector('[data-testid=assessment-warmup-card]')");
            if (wave === "pre") {
                await click("assessment-choice-0");
                await click("assessment-save-exit-btn");
                await evaluate("document.querySelector('.assessment-modal-actions button:last-child').click()");
                await wait("!document.querySelector('[data-testid=assessment-runner]')");
                await navigate("/assessment/pre");
                await wait("!!document.querySelector('[data-testid=assessment-warmup-card]')");
            }
            const actualForm = await evaluate("document.querySelector('[data-testid=assessment-runner]').dataset.form");
            assert.equal(actualForm, wave === "post" ? (assigned === "A" ? "B" : "A") : assigned);
            await click("assessment-choice-0"); await click("assessment-start-scored-btn");
            for (let i = 0; i < 12; i++) {
                await wait(`document.querySelector('[data-testid=assessment-header-pill]')?.textContent.includes('Question ${i + 1} of 12')`);
                if (wave === "pre" && i === 1) {
                    await click("assessment-save-exit-btn");
                    await evaluate("document.querySelector('.assessment-modal-actions button:last-child').click()");
                    await wait("!document.querySelector('[data-testid=assessment-runner]')");
                    await navigate("/assessment/pre");
                    await wait("document.querySelector('[data-testid=assessment-header-pill]')?.textContent.includes('Question 2 of 12')");
                    assert.equal(await evaluate("!!document.querySelector('[data-testid=assessment-warmup-card]')"), false);
                }
                assert.equal(await evaluate("!!document.querySelector('.feedback-drawer,.diamond-fly-burst,.dancing-pilly-sprite,.sidebar')"), false);
                const audio = await evaluate("!!document.querySelector('[data-testid=assessment-audio-play-btn]')");
                if (audio) { await click("assessment-audio-play-btn"); await wait("document.querySelector('[data-testid=assessment-audio-play-count]')?.textContent.includes('1')"); }
                if (i === 0) {
                    assert.equal(await evaluate("document.dispatchEvent(new Event('beforeunload', {cancelable:true}))"), true);
                    assert.equal(await evaluate("window.dispatchEvent(new Event('beforeunload', {cancelable:true}))"), false);
                    await evaluate("window.dispatchEvent(new Event('blur'))");
                    await pause(50);
                    await evaluate("window.dispatchEvent(new Event('focus'))");
                }
                await pause(80);
                await evaluate(`(async()=>{const b=await import('/src/data/assessmentForms.js');const key=b.getAssessmentFormItems('${actualForm}')[${i}].correct_answer;const choices=[...document.querySelectorAll('[role=radio]')];choices.find(c=>${wave === 'pre' && i === 0 ? 'c.querySelector(".assessment-choice-label").textContent!==key' : 'c.querySelector(".assessment-choice-label").textContent===key'}).click();})()`);
                assert.equal(await evaluate("!!document.querySelector('.is-correct,.is-incorrect,[data-testid=diff-lock-comparison]')"), false);
                if (i === 0) await screenshot(`${width}-${wave}-active`);
                await click("assessment-next-btn");
            }
            await wait("!!document.querySelector('[data-testid=assessment-completion-summary]')");
            assert.equal(await evaluate(`document.querySelector('[data-testid=summary-trained-pct]').textContent.includes('${wave === "pre" ? "87.5%" : "100.0%"}')`), true);
            assert.equal(await evaluate("document.querySelector('[data-testid=summary-transfer-pct]').textContent.includes('100.0%')"), true);
            await screenshot(`${width}-${wave}-summary`);
            const log = await evaluate(`JSON.parse(localStorage.getItem('lasa_assessment_attempts_v3')).find(a=>a.user_id==='browser-${width}'&&a.wave==='${wave}')`);
            assert.equal(log.item_responses.length, 12);
            assert.ok(log.item_responses.every((r) => r.response_time_ms > 0 && r.subscale && r.difficulty_tier));
            assert.equal(log.score, wave === "pre" ? 11 : 12);
            assert.equal(log.item_responses[0].tab_blur_count, 1);
            assert.ok(log.item_responses[0].focus_lost_ms >= 30);
        }
        assert.deepEqual(await evaluate("(async()=>{const u=await(await import('/src/services/userService.js')).getCurrentUser(); return {hearts:u.hearts,xp:u.xp,diamonds:u.diamonds};})()"), economy);
        await evaluate("(async()=>{const u=await import('/src/services/userService.js');u.activateDemoAccount({id:'browser-admin',email:'browser-admin@example.test',role:'admin'});})()");
        await navigate("/admin");
        await click("toggle-assessment-settings-btn");
        assert.equal(await evaluate("document.querySelector('[data-testid=setting-posttest-threshold]').value"), "12");
        await evaluate("(()=>{const select=document.querySelector('[data-testid=setting-pretest-gate-mode]');const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;setter.call(select,'required');select.dispatchEvent(new Event('change',{bubbles:true}));})()");
        assert.equal(await evaluate("document.querySelector('[data-testid=setting-retention-window]').value"), "48 Hours (2 Days)");
        assert.equal(await evaluate("document.querySelector('[data-testid=setting-retention-window]').readOnly"), true);
        await click("save-study-settings-btn");
        await wait("JSON.parse(localStorage.getItem('lasa_assessment_settings_v3') || '{}').preTestGateMode === 'required'");
        await click("toggle-assessment-settings-btn");
        await click("seed-local-sample-btn");
        await wait("document.querySelectorAll('[data-testid=local-sample-badge]').length === 20");
        assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true, "Admin page overflow");
        assert.equal(await evaluate("document.querySelectorAll('[data-testid=trained-vs-transfer-panel] svg').length"), 2);
        assert.equal(await evaluate("/NaN|Infinity|undefined/.test(document.querySelector('[data-testid=admin-analytics-tab]').textContent)"), false);
        await screenshot(`${width}-admin`);
        await evaluate("document.querySelector('[data-testid=admin-kpi-grid]').scrollIntoView()");
        await screenshot(`${width}-kpis`);
        await evaluate("document.querySelector('[data-testid=trained-vs-transfer-panel]').scrollIntoView()");
        await screenshot(`${width}-subscales`);
        await evaluate("document.querySelector('[data-testid=learner-row-sample_learner_01] button').click()");
        await wait("!!document.querySelector('[data-testid=admin-learner-drawer]')");
        assert.equal(await evaluate("document.querySelectorAll('[data-testid=admin-learner-drawer] tbody tr').length"), 12);
        await screenshot(`${width}-drawer`);
        await evaluate("document.querySelector('[aria-label=\"Close learner telemetry drawer\"]').click()");
        for (const id of ["export-paired-summary-csv", "export-item-log-csv", "export-full-raw-json"]) await click(id);
        await click("include-local-sample-toggle"); await wait("document.querySelectorAll('[data-testid=local-sample-badge]').length === 0");
        await click("include-local-sample-toggle"); await wait("document.querySelectorAll('[data-testid=local-sample-badge]').length === 20");
        await click("purge-local-sample-btn"); await wait("document.querySelectorAll('[data-testid=local-sample-badge]').length === 0");
        assert.equal(await evaluate("Object.keys(localStorage).some(k=>k.startsWith('lasa_local_sample_'))"), false);
        assert.equal(await evaluate("/NaN|Infinity|undefined/.test(document.querySelector('[data-testid=admin-analytics-tab]').textContent)"), false);
        await evaluate("(()=>{const input=document.querySelector('.analytics-filter-grid input[type=date]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'2099-01-01');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));})()");
        await wait("document.querySelector('[data-testid=admin-kpi-grid]').textContent.includes('0 Learners')");
        assert.equal(await evaluate("/NaN|Infinity|undefined/.test(document.querySelector('[data-testid=admin-analytics-tab]').textContent)"), false);
        await screenshot(`${width}-empty-cohort`);
        await evaluate("(()=>{const input=document.querySelector('.analytics-filter-grid input[type=date]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));const key='lasa_assessment_attempts_v3';const list=JSON.parse(localStorage.getItem(key));for(const a of list.filter(a=>a.wave==='pre')){a.score=12;a.percentage=100;a.trained_pct=100;a.transfer_pct=100;for(const r of a.item_responses){r.selected_answer=r.correct_answer;r.is_correct=true;}}localStorage.setItem(key,JSON.stringify(list));})()");
        await evaluate("[...document.querySelectorAll('.analytics-export-group button')].find(b=>b.textContent.includes('Refresh')).click()");
        await wait("document.querySelector('[data-testid=kpi-hake-gain]')?.textContent.includes('Hake ⟨g⟩: —')");
        assert.equal(await evaluate("/NaN|Infinity|undefined/.test(document.querySelector('[data-testid=admin-analytics-tab]').textContent)"), false);
        console.log(`PASS ${width}x${height}: warm-up + Pre/Post/48-hour Retention, opposite forms, telemetry, economy isolation, sample charts/drawer/exports/toggle/purge`);
    }
    await pause(500);
    assert.ok(fs.readdirSync(artifacts).filter((f) => f.endsWith(".csv")).length >= 2);
    assert.ok(fs.readdirSync(artifacts).some((f) => f.endsWith(".json")));
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log(`PASS zero Supabase writes / runtime exceptions. Screenshots and downloads: ${artifacts}`);
} finally {
    ws?.close(); chrome.kill();
}
