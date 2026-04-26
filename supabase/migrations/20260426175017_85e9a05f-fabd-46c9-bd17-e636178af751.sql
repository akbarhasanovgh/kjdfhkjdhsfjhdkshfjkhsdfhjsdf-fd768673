ALTER TABLE public.sat_question_attempts
ADD COLUMN IF NOT EXISTS is_marked boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_sat_question_attempts_user_marked
ON public.sat_question_attempts(user_id, exam_type)
WHERE is_marked = true;