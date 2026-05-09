
CREATE TABLE public.originals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  cover_image_url text,
  category text,
  order_index integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.originals_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_id uuid NOT NULL REFERENCES public.originals(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.learning_courses(id) ON DELETE CASCADE,
  unit_label text,
  unit_title text,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (original_id, course_id)
);

CREATE INDEX idx_originals_courses_original ON public.originals_courses(original_id, order_index);
CREATE INDEX idx_originals_published ON public.originals(is_published, order_index);

ALTER TABLE public.originals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.originals_courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Originals are publicly viewable when published"
  ON public.originals FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins manage originals"
  ON public.originals FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Original units viewable when parent is published"
  ON public.originals_courses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.originals o
      WHERE o.id = original_id AND (o.is_published = true OR public.is_admin())
    )
  );

CREATE POLICY "Admins manage original units"
  ON public.originals_courses FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TRIGGER originals_updated_at
  BEFORE UPDATE ON public.originals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
