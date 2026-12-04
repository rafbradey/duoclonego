# Current Task: Phase 5C — Lightweight Account Management, Auth Enforcement, Educator Zone Preview & Final Defense QA

**Status:** Implemented and locally verified; live SQL migration supplied but not applied.  
**Thesis Alignment:**
- **Chapter 3 `Figure 3.4` & `Table 3.2` (pp. 75–77): `Manage Accounts`** — Enable administrators/educators to create, oversee, edit, activate/deactivate user accounts, manage Student/Educator roles, and trigger password resets.
- **Chapter 3 `Authentication` (pp. 61–62, 72, 77):** Enforce live Supabase session & account-active verification in `ProtectedRoute.jsx`, `AuthContext.jsx`, `authService.js`, and `Login.jsx` while preserving zero-friction offline Demo Mode (`IS_DEMO_MODE = true`) by default for thesis defense safety.
- **Chapter 3 `Data Gathering` (p. 87) & `ROADMAP.md` Anomaly 3:** Provide a clearly labeled, Admin-only **`Preview All Zones`** demonstration toggle so researchers/educators can showcase all 4 pharmacy zones during a 30–40 minute defense/usability walkthrough without altering Student `24/24` Platinum mastery rules or student progress.

---

## Non-Negotiable Architecture, Security & UX Guardrails

1. **Client-Only SPA Security (Zero `service_role` Keys):**
   - Never introduce or reference a Supabase `service_role` key anywhere in `src/`.
   - Password resets use Supabase's safe client API `supabase.auth.resetPasswordForEmail(email, { redirectTo })` in Live Cloud Mode (and record a clear local audit timestamp in Demo Mode).
   - Account deactivation is enforced via `profiles.is_active === false` in `ProtectedRoute.jsx`, `authService.js`, and PostgreSQL RLS/RPC (`supabase/migrations/07_phase5c_admin_accounts.sql`).
2. **Self-Lockout & Last-Educator Protection:**
   - Never allow an educator to deactivate their own active account, or to demote/deactivate the **last active Educator (`role === "admin" && is_active === true`)** in the directory. Surface a clear plain-English message: `"Keep at least one active Educator account so you aren't locked out."`
3. **100% Isolated Student Progression Rules:**
   - Student accounts (`role !== "admin"`) MUST continue obeying sequential stage unlocking, Pre-Mastery Sign-Off, and strict `24/24` Platinum unit mastery gating with zero exceptions.
   - Admin `Preview All Zones` MUST default to **OFF**, apply **ONLY** when `user?.role === "admin"` AND explicitly enabled, auto-disable whenever switching back to Student mode (`setUserRole("student")`), and NEVER write fake completion stars/XP into `user.completed_lessons` or `user.level_stars`!
4. **Zero Developer Jargon & Zero Hardcoded CSS Colors:**
   - Keep Educator Workshop UI warm, plain-English (`Student` / `Educator`, `Active` / `Deactivated`, `Reset Password`, `Preview All Zones`), reuse `<WorkshopInfoTip />`, custom `.workshop-check` / `.workshop-radio`, `.workshop-actions`, and `.workshop-modal-footer` from Phase 5B-Polish.
   - **Zero hardcoded hex/rgb/rgba/hsl color literals** in CSS (`node scripts/auditThemeSurfaces.js` MUST stay at **`0 unreviewed literals`**).
5. **Privacy / Backup Separation:**
   - Keep account directory storage (`lasa_quest_admin_accounts_v1`) completely separate from curriculum backup exports (`exportCurriculumJson()` / `cmsService.js`) so sharing a Workshop curriculum JSON file never exports account emails.

---

## File-by-File Implementation Spec

### 1. Supabase Migration (`supabase/migrations/07_phase5c_admin_accounts.sql`)

Create an idempotent SQL migration building cleanly on `01_phase1_mastery_quests.sql` (which already added `role` and `is_active` to `public.profiles`):
- Define `public.is_admin()` (`LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public`):
  returns `EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active = true)`.
- Tighten `public.profiles` RLS policies (resolving `ROADMAP.md` Anomaly 4):
  - Revoke broad `anon` access to `public.profiles` (`REVOKE ALL ON TABLE public.profiles FROM anon;`).
  - `SELECT`: `"Users or admins can view profiles"` → `USING (auth.uid() = id OR public.is_admin())`.
  - `UPDATE`: `"Users can update own active profile"` → `USING (auth.uid() = id AND is_active = true) WITH CHECK (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid()))` (prevents students from self-promoting to `admin` or self-reactivating!).
- Create `public.admin_update_account(p_target_id UUID, p_display_name TEXT, p_username TEXT, p_role TEXT, p_is_active BOOLEAN)` (`LANGUAGE plpgsql SECURITY DEFINER SET search_path = public`):
  - Asserts `public.is_admin()` (`RAISE EXCEPTION 'Educator access required'`).
  - Validates `p_role IN ('student', 'admin')` and non-empty trimmed `display_name` / `username`.
  - Prevents self-deactivation (`IF p_target_id = auth.uid() AND p_is_active = false THEN RAISE EXCEPTION 'You cannot deactivate your own active account.'`).
  - Prevents demoting or deactivating the last active admin (`SELECT count(*) FROM public.profiles WHERE role = 'admin' AND is_active = true AND id <> p_target_id`).
  - Updates `display_name`, `username`, `role`, `is_active`, `updated_at = NOW()` and returns the updated row as JSONB.
- Grant `EXECUTE ON FUNCTION public.admin_update_account(UUID, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;`.

---

### 2. Dual-Mode Account Management Service (`src/services/accountService.js`)

Create `src/services/accountService.js` supporting **both** Demo Mode (default offline thesis presentation) and Live Supabase Mode (`isSupabaseConfigured && supabase`), with clean Node ESM compatibility (in-memory fallback when `window` is undefined for `scripts/testPhase5C.js`):

- **Storage Key:** `lasa_quest_admin_accounts_v1`.
- **Seed Demo Roster (initialized only when empty in Demo Mode):**
  - Always ensures the currently active user profile (from `getCurrentUser()`) is represented and kept in sync (`display_name`, `username`, `email`, `role`, `is_active`), PLUS 4 realistic simulated pharmacy cohort records:
    1. `Dr. M. Reyes` (`mreyes_pharmd`, `m.reyes@lasa-demo.edu`, `role: "admin"`, `is_active: true`)
    2. `Clara Santos` (`csantos_rx`, `clara.santos@lasa-demo.edu`, `role: "student"`, `is_active: true`)
    3. `Paolo Mendoza` (`pmendoza_rx`, `paolo.mendoza@lasa-demo.edu`, `role: "student"`, `is_active: true`)
    4. `Bianca Cruz` (`bcruz_rx`, `bianca.cruz@lasa-demo.edu`, `role: "student"`, `is_active: false`) *(demonstrates deactivated status right out of the box!)*
- **Validation Helper (`validateAccountDraft(draft, { existingAccounts, editingId })`):**
  - `displayName`: required, trimmed `2–60` chars.
  - `username`: required, trimmed `3–32` chars (`^[a-z0-9._-]+$` case-insensitive), unique across accounts.
  - `email`: required, valid email format (`^[^\s@]+@[^\s@]+\.[^\s@]+$`), unique case-insensitively across accounts.
  - `role`: `"student"` or `"admin"`.
- **Exported Functions:**
  1. `listAccounts(currentUser = null)` → `Promise<{ ok, accounts, mode: "demo" | "live", error? }>`
     - Live Mode: queries `supabase.from("profiles").select("id, username, display_name, email, role, is_active, xp, created_at, updated_at").order("created_at", { ascending: false })`.
     - Demo Mode: reads `lasa_quest_admin_accounts_v1`, merges/syncs `currentUser` by `id` or `email`, persists, and returns sorted accounts.
  2. `createAccount(draft, currentUser = null)` → `Promise<{ ok, account?, error?, errors?, notice? }>`
     - Validates via `validateAccountDraft`.
     - Demo Mode: creates account (`id: acct_${Date.now().toString(36)}`, `is_active: true`, `xp: 0`, `created_at: ISO`, `lastResetRequestedAt: null`), saves, dispatches `duoclongo:accounts-updated`.
     - Live Mode: returns a clear plain-English guidance notice or triggers safe invitation flow without exposing `service_role` (e.g., explains that in Live Cloud Mode, new students register via `/login` → `Create Account` and immediately appear here for role/status management, or calls an optional Edge Function if configured).
  3. `updateAccount(accountId, updates, currentUser = null)` → `Promise<{ ok, account?, error?, errors? }>`
     - Enforces **Self-Deactivation Guard** (`accountId === currentUser?.id && updates.is_active === false`) and **Last Active Educator Guard** (cannot demote or deactivate if no other active `role === "admin"` account remains).
     - Live Mode: invokes `supabase.rpc("admin_update_account", { p_target_id, p_display_name, p_username, p_role, p_is_active })`.
     - Demo Mode: updates record in storage, dispatches `duoclongo:accounts-updated`, and if `accountId === currentUser?.id`, syncs `role` / `display_name` / `username` back into `userService.js` (`setUserRole` / profile cache) so the active UI stays consistent!
  4. `setAccountRole(accountId, role, currentUser)` & `setAccountActive(accountId, isActive, currentUser)` — clean wrappers around `updateAccount`.
  5. `requestPasswordReset(accountIdOrEmail)` → `Promise<{ ok, message?, error?, demo? }>`
     - Live Mode: calls `sendPasswordResetEmail(email)` (`supabase.auth.resetPasswordForEmail`).
     - Demo Mode: records `lastResetRequestedAt = new Date().toISOString()` on the matching account, dispatches `duoclongo:accounts-updated`, and returns `{ ok: true, demo: true, message: "Password reset link queued for <email> (Demo Mode)." }`.
  6. `findDemoAccountByEmail(email)` — used by `authService.js` in Demo Mode so attempting to sign in as a deactivated demo account (e.g., `bianca.cruz@lasa-demo.edu` or any student the educator just paused!) is cleanly blocked during thesis demonstrations!
  7. `resetDemoAccounts()` — restores default demo roster (used in tests and optional demo reset).

---

### 3. Live Auth & Deactivation Enforcement (`authService.js`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `Login.jsx`)

1. **`src/services/authService.js`:**
   - **Live Mode (`isSupabaseConfigured && supabase`):**
     - `signIn` & `signUp`: Stop silently swallowing Supabase errors into fake `"demo_..."` sessions! Return `{ user: null, session: null, error }` with clean user-friendly messages when credentials fail or email confirmation is pending.
     - Add `export async function sendPasswordResetEmail(email)`: validates email, calls `supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: typeof window !== "undefined" ? `${window.location.origin}/login` : undefined })` in Live Mode, and returns `{ ok: true, demo: true, error: null }` in Demo Mode.
   - **Demo Mode (`!isSupabaseConfigured`):**
     - In `signIn({ email, password })`: check `findDemoAccountByEmail(email)`. If a matching roster account has `is_active === false`, return `{ user: null, session: null, error: new Error("This account has been deactivated by an Educator. Contact your instructor to reactivate it.") }`! Otherwise proceed cleanly and sync matching Demo roster role/name if present.
     - In `signUp(...)`: register cleanly and sync into the Demo roster if not already present.

2. **`src/context/AuthContext.jsx`:**
   - On `duoclongo:user-updated` and initial load, keep `profile.is_active` reflected accurately.
   - Expose `isDeactivated: Boolean(profile && profile.is_active === false)` and `isDemoMode: IS_DEMO_MODE` on context value (keeping all existing keys `status`, `isLoading`, `isAuthenticated`, `authUser`, `profile`, `user`, `signIn`, `signUp`, `signOut` intact!).
   - In `signOut()`: also disable Admin `Preview All Zones` (`setAdminZonePreviewEnabled(false)`) so a subsequent user never inherits preview state.

3. **`src/components/ProtectedRoute/ProtectedRoute.jsx`:**
   - Replace the 5-line pass-through with real route protection:
     - Read `{ isLoading, isAuthenticated, isDeactivated, signOut }` from `useAuth()` and `location = useLocation()`.
     - If `isLoading`: render an accessible centered status view (`role="status"`, `"Checking session..."`).
     - If `isDeactivated`: render a clean, theme-tokenized **Account Deactivated** panel (`role="alert"`) explaining *"Your account is currently paused by an Educator. Ask your instructor to reactivate access."* with a **`Return to Sign In`** button that calls `signOut()` and navigates to `/login`.
     - If `isSupabaseConfigured && !isAuthenticated`: return `<Navigate to="/login" state={{ from: location }} replace />`.
     - Otherwise (authenticated live session, or active Demo Mode session): return `<Outlet />`.

4. **`src/pages/Login/Login.jsx`:**
   - In `handleSubmit` `catch (err)`: set `setErrorMessage(err?.message || "Could not sign in. Please check your credentials and try again.")` instead of faking demo success!
   - Show the `"LAUNCH DEMO (NO LOGIN NEEDED)"` button **only when `IS_DEMO_MODE` is `true`**.
   - Add a subtle **`Forgot password?`** button in Sign In mode that validates the entered email, calls `sendPasswordResetEmail(email)`, and displays a crisp status alert (`"Password reset instructions sent to <email>."` / Demo Mode confirmation).

---

### 4. Admin-Only `Preview All Zones` Demonstration Toggle (`src/services/adminPreviewService.js` + Runtime Wiring)

Create `src/services/adminPreviewService.js` (tiny, pure, zero circular imports):
- Storage key: `lasa_quest_admin_preview_zones_v1` (in `sessionStorage` with in-memory fallback for Node tests, so closing the tab naturally resets demo preview!).
- Exports:
  - `isAdminZonePreviewEnabled(user)` → returns `Boolean(user?.role === "admin" && readPreviewFlag())`. **Always `false` for students or null users.**
  - `setAdminZonePreviewEnabled(enabled)` → writes flag and dispatches `duoclongo:admin-preview-updated`.
- **Wiring (Strictly Non-Destructive):**
  1. `src/services/userService.js` (`setUserRole`): Whenever switching `role` to `"student"`, call `setAdminZonePreviewEnabled(false)` automatically!
  2. `src/services/lessonService.js` (`isLevelUnlocked(levelOrId, user)`): At the start (after verifying `levelId` exists in `allLevels`), if `isAdminZonePreviewEnabled(user)` return `true`. Do NOT alter `getUnitMasteryStatus` or any student unlock path!
  3. `src/services/npcService.js` (`isNpcAvailable(npcPin, unit, user, isUnitUnlocked)`): When `isAdminZonePreviewEnabled(user)` is `true`, treat `ready = Boolean(npcPin && unit)` with `statusLabel: "Educator Preview"` so educators can open and demonstrate any NPC VN checkpoint in Zones 1–4 without completing prerequisite stages!
  4. `src/pages/Learn/Learn.jsx` & `src/components/PharmacyMap/PharmacyMap.jsx`:
     - Subscribe to `duoclongo:admin-preview-updated`.
     - When `isAdminZonePreviewEnabled(user)` is `true`, treat all 4 core zones as unlocked in the Zone Selector & map (`isZoneUnlocked = true`) and render a subtle, compact pill badge in the map controls area: **`Educator Preview ON`** with a 1-click **`Exit Preview`** button (styled purely with theme CSS variables — zero hardcoded colors, zero overlap on desktop or mobile!).
  5. `src/pages/Admin/AdminConsole.jsx` (Workshop Header / `Stages & NPCs` bar):
     - Add a clean custom `.workshop-check` toggle **`Preview All Zones`** paired with `<WorkshopInfoTip label="Preview All Zones" text="Temporarily unlocks all four pharmacy zones and checkpoints on the map for Educator demonstrations without changing student progress or rules." />`.

---

### 5. Educator Workshop `Accounts` Tab (`/admin/accounts`)

1. **Routing (`src/App.jsx` & `src/pages/Admin/AdminConsole.jsx`):**
   - Add `<Route path="/admin/accounts" element={<AdminConsole initialTab="accounts" />} />` inside `<Route element={<AdminRoute />}>` in `src/App.jsx`.
   - In `AdminConsole.jsx`, add the 4th workshop tab button:
     - **`Custom Zones`** (`/admin`)
     - **`Stages & NPCs`** (`/admin/content`)
     - **`Drug Pairs`** (`/admin/pairs`)
     - **`Accounts`** (`/admin/accounts`) + `<WorkshopInfoTip label="Accounts" text="View student and educator accounts, assign roles, pause access, or send password resets." />`
   - When `initialTab === "accounts"`, render `<WorkshopAccountsTab onNotice={setNotice} />`.

2. **`src/pages/Admin/WorkshopAccountsTab.jsx` & `src/pages/Admin/AccountEditorModal.jsx`:**
   - **Summary Strip:** 4 compact `.admin-panel` KPI tiles (`Total Accounts`, `Students`, `Educators`, `Deactivated`) using `.admin-kpis` (already responsive: 4 cols → 2 cols → 1 col).
   - **Header Row:** `Accounts` heading + mode chip (`Local Demo Roster` or `Live Supabase Directory`) + **`+ Add Account`** primary CTA (in Demo Mode; in Live Mode, explains student self-registration or opens modal cleanly).
   - **Filters (`.admin-filters`):**
     - `Search by name, username, or email`
     - `Role` (`All Roles`, `Student`, `Educator`)
     - `Status` (`All Statuses`, `Active`, `Deactivated`)
   - **Account Cards (`.admin-panel`):**
     - Display Name + `@username` + `email`
     - Tag chips (`.workshop-actions`): Role chip (`Educator` / `Student`), Status chip (`Active` / `Deactivated`), `"Current Session"` badge if matching current user, optional `"Reset requested"` chip with timestamp.
     - Action bar (`.workshop-actions`): **`Edit`**, **`Make Educator` / `Make Student`**, **`Deactivate` / `Reactivate`** (disabled with clear tooltip/guard message on self or last active educator), and **`Reset Password`**.
   - **Empty Filter State:** Clean `.workshop-empty-inline` card with **`Clear filters`** button.
   - **`AccountEditorModal.jsx`:**
     - Reuses `WorkshopModalFrame` (focus trap, `Escape` close, backdrop click-to-close) and standardized `.workshop-modal-footer` (`Cancel` left, `Save Account` / `Create Account` right).
     - Plain-English fields: `Display Name`, `Username`, `Email Address` (read-only when editing an existing live Supabase account to preserve auth identity), custom `.workshop-radio` Role selector (`Student` vs `Educator`) with `<WorkshopInfoTip />`, and inline validation messages.
   - **Styling (`src/pages/Admin/AdminConsole.css`):**
     - Reuse existing `.admin-kpis`, `.admin-filters`, `.admin-panel`, `.workshop-actions`, `.workshop-radio`, `.workshop-modal-footer`. Add only minimal theme-tokenized helper classes (e.g., `.workshop-preview-toggle`, `.workshop-account-meta`, `.workshop-status-deactivated` using `var(--ui-danger-ink)` and `color-mix(...)`, **zero hardcoded color literals**).

---

### 6. Final Defense QA — Sync Stale Legacy Test Assertions (`testPhase417.js` & `testPhase418.js`)

Without modifying production UI behavior, update the two outdated test assertions identified in Phase 5B logs:
1. **`scripts/testPhase417.js`:**
   - Update line 52 from `'class="tm-header"'` (retired in Phase 4.25a in favor of `.tm-focal-card`) to assert the current Tall Man card markup (`tm-focal-card` / `tm-guided-frame`).
   - Update line 58 so zones 1–3 (`Sam`, `Jordan`, `Taylor`) assert their bundled Phase 4.22 illustrated PNG portraits (`<img` with `npc-nurse`, `npc-fellow-pharmacist`, `npc-patient`), while keeping the SVG fallback check tested on an unknown/fallback NPC ID.
2. **`scripts/testPhase418.js`:**
   - Update line 61 from `"vn-scene-footer"` (retired in Phase 4.28's Ace Attorney `inspect`/`decide` VN loop) to assert the active `NpcEncounterModal` evidence/VN tokens (`clinical-prop-card`, `vn-dual-stage`, `npc-inspect-btn` / `vn-dialogue`).
   - Update line 74 from `"icon-energy.png"` (retired in Phase 4.25b in favor of `<AppIcon />`) to assert the bespoke `<AppIcon />` SVG markup in `Practice.jsx`.

---

## Verification & Acceptance Criteria

1. **New Automated Regression Script (`scripts/testPhase5C.js`):**
   - Test `accountService.js`:
     - Seeded roster listing + search/filter integrity.
     - Creating a new account (`createAccount`), validating duplicate email/username rejection, editing details & role (`updateAccount`).
     - Activating & deactivating a student account, verifying `findDemoAccountByEmail` + `authService.signIn` blocks sign-in for deactivated accounts with a plain-English error!
     - **Guardrails:** Verifying self-deactivation is blocked AND demoting/deactivating the last active Educator is blocked.
     - Password reset (`requestPasswordReset`) records timestamp and returns confirmation.
     - Verifying `exportCurriculumJson()` contains zero account emails.
   - Test `adminPreviewService.js` + progression isolation:
     - Verify `isAdminZonePreviewEnabled` returns `false` for `role: "student"` even if flag is `true`.
     - Verify `isLevelUnlocked("level_024", studentUser)` stays `false` when preview flag is `true`, while `isLevelUnlocked("level_024", adminUser)` returns `true` ONLY when preview flag is `true` and returns `false` once disabled or after `setUserRole("student")`!
     - Verify `isNpcAvailable` unlocks Zones 1–4 checkpoints for `adminUser` in preview mode without mutating `completed_npcs` or `level_stars`.
   - Test `ProtectedRoute.jsx` SSR/render logic:
     - Renders Account Deactivated guard when `isDeactivated === true`.
     - Redirects to `/login` when live Supabase is configured and `isAuthenticated === false`.
2. **Full Regression Suite Pass:**
   - Run: `node scripts/testPhase5C.js`, `node scripts/testPhase5B.js`, `node scripts/testClassZoneMap.js`, `node scripts/testClassStageAudio.js`, `node scripts/testPhase1.js`, `node scripts/testPhase2.js`, `node scripts/testPhase3.js`, `node scripts/testPhase4.js`, `node scripts/testPhase410.js`, `node scripts/testPhase412.js`, `node scripts/testPhase414.js`, `node scripts/testPhase417.js`, `node scripts/testPhase418.js`.
3. **Live Headless Browser QA (`1280×800` desktop & `390×844` mobile):**
   - Open `/admin/accounts` as Educator:
     - Create a new student account, edit their display name & role, trigger `Reset Password`, deactivate them, verify self-deactivation is blocked, and test `(i)` info tips + filters with zero horizontal overflow (`scrollWidth <= clientWidth`) and zero console errors.
   - Open `/login` and attempt to sign in with the deactivated demo account (`bianca.cruz@lasa-demo.edu`) → verify clear red error alert (NOT fake demo redirect!).
   - Toggle **`Preview All Zones`** ON → navigate to `/learn` → verify all 4 zones & Zone 4 stages/NPCs are inspectable with the **`Educator Preview ON`** badge → click **`Exit Preview`** (or switch back to Student Map) → verify strict Student `24/24` Platinum lock returns immediately with zero altered student stars/XP!
4. **Mandatory Quality Gates:**
   - `node scripts/auditThemeSurfaces.js` → **`0 unreviewed literals`**.
   - `npm run lint` → **`0 errors, 0 warnings`**.
   - `npm run build` → exit `0`.
   - Append a concise `## Phase 5C Implementation Log` to `docs/thesis-plan/CURRENT_TASK.md` and create `docs/thesis-plan/PHASE_5C_COMPLETE.md`.

## Phase 5C Implementation Log

- Added the Accounts directory and editor with demo/live services, duplicate validation, role/access controls, self-deactivation and last-Educator guards, reset tracking, and curriculum/account backup separation. Demo identity changes preserve separate local profiles; live account edits use the protected RPC.
- Enforced live auth errors and paused-account routing, added Forgot password, kept no-login launch exclusive to Demo Mode, and verified deactivated demo sign-in plus an already-open deactivated session. Added session-only Educator preview, automatic reset on sign-out/Student switching, all-zone/stage/NPC access, and Exit Preview with unchanged student progress.
- Supplied migration 07 with private-to-authenticated function grants, anonymous profile access revoked, own/admin reads, protected own updates, student-only profile insertion, and serialized last-admin checks. The old-role/status comparison uses a security-definer helper to avoid recursive RLS. No privileged key references were added to `src/`. Migration security contracts were checked locally; no live database was modified.
- All 13 requested scripts passed: Phase 5C, 5B, Class Zone Map, Class Stage Audio, 1, 2, 3, 4, 4.10, 4.12, 4.14, 4.17 and 4.18. Updated the specified stale Tall Man/portrait/VN/AppIcon assertions and the additionally discovered Phase 2 assertion for the previously removed duplicate Quest pill. Existing curriculum IDs remain unchanged: the final stage is `level_004_mastery`, rather than the spec's illustrative `level_024`.
- Full lint and strict ESLint passed with 0 errors/0 warnings; theme audit reported 0 unreviewed literals; production build exited 0 (non-blocking chunk-size and deferred-import bundling notices).
- Headless Chrome QA passed at 1280×800 and 390×844: account create/edit/role/reset/deactivate, filters, self-lockout guard, info tips, paused sign-in/reset feedback, all four preview zones and Zone 4 checkpoints, preview exit, and restored Student Platinum locks. No horizontal overflow or console errors; stars, XP, completions and NPC progress remained unchanged during preview/role switching.
