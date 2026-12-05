# LASA-Quest Agent Instructions & Mandatory Protocols

## RULE — EXPLICIT DATABASE CHANGE WARNING (NON-NEGOTIABLE)

Whenever any code change creates, edits, or relies on a new or updated SQL migration, table, column, RPC function, trigger, or RLS policy in Supabase (`supabase/migrations/*.sql`):

1. **You MUST display a prominent `⚠️ DATABASE ACTION REQUIRED` warning block at the very top of your final response**, listing:
   - The exact `.sql` file path(s) to paste and run in the **Supabase SQL Editor** (in execution order),
   - A 1-sentence plain-English summary of what each SQL file changes, and
   - What will fail, degrade, or fall back in production (`lasaquest.vercel.app`) if the SQL has not been run yet.
2. **Never silently add or modify `.sql` files** and never assume the remote Supabase database has been updated automatically—the user applies migrations manually in the Supabase SQL Editor.
3. **Graceful Frontend Fallbacks:** Whenever frontend code calls a Supabase RPC or writes a newly added column, handle missing/unmigrated RPCs (`PGRST202`, `42883`, schema-cache errors) or missing columns (`42703`, `PGRST204`) gracefully—either falling back safely or surfacing a clear, human-readable message telling the user which migration is needed rather than failing silently.

---

## Thesis Pedagogical Research Knowledge Base
- Always consult **[docs/thesis-plan/RESEARCH_BACKING.md](./docs/thesis-plan/RESEARCH_BACKING.md)** whenever modifying instructional/lesson flows (such as micro-chunked 2-pair cycles, Pair Preview toggles, Tall Man Lettering cueing, 1-voice-per-pair audio / multi-voice HVPT pronunciation, retrieval practice, or interleaved discrimination checks) or assisting with thesis manuscript sections (Chapters 1–3, RRL, citations, and DOIs).

---

## Project Conventions
- Keep all user-facing copy plain-language and role-neutral (avoid clinical/academic role labels like `"Intern"`, `"Student"`, `"Educator"`, or `"Clinical Admin"` in learner UI).
- Always run `npm run lint` (`0 errors, 0 warnings`), `node scripts/auditThemeSurfaces.js` (`0 unreviewed literals`), relevant regression tests, and `npm run build` before finishing code changes.
