
-- Recommendation reports: AI-generated personalized opportunity research
CREATE TABLE public.recommendation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','researching','generating','completed','failed')),
  intake JSONB NOT NULL DEFAULT '{}'::jsonb,
  report JSONB,
  summary TEXT,
  error_message TEXT,
  model TEXT,
  stage_log JSONB DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_recommendation_reports_user ON public.recommendation_reports(user_id, created_at DESC);

ALTER TABLE public.recommendation_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own recommendation reports"
  ON public.recommendation_reports FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own recommendation reports"
  ON public.recommendation_reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own recommendation reports"
  ON public.recommendation_reports FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own recommendation reports"
  ON public.recommendation_reports FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER recommendation_reports_updated_at
  BEFORE UPDATE ON public.recommendation_reports
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
