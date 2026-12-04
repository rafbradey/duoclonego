import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import * as sfx from "../src/utils/uiSfx.js";
import { isCelebrationMuted, launchMiniConfetti } from "../src/utils/celebrationEffects.js";
import { playCorrectSound, playIncorrectSound, playMedicationAudio, speakDrugName, stopSpeech } from "../src/services/audioService.js";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { getUnitMasteryStatus } from "../src/services/lessonService.js";
import { getPendingNarrativeBeat } from "../src/services/pillyService.js";
const read = (path) => readFile(new URL(`../${path}`,import.meta.url),"utf8");
const names = ["playNavTapSound","playNodePopSound","playLockThudSound","playQuestClaimSound","playPurchaseSound","playEquipWhooshSound","playDialogueBlipSound","playHotspotChimeSound"];
for (const name of names) assert.doesNotThrow(() => sfx[name]());
assert.doesNotThrow(() => launchMiniConfetti().dispose());
const store = new Map(); globalThis.localStorage = { getItem:(key)=>store.get(key),setItem:(key,value)=>store.set(key,value) };
let made = 0, notes = [], disconnected = 0, played = 0, spoken = 0;
class AudioMock {
    constructor() { made++; this.state="running";this.currentTime=0;this.destination={}; }
    createOscillator() { const node={frequency:{setValueAtTime:(n)=>notes.push(n),exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}},connect(){},start(){},stop(){this.onended?.();},disconnect(){disconnected++;}}; return node; }
    createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){disconnected++;}};}
    resume(){return Promise.resolve();}
}
const browser = (AudioContext=AudioMock) => Object.assign(new EventTarget(),{AudioContext,innerWidth:375,innerHeight:812,matchMedia:()=>({matches:false})});
globalThis.window=browser();let events=0;window.addEventListener("duoclongo:sfx-mute-changed",()=>events++);
sfx.setSfxMuted(true);assert.equal(isCelebrationMuted(),true);assert.equal(sfx.isSfxMuted(),true);
for(const name of names)assert.doesNotThrow(()=>sfx[name]());playCorrectSound();playIncorrectSound();assert.equal(made,0);assert.equal(events,1);
globalThis.Audio=class extends EventTarget {constructor(url){super();this.src=url;}play(){played++;return Promise.resolve();}pause(){}};
globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
window.speechSynthesis={cancel(){},getVoices:()=>[],speak(){spoken++;}};
assert.ok(playMedicationAudio("lasa_001_a"));assert.ok(speakDrugName("bupropion"));assert.equal(played,1);assert.equal(spoken,1,"Clinical audio remains audible while UI SFX are muted");stopSpeech();
sfx.setSfxMuted(false);for(const name of names)sfx[name]({kind:"advance"});assert.equal(made,1,"All eight cues share one lazy UI context");assert.ok(notes.length>=16);assert.ok(disconnected>=notes.length*2);
let clock=Date.now()+1000;const originalNow=Date.now;Date.now=()=>clock;
try {let before=notes.length;sfx.playDialogueBlipSound({side:"right"});sfx.playDialogueBlipSound({side:"right"});assert.equal(notes.length,before+1);clock+=56;sfx.playDialogueBlipSound();assert.equal(notes.length,before+2);}finally{Date.now=originalNow;}
assert.equal(sfx.toggleSfxMuted(),true);assert.equal(store.get("duoclongo_completion_muted"),"true");sfx.playNavTapSound({forceUnmuted:true});assert.equal(notes.at(-1),780);sfx.setSfxMuted(false);
for (const Mode of [class {constructor(){throw Error("Audio unavailable");}},class extends AudioMock{constructor(){super();this.state="suspended";}resume(){return Promise.reject(Error("Autoplay denied"));}},class extends AudioMock{createGain(){throw Error("No gain");}}]) {
    globalThis.window=browser(Mode);for(const name of names)assert.doesNotThrow(()=>sfx[name]({kind:"advance"}));await Promise.resolve();await Promise.resolve();
}
let release;class DelayedAudio extends AudioMock{constructor(){super();this.state="suspended";globalThis.phase419Ctx=this;}resume(){return new Promise((resolve)=>{release=resolve;});}}
globalThis.window=browser(DelayedAudio);const beforeStale=notes.length;let time=originalNow();Date.now=()=>time;
try {sfx.playNavTapSound();time+=200;globalThis.phase419Ctx.state="running";release();await Promise.resolve();await Promise.resolve();assert.equal(notes.length,beforeStale,"Late resumed requests are dropped");}finally{Date.now=originalNow;delete globalThis.phase419Ctx;}
globalThis.window=browser();window.matchMedia=()=>({matches:true});globalThis.document=new EventTarget();globalThis.requestAnimationFrame=()=>{throw Error("Reduced motion must not schedule frames");};assert.doesNotThrow(()=>launchMiniConfetti().dispose());
let appended=0,removed=0,nextFrame=0;const frames=new Map();window.matchMedia=()=>({matches:false});document.body={append(){appended++;}};
document.createElement=()=>({style:{},setAttribute(){},remove(){removed++;},getContext:()=>({scale(){},clearRect(){},fillRect(){}})});
globalThis.requestAnimationFrame=(fn)=>{frames.set(++nextFrame,fn);return nextFrame;};globalThis.cancelAnimationFrame=(id)=>frames.delete(id);
const burst=launchMiniConfetti({left:10,top:20,width:20,height:20});assert.equal(appended,1);burst.dispose();burst.dispose();assert.equal(removed,1);assert.equal(frames.size,0);
const automatic=launchMiniConfetti(null,{durationMs:1});const [id,fn]=[...frames.entries()][0];frames.delete(id);fn(performance.now()+20);assert.equal(removed,2);automatic.dispose();
for(const key of ["window","document","Audio","SpeechSynthesisUtterance","requestAnimationFrame","cancelAnimationFrame"])delete globalThis[key];sfx.setSfxMuted(false);delete globalThis.localStorage;
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:"custom",plugins:[{
    name:"phase419-live-map",enforce:"pre",
    resolveId(source){if(source.endsWith("/context/AuthContext.jsx"))return "\0phase419-auth";},
    load(id){if(id==="\0phase419-auth")return "export const useAuth=()=>({user:null,signOut:()=>{}});";},
    transform(source,id){
        if(!id.includes("phase419-harness"))return;
        return source.replace('import { Fragment, useEffect, useState } from "react";','import { Fragment } from "react"; const {useEffect,useState}=globalThis.phase419Hooks;')
            .replace('import useGuideModalOpen from "../../hooks/useGuideModalOpen.js";','const useGuideModalOpen=()=>Boolean(globalThis.phase419Modal);');
    }
}]});
try {
    const {default:Popover,computePopoverPlacement,buildStagePreviewModel,buildNpcPreviewModel}=await vite.ssrLoadModule("/src/components/PharmacyMap/NodePreviewPopover.jsx");
    for(const viewportWidth of [360,390,430,768,1280,1440,1920])for(const x of [0,12,viewportWidth-12])for(const y of [15,650]){
        const p=computePopoverPlacement({anchorRect:{left:x,width:24,top:y,bottom:y+24},popoverWidth:290,popoverHeight:220,viewportWidth,viewportHeight:812,bottomClearance:150});
        assert.ok(p.left>=12&&p.left+p.width<=viewportWidth-12);assert.ok(p.top>=12&&p.top+220<=662);assert.ok(p.caretX>=22&&p.caretX<=p.width-22);if(y===650)assert.equal(p.side,"above");
    }
    const render=(Component,props)=>renderToStaticMarkup(createElement(MemoryRouter,null,createElement(Component,props)));
    const unit=allUnits[0],zone=PHARMACY_ZONES[0],level={id:"level_001",title:"First drill",xp:15};
    const args={level,index:0,unlocked:true,isUnitUnlocked:true};
    assert.equal(buildStagePreviewModel(args).ctaLabel,"START +15 XP");assert.equal(buildStagePreviewModel({...args,level:{...level,type:"unit_mastery",xp:undefined}}).ctaLabel,"START +25 XP");
    assert.equal(buildStagePreviewModel({...args,done:true,stars:2}).ctaLabel,"PRACTICE FOR PLATINUM +8 XP");assert.equal(buildStagePreviewModel({...args,done:true,stars:4}).ctaLabel,"REPLAY PLATINUM +4 XP");
    assert.equal(buildStagePreviewModel({...args,unlocked:false,index:3}).message,"Complete Stage 3 first");
    assert.equal(buildStagePreviewModel({...args,unlocked:false,level:{type:"unit_mastery"},needsSignOff:true,preMasteryNpcName:"Alex"}).message,"Complete Alex’s Sign-Off first");
    assert.equal(buildStagePreviewModel({...args,isUnitUnlocked:false,unitIdx:1}).message,"Earn 24/24 ★ Platinum in Zone 1 first");
    const npc=buildNpcPreviewModel({pin:zone.npcPins[0],availability:{available:true},caseDef:{diamondsReward:20,xpReward:15}});
    assert.equal(npc.ctaLabel,"TALK TO ALEX →");assert.equal(npc.rewardText,"+20 💎 · +15 XP");assert.equal(buildNpcPreviewModel({pin:zone.npcPins[0],availability:{available:true},completed:true}).ctaLabel,"REPLAY ASSIST →");
    const locked=buildNpcPreviewModel({availability:{requiredStageNumber:2}});assert.equal(locked.message,"Complete Stage 2 first");
    for(const model of [buildStagePreviewModel(args),npc,locked]) {const html=render(Popover,{model,route:model.kind==="stage"?"/lesson/level_001":null});assert.ok(html.includes(model.kind==="locked"?"Locked node":model.kind==="npc"?"NPC Preview":"Stage Preview"));if(model.kind!=="locked")assert.ok(html.includes(model.ctaLabel));}
    const {default:Layout}=await vite.ssrLoadModule("/src/components/Layout/AppLayout.jsx");const layout=render(Layout,{});for(const token of ["desktop-hud-sfx-btn","mobile-sfx-toggle-btn",'aria-pressed="false"',"Mute sound effects"])assert.ok(layout.includes(token),token);
    globalThis.localStorage={getItem:()=>"true"};const mutedHud=render(Layout,{});assert.ok(mutedHud.includes("Unmute sound effects"));assert.ok((mutedHud.match(/aria-pressed="true"/g)||[]).length>=2);delete globalThis.localStorage;
    const {default:Map}=await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx");const props={unit,unitIdx:0,zone,user:{},isUnitUnlocked:true,unitMastery:getUnitMasteryStatus(unit,{})};
    assert.ok(render(Map,props).includes('data-onboarding-target="first-stage-node"'));assert.ok(render(Map,props).includes('href="/lesson/level_001"'));assert.equal((render(Map,{...props,isUnitUnlocked:false}).match(/aria-disabled="true"/g)||[]).length,9);
    // Real node click handlers under a minimal React scheduler: preview must precede launch.
    let cursor=0,dirty=false;const slots=[],effects=[],cleanups=[];
    globalThis.phase419Hooks={useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==="function"?initial():initial;return[slots[i],(v)=>{const n=typeof v==="function"?v(slots[i]):v;if(n!==slots[i]){slots[i]=n;dirty=true;}}];},useEffect(effect,deps){const i=cursor++,old=slots[i];if(!old||deps.some((v,j)=>v!==old[j])){slots[i]=deps;effects.push(()=>{cleanups[i]?.();cleanups[i]=effect();});}}};
    globalThis.window=new EventTarget();const {default:Live}=await vite.ssrLoadModule("/src/components/PharmacyMap/PharmacyMap.jsx?phase419-harness");
    let launched=0,npcLaunched=0,open=false;const anchor={getBoundingClientRect:()=>({left:20,top:100,bottom:140,width:40,height:40})};
    const liveProps={...props,user:{completed_lessons:unit.normalLevels.map((l)=>l.id)},onAttemptLevel:()=>launched++,onSelectNpc:()=>npcLaunched++,onPreviewOpenChange:(value)=>{open=value;}};
    const run=()=>{let tree;do{dirty=false;cursor=0;tree=Live(liveProps);}while(dirty);while(effects.length)effects.shift()();return tree;};
    const find=(node,predicate)=>Array.isArray(node)?node.flatMap((n)=>find(n,predicate)):!isValidElement(node)?[]:[...(predicate(node)?[node]:[]),...find(node.props.children,predicate)];
    let tree=run();const link=find(tree,(n)=>n.props["data-onboarding-target"]==="first-stage-node")[0];let prevented=false;
    link.props.onClick({button:0,preventDefault(){prevented=true;},currentTarget:anchor});assert.equal(open,true,"Onboarding/narrative guard is notified synchronously before persistence events");tree=run();assert.equal(prevented,true);assert.equal(launched,0);assert.equal(open,true);
    let preview=find(tree,(n)=>n.type===Popover)[0];assert.equal(preview.props.model.kind,"stage");preview.props.onStart({});tree=run();assert.equal(launched,1);assert.equal(open,false);
    find(tree,(n)=>n.props.className?.startsWith?.("pharmacy-npc-node active"))[0].props.onClick({currentTarget:anchor});tree=run();assert.equal(npcLaunched,0);preview=find(tree,(n)=>n.type===Popover)[0];preview.props.onStart({});run();assert.equal(npcLaunched,1);
    const lockedButton=find(tree,(n)=>n.props["aria-disabled"]==="true")[0];
    lockedButton.props.onClick({currentTarget:anchor});tree=run();assert.equal(find(tree,(n)=>n.type===Popover)[0].props.model.kind,"locked");assert.equal(launched,1);assert.equal(npcLaunched,1);find(tree,(n)=>n.props["aria-disabled"]==="true")[0].props.onClick({currentTarget:anchor});tree=run();assert.equal(find(tree,(n)=>n.type===Popover)[0].props.model.kind,"locked","Repeated locked taps keep the prerequisite visible");find(tree,(n)=>n.type===Popover)[0].props.onDismiss();tree=run();
    const before=slots[1];link.props.onClick({button:0,ctrlKey:true,currentTarget:anchor,preventDefault(){throw Error("Modified links must stay native");}});assert.equal(slots[1],before);
    liveProps.user={hearts:0};liveProps.onAttemptLevel=(event)=>event.preventDefault();tree=run();let remediated=false;
    find(tree,(n)=>n.props["data-onboarding-target"]==="first-stage-node")[0].props.onClick({button:0,ctrlKey:true,currentTarget:anchor,preventDefault(){remediated=true;}});assert.equal(remediated,true,"Modified links still honor the existing zero-heart attempt guard");
    const narrativeArgs={pathname:"/learn",user:{has_completed_onboarding:true,seen_narrative_beats:[]},units:[unit],zone,isUnitUnlocked:true,loading:false,onboardingActive:false,modalOpen:true};assert.equal(getPendingNarrativeBeat(narrativeArgs),null);
    cleanups.forEach((fn)=>fn?.());delete globalThis.window;delete globalThis.phase419Hooks;delete globalThis.phase419Modal;
}finally{await vite.close();delete globalThis.window;delete globalThis.phase419Hooks;}
const wiring={"components/Layout/AppLayout.jsx":["duoclongo:sfx-mute-changed","launchMiniConfetti","handleMobileQuestClaim(quest)","lastClaimRectRef","recentlyClaimedKey"],"components/Sidebar/Sidebar.jsx":["playNavTapSound"],"components/SidebarNav/SidebarNav.jsx":["playNavTapSound"],"components/MobileNav/MobileNav.jsx":["playNavTapSound"],"components/VNDialogue/VNDialogueBox.jsx":["playDialogueBlipSound","revealedNonSpace % 3","playNavTapSound"],"components/LessonCompletion/LessonCompletion.jsx":["duoclongo:sfx-mute-changed"],"pages/Quests/Quests.jsx":["playQuestClaimSound","launchMiniConfetti","recentlyClaimedKey"],"pages/Shop/Shop.jsx":["playPurchaseSound","launchMiniConfetti","justPurchasedKey","justEquippedKey","playEquipWhooshSound"],"pages/Profile/Profile.jsx":["justEquippedKey","playEquipWhooshSound"],"components/LevelUpToast/LevelUpToast.jsx":["playQuestClaimSound","launchMiniConfetti"],"pages/Learn/Learn.jsx":["modalOpen: Boolean(modalOpen || isNodePreviewOpen)","onPreviewOpenChange={setIsNodePreviewOpen}","hotspotsDisabled={Boolean(modalOpen || onboardingActive || narrativeBeat)}","playNavTapSound"],"components/PharmacyMap/PharmacyMap.jsx":["playLockThudSound","playHotspotChimeSound","onAttemptLevel?.(event, level)","onSelectNpc?.(pin)"]};
for(const[file,tokens]of Object.entries(wiring)){const source=await read(`src/${file}`);for(const token of tokens)assert.ok(source.includes(token),`${file}: ${token}`);}
const anim=await read("src/styles/animations.css");for(const token of ["rewardBadgePop","wardrobeShimmer","lockedNodeShake","nodePopoverEnter","prefers-reduced-motion"])assert.ok(anim.includes(token));
const guide=await read("src/components/ContextualGuide/ContextualGuide.jsx");assert.ok(guide.indexOf("setCompleted(true);")<guide.indexOf("Promise.resolve(persistOnFinish"),"Final spotlight releases before asynchronous persistence");
const coordinates=execFileSync("git",["-c","safe.directory=D:/3/duoclonego","diff","--","src/data/pharmacyZones.js","src/services/mapObjectiveService.js"],{encoding:"utf8"});assert.equal(coordinates,"");
console.log("Phase 4.19 SFX/mute/clinical-audio separation, shared context/throttle/stale resume, confetti cleanup, edge-clamped stage/NPC/locked previews, live preview-before-launch/native modifiers, HUD controls, onboarding collision and app-wide feedback checks passed.");
