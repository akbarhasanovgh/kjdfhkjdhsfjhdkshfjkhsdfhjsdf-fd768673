
CREATE TABLE public.sat_vocabulary (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  word_number integer NOT NULL,
  word text NOT NULL,
  definition text NOT NULL,
  part_of_speech text NOT NULL DEFAULT 'Noun',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.sat_vocabulary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view SAT vocabulary"
ON public.sat_vocabulary
FOR SELECT
TO public
USING (true);

CREATE POLICY "Admins can manage SAT vocabulary"
ON public.sat_vocabulary
FOR ALL
TO public
USING (is_admin());
