import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import * as accounts from "../src/services/accountService.js";
import * as auth from "../src/services/authService.js";
import * as users from "../src/services/userService.js";
import * as preview from "../src/services/adminPreviewService.js";
import { isLevelUnlocked, getUnitMasteryStatus } from "../src/services/lessonService.js";
import { isNpcAvailable } from "../src/services/npcService.js";
import { allUnits } from "../src/data/levels/index.js";
import { PHARMACY_ZONES } from "../src/data/pharmacyZones.js";
import { exportCurriculumJson } from "../src/services/cmsService.js";

const original = await users.getCurrentUser();
try {
    accounts.resetDemoAccounts();
    await users.setUserRole("admin");
    let actor = await users.getCurrentUser();
    let directory = await accounts.listAccounts(actor);
    assert.equal(directory.mode, "demo"); assert.equal(directory.accounts.length, 5);
    assert.equal(directory.accounts.filter(a => !a.is_active).length, 1);
    assert.equal(accounts.findDemoAccountByEmail("BIANCA.CRUZ@LASA-DEMO.EDU").is_active, false);
    assert.equal(accounts.validateAccountDraft({ displayName: "X", username: "no space", email: "bad", role: "owner" }).valid, false);
    const created = await accounts.createAccount({ displayName: "Elena Rivera", username: "elena_rx", email: "elena@lasa-demo.edu", role: "student" }, actor);
    assert.ok(created.ok, created.error);
    assert.equal((await accounts.createAccount({ displayName: "Other Student", username: "other_rx", email: "ELENA@LASA-DEMO.EDU", role: "student" },actor)).ok, false);
    assert.equal((await accounts.createAccount({ displayName: "Other Student", username: "ELENA_RX", email: "other@lasa-demo.edu", role: "student" },actor)).ok, false);
    assert.ok((await accounts.updateAccount(created.account.id,{display_name:"Elena Rivera, PharmD",role:"admin"},actor)).ok);
    assert.equal(accounts.findDemoAccountByEmail(created.account.email).display_name,"Elena Rivera, PharmD");
    assert.ok((await accounts.setAccountRole(created.account.id,"student",actor)).ok);
    assert.ok((await accounts.setAccountActive(created.account.id,false,actor)).ok);
    assert.match((await auth.signIn({email:created.account.email,password:"demo123"})).error.message,/deactivated/i);
    assert.match((await auth.signIn({email:"bianca.cruz@lasa-demo.edu",password:"demo123"})).error.message,/deactivated/i);
    assert.ok((await accounts.setAccountActive(created.account.id,true,actor)).ok);
    assert.ok((await accounts.requestPasswordReset(created.account.id)).ok);
    assert.ok(accounts.findDemoAccountByEmail(created.account.email).lastResetRequestedAt);
    assert.equal((await auth.sendPasswordResetEmail("bad")).ok,false);
    assert.ok((await auth.sendPasswordResetEmail(created.account.email)).demo);
    assert.match((await accounts.setAccountActive(actor.id,false,actor)).error,/own active account/);
    directory = await accounts.listAccounts(actor);
    for (const a of directory.accounts.filter(a=>a.role==="admin" && a.id!==actor.id)) assert.ok((await accounts.setAccountActive(a.id,false,actor)).ok);
    assert.match((await accounts.setAccountRole(actor.id,"student",actor)).error,/at least one active Educator/);
    await assert.rejects(()=>users.setUserRole("student"),/at least one active Educator/);
    assert.ok((await accounts.updateAccount(actor.id,{display_name:"Current Educator",username:"current_educator"},actor)).ok);
    assert.equal((await users.getCurrentUser()).display_name,"Current Educator");
    for (const a of (await accounts.listAccounts(await users.getCurrentUser())).accounts) assert.ok(!exportCurriculumJson().includes(a.email),"Curriculum backup excludes account emails");
    const result = await auth.signIn({email:created.account.email,password:"demo123"});
    assert.equal(result.error,null); assert.equal((await users.getCurrentUser()).id,created.account.id);
    assert.equal((await users.getCurrentUser()).role,"student");
    await auth.signOut(); assert.equal((await users.getCurrentUser()).role,"student");
    users.activateDemoAccount(actor);
    assert.ok((await accounts.setAccountActive("acct_demo_reyes",true,actor)).ok);

    const student = {id:"student",role:"student",is_active:true,completed_lessons:[],completed_npcs:[],level_stars:{},xp:0};
    const admin = {...student,id:"teacher",role:"admin"};
    const baseline = JSON.stringify(admin);
    preview.setAdminZonePreviewEnabled(false);
    assert.equal(isLevelUnlocked(allUnits.at(-1).masteryLevel.id,admin),false);
    preview.setAdminZonePreviewEnabled(true);
    assert.equal(preview.isAdminZonePreviewEnabled(null),false);
    assert.equal(preview.isAdminZonePreviewEnabled(student),false);
    assert.equal(isLevelUnlocked(allUnits.at(-1).masteryLevel.id,student),false);
    assert.equal(isLevelUnlocked(allUnits.at(-1).masteryLevel.id,admin),true);
    assert.equal(isLevelUnlocked("not_a_level",admin),false);
    for (const [i,zone] of PHARMACY_ZONES.entries()) for (const pin of zone.npcPins) {
        const available = isNpcAvailable(pin,allUnits[i],admin,false);
        assert.equal(available.available,true); assert.equal(available.statusLabel,"Educator Preview");
        assert.equal(isNpcAvailable(pin,allUnits[i],student,false).available,false);
    }
    assert.equal(getUnitMasteryStatus(allUnits[0],admin).isUnitMastered,false);
    assert.equal(JSON.stringify(admin),baseline);
    preview.setAdminZonePreviewEnabled(false); assert.equal(isLevelUnlocked(allUnits.at(-1).masteryLevel.id,admin),false);
    preview.setAdminZonePreviewEnabled(true); await users.setUserRole("student"); assert.equal(preview.isAdminZonePreviewEnabled(admin),false);
} finally { preview.setAdminZonePreviewEnabled(false); accounts.resetDemoAccounts(); users.setUserProfileCache(original); }

globalThis.phase5cAuth = {};
globalThis.phase5cCloud = {
    auth: {
        signInWithPassword: async () => ({data:null,error:{message:"Invalid login credentials"}}),
        signUp: async () => ({data:{user:{id:"pending"},session:null},error:null}),
        signOut: async () => ({error:null}),
        resetPasswordForEmail: async (email,options) => { globalThis.phase5cReset={email,options}; return {error:null}; }
    },
    from: () => ({select:()=>({eq:()=>({maybeSingle:async()=>({data:{is_active:false},error:null})})})})
};
const vite = await createServer({server:{middlewareMode:true,hmr:false},appType:"custom",plugins:[{
    name:"phase5c-auth-fixtures",enforce:"pre",
    transform(source,id) {
        if(id.replaceAll("\\","/").endsWith("/ProtectedRoute/ProtectedRoute.jsx")) return source.replace('import { Navigate, Outlet, useLocation, useNavigate } from "react-router";', 'import {useLocation,useNavigate} from "react-router";import {createElement} from "react";const Navigate=props=>createElement("span",{"data-redirect":props.to});const Outlet=()=>createElement("span",{},"Allowed");');
    },
    resolveId(source,importer) {
        if(source.endsWith("/context/AuthContext.jsx"))return "\0phase5c-context";
        if(source.endsWith("/services/supabaseClient.js") || source==="./supabaseClient.js")return "\0phase5c-cloud";
        if(source==="react-router"&&importer?.replaceAll("\\","/").endsWith("/ProtectedRoute/ProtectedRoute.jsx"))return "\0phase5c-router";
    },
    load(id) {
        if(id==="\0phase5c-context")return "export const useAuth=()=>globalThis.phase5cAuth; export const AUTH_STATUS={AUTHENTICATED:'authenticated'};";
        if(id==="\0phase5c-cloud")return "export const supabase=globalThis.phase5cCloud;export const isSupabaseConfigured=true;export const IS_DEMO_MODE=false;";
        if(id==="\0phase5c-router")return "import {createElement} from 'react';export {useLocation,useNavigate} from 'react-router';export const Navigate=props=>createElement('span',{'data-redirect':props.to});export const Outlet=()=>createElement('span',{},'Allowed');";
    }
}]});
try {
    const {default:Protected}=await vite.ssrLoadModule("/src/components/ProtectedRoute/ProtectedRoute.jsx");
    const render=()=>renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/admin/accounts"]},createElement(Protected)));
    globalThis.phase5cAuth={isLoading:true}; assert.match(render(),/Checking session/);
    globalThis.phase5cAuth={isDeactivated:true,isAuthenticated:true}; assert.match(render(),/Account Deactivated/);assert.match(render(),/Return to Sign In/);
    globalThis.phase5cAuth={isAuthenticated:false}; assert.match(render(),/data-redirect="\/login"/);
    globalThis.phase5cAuth={isAuthenticated:true}; assert.match(render(),/Allowed/);
    globalThis.phase5cAuth={isAuthenticated:true,user:{id:"educator",role:"admin",is_active:true}};
    const {default:Workshop}=await vite.ssrLoadModule("/src/pages/Admin/AdminConsole.jsx");
    const workshop=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(Workshop,{initialTab:"accounts"})));
    assert.match(workshop,/Account directory/);assert.match(workshop,/Add Account/);assert.ok(!workshop.includes('[object Object]'));
    const {default:Login}=await vite.ssrLoadModule("/src/pages/Login/Login.jsx");
    const login=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(Login)));
    assert.ok(!login.includes("LAUNCH DEMO"));assert.match(login,/Forgot password/);
    const live=await vite.ssrLoadModule("/src/services/authService.js");
    const denied=await live.signIn({email:"student@example.edu",password:"wrong"});
    assert.equal(denied.user,null);assert.match(denied.error.message,/Invalid login/);
    const pendingSignup=await live.signUp({email:"new@example.edu",password:"secret"});
    assert.equal(pendingSignup.needsConfirmation,true);assert.equal(pendingSignup.error,null);assert.equal(pendingSignup.session,null);
    const {default:AuthConfirm}=await vite.ssrLoadModule("/src/pages/AuthConfirm/AuthConfirm.jsx");
    assert.match(renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/auth/confirm?state=pending&email=new@example.edu"]},createElement(AuthConfirm))),/Check your inbox/);
    assert.match(renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/auth/confirm?verified=1"]},createElement(AuthConfirm))),/Email Confirmed!/);
    assert.match(renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/auth/confirm?error=access_denied"]},createElement(AuthConfirm))),/Link expired or already used/);
    globalThis.phase5cCloud.auth.signInWithPassword=async()=>({data:{user:{id:"inactive"},session:{user:{id:"inactive"}}},error:null});
    assert.match((await live.signIn({email:"inactive@example.edu",password:"secret"})).error.message,/deactivated/);
    assert.ok((await live.sendPasswordResetEmail("student@example.edu")).ok);assert.equal(globalThis.phase5cReset.email,"student@example.edu");
    const liveActor={id:"live-educator",role:"admin",is_active:true,display_name:"Live Educator",username:"live_educator",email:"educator@example.edu"};
    const liveStudent={id:"live-student",role:"student",is_active:true,display_name:"Live Student",username:"live_student",email:"student@example.edu"};
    const roster=[liveActor,liveStudent];
    globalThis.phase5cCloud.from=()=>({select:()=>({order:async()=>({data:roster,error:null})})});
    globalThis.phase5cCloud.rpc=async(name,args)=>{globalThis.phase5cRpc={name,args};return {data:{...liveStudent,display_name:args.p_display_name,username:args.p_username,role:args.p_role,is_active:args.p_is_active},error:null};};
    const liveAccounts=await vite.ssrLoadModule("/src/services/accountService.js");
    assert.equal((await liveAccounts.listAccounts(liveActor)).mode,"live");
    const edited=await liveAccounts.updateAccount(liveStudent.id,{display_name:"Updated Student"},liveActor);
    assert.ok(edited.ok);assert.equal(globalThis.phase5cRpc.name,"admin_update_account");assert.equal(globalThis.phase5cRpc.args.p_display_name,"Updated Student");
    assert.equal((await liveAccounts.updateAccount(liveStudent.id,{email:"different@example.edu"},liveActor)).ok,false);
    assert.equal((await liveAccounts.setAccountActive(liveActor.id,false,liveActor)).ok,false);
    assert.equal((await liveAccounts.setAccountRole(liveActor.id,"student",liveActor)).ok,false);
    assert.match((await liveAccounts.createAccount({displayName:"New Student",username:"new_student",email:"new@example.edu",role:"student"},liveActor)).notice,/Sign In page/);
    assert.ok((await liveAccounts.requestPasswordReset(liveStudent.id)).ok);
} finally { await vite.close(); for(const key of ["phase5cAuth","phase5cCloud","phase5cReset","phase5cRpc"])delete globalThis[key]; }
const sql=await readFile(new URL("../supabase/migrations/07_phase5c_admin_accounts.sql",import.meta.url),"utf8");
for(const token of ["SECURITY DEFINER SET search_path = public","REVOKE ALL ON TABLE public.profiles FROM anon","profile_access_unchanged","pg_advisory_xact_lock","p_target_id = auth.uid()","at least one active Educator","TO authenticated"])assert.ok(sql.includes(token),token);
console.log("Phase 5C passed: demo account CRUD/guards, duplicate validation, paused sign-in, reset audit/privacy, preview isolation, live auth errors, deactivation and route guards; migration security contracts.");
