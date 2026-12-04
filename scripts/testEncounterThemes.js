import { auditThemeSurfaces } from "./auditThemeSurfaces.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { THEMES_CATALOG } from "../src/data/themes.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { allUnits } from "../src/data/levels/index.js";
import { getNpcCaseById } from "../src/services/npcService.js";
const read = (path) => readFile(new URL(`../${path}`,import.meta.url),"utf8");
const themeCss = await read("src/styles/themes.css");
const blocks = [...themeCss.matchAll(/\[data-theme="([a-z_]+)"\] \{([^}]+)\}/g)];
const luminance = (hex) => { const v = hex.match(/[a-f0-9]{2}/gi).map((x) => parseInt(x,16)/255).map((x) => x<=.04045?x/12.92:((x+.055)/1.055)**2.4); return v[0]*.2126+v[1]*.7152+v[2]*.0722; };
const ratio = (a,b) => { const v = [luminance(a),luminance(b)].sort((x,y)=>x-y); return (v[1]+.05)/(v[0]+.05); };
const mix = (a,b,weight) => a.match(/../g).map((value,index) => Math.round(parseInt(value,16)*weight+parseInt(b.slice(index*2,index*2+2),16)*(1-weight)).toString(16).padStart(2,"0")).join("");
const ids = ["default", ...THEMES_CATALOG.map((theme) => theme.id)];
assert.equal(ids.length,16);
for (const id of ids) {
    const block = blocks.find((match) => match[1]===id && match[2].includes("--bg-page:"))?.[2];
    assert.ok(block,id);
    const colors = Object.fromEntries([...block.matchAll(/--([a-z-]+): #([a-f0-9]+);/g)].map((m)=>[m[1],m[2]]));
    for (const key of ["bg-page","bg-surface","color-primary","color-primary-hover","color-secondary","text-white"]) assert.ok(colors[key],`${id}:${key}`);
    assert.ok(ratio(colors["color-primary"],"000000")>=4.5,`${id}: CTA contrast`);
    assert.ok(ratio(colors["color-primary-hover"],id==="cloud_nine"?"ffffff":"000000")>=4.5,`${id}: hover contrast`);
    const selected = mix(colors["color-primary"],colors["bg-surface"],.12);
    const muted = mix(colors["text-white"],colors["bg-surface"],.75);
    assert.ok(ratio(colors["text-white"],selected)>=4.5,`${id}: selected option/nameplate contrast`);
    assert.ok(ratio(muted,colors["bg-surface"])>=4.5,`${id}: muted label contrast`);
    const secondaryInk = mix(colors["color-secondary"],colors["text-white"],.2);
    assert.ok(ratio(secondaryInk,colors["bg-surface"])>=4.5,`${id}: secondary text ink`);
    const accentInk = mix(colors["color-primary"],colors["text-white"],.2);
    assert.ok(ratio(accentInk,colors["bg-surface"])>=4.5,`${id}: gameplay accent ink`);
    assert.ok(ratio(accentInk,selected)>=4.5,`${id}: selected matching label`);
}
for (const token of [":root, [data-theme]", "--vn-theme-primary: var(--color-primary", "--vn-theme-secondary: var(--color-secondary", "--vn-theme-on-primary: #000000", '[data-theme="cloud_nine"] { --vn-theme-on-hover: #ffffff; }']) assert.ok(themeCss.includes(token),token);
const vite = await createServer({server:{middlewareMode:true,hmr:false},appType:"custom",plugins:[{
    name:"theme-scene-fixtures",enforce:"pre",transform(source,id) {
        if (id.replaceAll("\\","/").endsWith("/PharmacyMap/NpcEncounterModal.jsx")) return source.replace('useState("intro")','useState(globalThis.encounterThemeStage)')
            .replace('useState(() => selectRandomNpcQuestion(npcPin.id))','useState(() => globalThis.encounterThemeQuestion)');
    }
}]});
try {
    const { default: Modal } = await vite.ssrLoadModule("/src/components/PharmacyMap/NpcEncounterModal.jsx");
    const { default: Pilly } = await vite.ssrLoadModule("/src/components/PillyDialogue/PillyDialogueBox.jsx");
    const { applyThemeToDocument } = await vite.ssrLoadModule("/src/services/userService.js");
    const render = (Component,props,id) => renderToStaticMarkup(createElement(MemoryRouter,null,createElement("div",{"data-theme":id},createElement(Component,props))));
    for (const id of ids) {
        const attrs = () => ({ attributes: new Map(), setAttribute(key,value){this.attributes.set(key,value);}, removeAttribute(key){this.attributes.delete(key);} });
        globalThis.document = { documentElement: attrs(),body:attrs() };
        applyThemeToDocument(id);
        for (const element of [document.documentElement,document.body]) assert.equal(element.attributes.get("data-theme"),id==="default"?undefined:id);
        delete globalThis.document;
        for (const [index,zone] of PHARMACY_ZONES.entries()) {
            const unit = allUnits[index], pin = zone.npcPins[0];
            globalThis.encounterThemeQuestion = getNpcCaseById(pin.id).questions[0];
            for (const stage of ["intro","decision"]) {
                globalThis.encounterThemeStage = stage;
                const html = render(Modal,{npcPin:pin,zoneName:zone.zoneName,zoneAccent:zone.accentColor,unit,isUnitUnlocked:true,user:{completed_lessons:unit.normalLevels.map((level)=>level.id)},onClose:()=>{}},id);
                for (const token of ["vn-theme-primary","vn-theme-secondary","pilly-nameplate","vn-dual-stage"]) assert.ok(html.includes(token),`${id}: ${token}`);
                if (stage==="decision") assert.ok(html.includes("duo-button-primary") && html.includes("clinical-prop-card"));
            }
        }
        assert.ok(render(Pilly,{lines:[{text:"Theme-aware mentor."}]},id).includes("pilly-portrait"));
    }
} finally {await vite.close();delete globalThis.document;delete globalThis.encounterThemeQuestion;delete globalThis.encounterThemeStage;}
const vn = await read("src/components/VNDialogue/VNDialogueBox.css"), npc = await read("src/components/PharmacyMap/NpcEncounterModal.css");
for (const token of ["var(--vn-theme-surface)","var(--vn-theme-page)","var(--vn-theme-primary)","var(--vn-theme-on-primary", "var(--vn-theme-on-hover", ".vn-choice.selected", "max-width: 768px", "prefers-reduced-motion"]) assert.ok(vn.includes(token),token);
for (const file of [vn,npc]) for (const obsolete of ["rgba(14,48,40", "rgba(8,31,29", "rgba(17,60,48", "#8ce5cc","#2ecc71"]) assert.ok(!file.includes(obsolete),obsolete);
const paper = await read("src/components/ClinicalPropCard/ClinicalPropCard.css");
for (const token of ["--prop-ink: #241f1c", "--prop-ink: #1e293b", "--prop-muted: #534b45", "--vn-theme-primary", "color: var(--prop-ink)"]) assert.ok(paper.includes(token),token);

const surfaceAudit = await auditThemeSurfaces();
assert.deepEqual(surfaceAudit.unreviewed, []);
for (const file of [
    "src/components/FeedbackDrawer/FeedbackDrawer.css", "src/components/QuestionCard/MatchingQuestion.css",
    "src/components/QuestionCard/TallManQuestion.css", "src/components/QuestionCard/MultipleChoiceQuestion.css",
    "src/components/QuestionCard/SoundAlikeQuestion.css", "src/components/QuestionCard/QuestionInfoModal.css",
    "src/components/LessonCompletion/LessonCompletion.css", "src/pages/Lesson/LessonSession.css",
    "src/components/GuidebookModal/GuidebookModal.css", "src/components/UnitDescriptionModal/UnitDescriptionModal.css",
    "src/pages/Practice/Practice.css", "src/pages/Quests/Quests.css", "src/pages/Shop/Shop.css", "src/pages/Profile/Profile.css"
]) {
    const css = await read(file);
    assert.ok(css.includes("var(--"), file);
    for (const stale of ["#173327", "#3b181e", "rgba(88, 204, 2, 0.15)", "rgba(15,58,47,.85)"]) assert.ok(!css.includes(stale), `${file}: ${stale}`);
}
const feedback = await read("src/components/FeedbackDrawer/FeedbackDrawer.css");
assert.ok(feedback.includes("var(--ui-on-danger)"));
assert.ok((await read("src/components/QuestionCard/QuestionInfoModal.css")).includes("color: var(--ui-on-primary)"));

console.log("Encounter themes passed: default + 15 unlockables, root/body application, all-zone briefing/decision and Pilly SSR, primary/hover/selected/muted contrast >=4.5:1, captured paper-safe accents, responsive/reduced-motion and no stale teal surfaces.");
