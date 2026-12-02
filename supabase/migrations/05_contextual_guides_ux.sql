-- Phase 4.6 (UX Polish & Contextual Guidance): per-page and per-challenge-mode seen_guides map.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS seen_guides JSONB NOT NULL DEFAULT '{}'::jsonb;
