-- Phase 4.5 (Adviser Revision): Pilly first-time onboarding & lightweight zone narrative state.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS seen_narrative_beats JSONB NOT NULL DEFAULT '[]'::jsonb;
