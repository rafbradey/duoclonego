# Phase 6A Complete

Implemented and verified locally: per-user seen-term persistence, sample-aware new-term detection, and an accessible pre-lesson briefing deck for core stages and mastery.

The deck snapshots every unseen pair in the prepared run, including nested Matching pairs, with no six-term limit. Stage intro → briefing → mode guide → graded Question 1 sequencing preserves Hearts, answers, stars and map progression. Practice, Safe Trial and Class Zones are excluded. Exit/Escape leave terms unseen; Skip/Start persist the deck IDs.

Verification passed: Phase 6A, 1, 4, 4.14, 4.17, 5B and 5C regression scripts; full ESLint (0 errors/warnings); theme audit (0 unreviewed literals); production build (existing bundling advisories only). Headless Chrome checks passed at 1280×800 and 390×844 for navigation, focus trapping, audio Enter isolation, snapshot stability and unchanged grading state. All 50 cards also fit at 360×740.

## Deployment step

Run `supabase/migrations/08_phase6_seen_lasa_terms.sql` in Supabase, then deploy the app. The migration was not executed against a live database. Until applied, seen terms remain cached per user locally and compatible profile sync preserves existing fields.

Phase 6B warmups and Phase 6C custom-class/replay support remain out of scope.
