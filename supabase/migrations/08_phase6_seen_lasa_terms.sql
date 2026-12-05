ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS seen_lasa_pairs JSONB NOT NULL DEFAULT '[]'::jsonb;
