CREATE TABLE public.question_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  question_id TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'collegeboard',
  exam_type TEXT NOT NULL DEFAULT 'sat',
  domain TEXT,
  skill TEXT,
  question_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  admin_notes TEXT,
  resolved_by UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_question_reports_status ON public.question_reports(status);
CREATE INDEX idx_question_reports_created_at ON public.question_reports(created_at DESC);
CREATE INDEX idx_question_reports_question_id ON public.question_reports(question_id);

ALTER TABLE public.question_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert their own reports"
ON public.question_reports FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own reports"
ON public.question_reports FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all reports"
ON public.question_reports FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can update reports"
ON public.question_reports FOR UPDATE TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can delete reports"
ON public.question_reports FOR DELETE TO authenticated
USING (public.is_admin());

CREATE TRIGGER update_question_reports_updated_at
BEFORE UPDATE ON public.question_reports
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();