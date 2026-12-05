# LASA-Quest Agent Instructions & Mandatory Protocols

## RULE — EXPLICIT DATABASE CHANGE WARNING (NON-NEGOTIABLE)

Whenever any code change creates, edits, or relies on a new or updated SQL migration, table, column, RPC function, trigger, or RLS policy in Supabase (`supabase/migrations/*.sql`):

1. **Display a prominent `⚠️ DATABASE ACTION REQUIRED` block at the very top of the final response**, listing the exact SQL files to paste into Supabase SQL Editor in execution order, a one-sentence summary per file, and what fails/degrades/falls back in production if they have not been run.
2. Never silently add/modify SQL or assume remote application. The user applies migrations manually. File existence and earlier chat reports are not live schema evidence.
3. Handle missing RPCs (`PGRST202`, `42883`, schema-cache errors) and columns (`42703`, `PGRST204`) with a safe fallback or a clear migration instruction. A non-atomic client fallback is not equivalent to an atomic server transaction.
4. Mark remote state as **unverified** when access is denied; an authorization error does not prove a migration is missing. Never run destructive SQL as an audit probe.

## Read-first context and research

Read [CURRENT_TASK.md](./docs/thesis-plan/CURRENT_TASK.md) and [AGENT_HANDOFF.md](./docs/thesis-plan/AGENT_HANDOFF.md) before assuming current status or file paths. Read [RESEARCH_BACKING.md](./docs/thesis-plan/RESEARCH_BACKING.md) before changing instructional flows or drafting thesis claims/citations.

Research sources inform design; they do not validate LASA-Quest's exact two-pair budget, animation, voice schedule or clinical efficacy. Use the corrected bibliography and distinguish implementation evidence from measured learning outcomes.

## Project conventions

- Use plain, role-neutral learner copy. Preserve canonical IDs, DB roles `student` / `admin`, and existing asset keys.
- Use semantic theme tokens and color-mix for new surfaces. Do not add raw CSS literals or broad audit exceptions to make an audit pass.
- Dancing Pilly belongs only in StageLoadingScreen and LessonCompletion loading/victory contexts; keep active teaching/questions calm.
- Preserve core curriculum isolation: 24 stages, four zones, internal flawless rating 4 / 96 total; primary map/completion visual cap is three Platinum stars. Class results remain separate.
- Previews are sample-aware and at most two pairs per cycle. Every previewable pair must be covered before first use, including terms introduced only by matching. Current runner intentionally includes known terms when Pair Preview is ON.
- Keep provider keys secret. Runtime pronunciation uses bundled recordings; do not regenerate or overwrite the corpus as an audit step.

## Verification

Run `npm run lint` (0 errors/warnings), `node scripts/auditThemeSurfaces.js` (0 unreviewed literals), relevant regressions and `npm run build` after code changes. For lesson/audio changes also run `auditStageCognitiveLoad.js`, `validateLasaAudio.js`, and relevant Phase 6A checks. Use browser evidence when the requested work depends on layout or interaction.

As audited **2026-12-05 at HEAD 43a14ae plus audit fixes**, lint/theme/cognitive/audio/build pass, but the **full 28-script regression inventory is 15 pass / 13 fail**. There is no npm test script. Consult AGENT_HANDOFF for exact failing scripts and first assertions; do not hide failures, weaken tests, or treat this dated baseline as a permanent exemption.

## Workspace handoff safeguards

- Initial audit working tree contained only untracked `archive/audio/` (702 files). Preserve it; it is not part of the committed clone.
- Local files do not currently enable live Supabase; Vercel may differ. Migrations 01–09 are owner-confirmed applied (2026-12-05), while automated local probes and authenticated production flows remain unverified.
- Current real paths are nested: `src/pages/Profile/Profile.jsx`, `src/pages/Shop/Shop.jsx`, `src/pages/Lesson/LessonSession.jsx`, `src/components/PharmacyMap/PharmacyMap.jsx`.
- Synchronize CURRENT_TASK, AGENT_HANDOFF and research claims when behavior changes. GEMINI delegates to these same rules. Do not infer authorization to commit, deploy or implement the next phase from a pending queue entry.
