
CREATE TABLE IF NOT EXISTS public.daily_quotes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quote_date DATE NOT NULL UNIQUE,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'curated',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_quotes_date ON public.daily_quotes(quote_date DESC);

ALTER TABLE public.daily_quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Daily quotes are public readable"
  ON public.daily_quotes FOR SELECT
  USING (true);
