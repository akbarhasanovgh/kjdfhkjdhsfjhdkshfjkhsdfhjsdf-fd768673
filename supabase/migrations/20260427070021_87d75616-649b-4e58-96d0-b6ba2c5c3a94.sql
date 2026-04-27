-- Cache table for College Board questions to avoid hitting the upstream API repeatedly
CREATE TABLE IF NOT EXISTS public.cb_cached_questions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test text NOT NULL CHECK (test IN ('rw','math')),
  domain_cd text NOT NULL,
  difficulty text,
  external_id text NOT NULL,
  ibn text,
  -- Normalized payload ready for the runner
  payload jsonb NOT NULL,
  -- Raw list-item metadata kept for reference / re-normalization
  list_meta jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cb_cached_questions_unique UNIQUE (test, domain_cd, external_id)
);

CREATE INDEX IF NOT EXISTS idx_cb_cached_questions_lookup
  ON public.cb_cached_questions (test, domain_cd, difficulty);

ALTER TABLE public.cb_cached_questions ENABLE ROW LEVEL SECURITY;

-- Anyone (anon + authed) can read cached questions
CREATE POLICY "Anyone can read cached CB questions"
  ON public.cb_cached_questions
  FOR SELECT
  USING (true);

-- Admins can delete cached questions for maintenance
CREATE POLICY "Admins can delete cached CB questions"
  ON public.cb_cached_questions
  FOR DELETE
  USING (public.is_admin());

-- Touch updated_at on update
CREATE TRIGGER update_cb_cached_questions_updated_at
BEFORE UPDATE ON public.cb_cached_questions
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();