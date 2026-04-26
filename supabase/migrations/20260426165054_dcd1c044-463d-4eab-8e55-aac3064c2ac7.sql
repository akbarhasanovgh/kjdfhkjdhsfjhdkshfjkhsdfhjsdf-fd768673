-- Per-user, per-question attempt tracking for SAT practice
CREATE TABLE public.sat_question_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  question_id TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  domain TEXT,
  selected_answer INTEGER NOT NULL,
  correct_answer INTEGER NOT NULL,
  is_correct BOOLEAN NOT NULL,
  attempts_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT sat_question_attempts_user_question_unique UNIQUE (user_id, question_id)
);

CREATE INDEX idx_sat_question_attempts_user ON public.sat_question_attempts(user_id);
CREATE INDEX idx_sat_question_attempts_user_exam ON public.sat_question_attempts(user_id, exam_type);

ALTER TABLE public.sat_question_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own attempts"
ON public.sat_question_attempts
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own attempts"
ON public.sat_question_attempts
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own attempts"
ON public.sat_question_attempts
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own attempts"
ON public.sat_question_attempts
FOR DELETE
USING (auth.uid() = user_id);

CREATE TRIGGER update_sat_question_attempts_updated_at
BEFORE UPDATE ON public.sat_question_attempts
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();