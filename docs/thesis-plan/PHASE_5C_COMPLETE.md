# Phase 5C — Account Management, Auth Enforcement & Educator Preview

Implemented and locally verified on 2026-12-05.

The Educator Workshop now includes an Accounts tab with a separate local demo roster and live Supabase directory support. Educators can create demo accounts, edit account details and roles, pause/reactivate access, and request password resets. Self-deactivation and removal of the last active Educator are blocked, including through the role switcher. Curriculum backups contain no roster emails.

Live authentication failures remain failures; unconfirmed accounts receive confirmation guidance. Protected routes check initialization, authentication and deactivation. Demo sign-in rejects paused roster accounts, while anonymous demo launch remains available. Forgot password records a local timestamp in Demo Mode and uses the safe Supabase recovery API in Live Mode.

Preview All Zones is session-scoped, defaults off, and applies only to active Educators. It unlocks core map stages and checkpoints without writing stars, XP, completions or sign-offs. Exit Preview, sign-out, and Student role changes remove the bypass. Class Zone progress remains separate.

## Verification

- Passed all requested scripts: `testPhase5C.js`, `testPhase5B.js`, `testClassZoneMap.js`, `testClassStageAudio.js`, `testPhase1.js`, `testPhase2.js`, `testPhase3.js`, `testPhase4.js`, `testPhase410.js`, `testPhase412.js`, `testPhase414.js`, `testPhase417.js`, `testPhase418.js`.
- New tests cover demo account CRUD, duplicates, self/last-Educator guards, paused sign-in, reset auditing, backup privacy, isolated preview unlocks, role-switch reset, ProtectedRoute rendering, live authentication errors, live account RPC payloads and read-only auth email identity.
- `npm run lint` and strict ESLint: 0 errors, 0 warnings. Theme audit: 0 unreviewed literals. Production build: exit 0; bundler reports non-blocking chunk-size and deferred-import notices.
- Real headless Chrome at 1280×800 and 390×844 verified Accounts workflows, readable tips, filters, modal footers, paused sign-in and session guard, reset feedback, four-zone preview and checkpoint access, and restored Student gating. No horizontal overflow or console errors. Preview/role switching left progression unchanged.

## Live database activation

`supabase/migrations/07_phase5c_admin_accounts.sql` is supplied and statically checked, but was not applied to a live database. Apply it through a trusted Supabase SQL editor/migration runner before enabling Live Mode, and provision the initial Educator through that trusted administration channel. Live service behavior was checked using mocked Supabase responses; no production database or emails were touched.

The migration removes legacy permissive profile policies, revokes anonymous table access, uses a security-definer helper for non-recursive old-role/status checks, and serializes account role/status updates to protect the last active Educator. No privileged client key is required.

## Compatibility notes

The canonical curriculum still has 20 normal stages and four mastery stages; its final ID is `level_004_mastery`. No IDs or student mastery rules were changed. Legacy tests were updated for the current Tall Man focal card, bundled NPC portraits, inspect/decide evidence loop, AppIcon vectors, and the previously removed duplicate Quest toolbar pill.
