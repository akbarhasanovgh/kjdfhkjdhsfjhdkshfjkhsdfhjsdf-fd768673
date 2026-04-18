-- Shared cache for English dictionary lookups + Uzbek translations
-- Public read so identical word saves across users return instantly without re-calling external APIs
CREATE TABLE IF NOT EXISTS public.dictionary_cache (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  word TEXT NOT NULL UNIQUE,
  definition TEXT,
  part_of_speech TEXT,
  example TEXT,
  pronunciation TEXT,
  audio_url TEXT,
  uzbek_translation TEXT,
  hits INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dictionary_cache_word ON public.dictionary_cache (word);

ALTER TABLE public.dictionary_cache ENABLE ROW LEVEL SECURITY;

-- Anyone (including anonymous) can read cached entries
CREATE POLICY "Dictionary cache is publicly readable"
  ON public.dictionary_cache
  FOR SELECT
  USING (true);

-- Any authenticated user can insert new cache entries (filling the cache for everyone)
CREATE POLICY "Authenticated users can insert dictionary cache"
  ON public.dictionary_cache
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Any authenticated user can update existing entries (increment hits, fill missing fields)
CREATE POLICY "Authenticated users can update dictionary cache"
  ON public.dictionary_cache
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE TRIGGER update_dictionary_cache_updated_at
  BEFORE UPDATE ON public.dictionary_cache
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();