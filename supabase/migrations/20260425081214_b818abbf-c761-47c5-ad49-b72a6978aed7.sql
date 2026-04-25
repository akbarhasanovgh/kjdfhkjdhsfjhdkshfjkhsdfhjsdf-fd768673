CREATE TABLE public.user_deadlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  deadline_date DATE NOT NULL,
  kind TEXT NOT NULL DEFAULT 'custom',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_deadlines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own deadlines"
ON public.user_deadlines FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own deadlines"
ON public.user_deadlines FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own deadlines"
ON public.user_deadlines FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own deadlines"
ON public.user_deadlines FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX idx_user_deadlines_user_date ON public.user_deadlines(user_id, deadline_date);

CREATE TRIGGER update_user_deadlines_updated_at
BEFORE UPDATE ON public.user_deadlines
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();