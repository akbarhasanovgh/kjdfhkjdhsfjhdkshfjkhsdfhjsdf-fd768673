
-- User feedback table
CREATE TABLE public.user_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  user_email TEXT,
  user_name TEXT,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_feedback_user_created ON public.user_feedback(user_id, created_at DESC);
CREATE INDEX idx_user_feedback_unread ON public.user_feedback(is_read, created_at DESC);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

-- Users insert their own feedback
CREATE POLICY "Users can submit own feedback"
ON public.user_feedback
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users view their own feedback
CREATE POLICY "Users view own feedback"
ON public.user_feedback
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_admin());

-- Admins can update (mark read / add note)
CREATE POLICY "Admins update feedback"
ON public.user_feedback
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Admins can delete
CREATE POLICY "Admins delete feedback"
ON public.user_feedback
FOR DELETE
TO authenticated
USING (is_admin());

-- RPC: count current month feedback for the calling user
CREATE OR REPLACE FUNCTION public.get_my_monthly_feedback_count()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::int
  FROM public.user_feedback
  WHERE user_id = auth.uid()
    AND created_at >= date_trunc('month', now());
$$;
